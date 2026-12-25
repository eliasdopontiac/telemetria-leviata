using System.Threading.Channels;
using FardriverPro.Core.Models;

namespace FardriverPro.Protocol;

/// <summary>
/// Transporte serial com fila única de TX (keep-alive + comandos serializados do FardriverWriter)
/// e watchdog com estado Stale explícito.
/// </summary>
public sealed class SerialTransport : IAsyncDisposable
{
    public const int BaudRate = 19200;

    private readonly record struct TxItem(byte[] Payload, TaskCompletionSource<bool>? Completion);

    private readonly Func<ISerialPortAdapter> _portFactory;
    private readonly TimeSpan _staleTimeout;
    private readonly TimeSpan _keepAliveInterval;
    private readonly object _stateSync = new();
    private readonly FardriverFrameParser _parser = new();

    private ISerialPortAdapter? _port;
    private CancellationTokenSource? _cts;
    private Task? _rxTask;
    private Task? _txTask;
    private Task? _watchdogTask;
    private Channel<TxItem>? _txChannel;

    private ConnectionState _state = ConnectionState.Disconnected;
    private TelemetrySnapshot _telemetry = TelemetrySnapshot.Empty;
    private ControllerParameters _parameters = ControllerParameters.Empty;
    private DateTimeOffset? _lastValidPacketUtc;
    private int _lastErrorCode;
    private long _validPacketCount;
    private bool _isVirtualSession;
    private string _connectedPortName = string.Empty;

    public event Action<ConnectionState, string?>? ConnectionStateChanged;
    public event Action<TelemetrySnapshot>? TelemetryUpdated;
    public event Action<ControllerParameters>? ParametersUpdated;
    public event Action<ErrorEntry>? ErrorRecorded;

    public ConnectionState State
    {
        get { lock (_stateSync) return _state; }
    }

    public bool IsVirtualSession
    {
        get { lock (_stateSync) return _isVirtualSession; }
    }

    public string ConnectedPortName
    {
        get { lock (_stateSync) return _connectedPortName; }
    }

    public TelemetrySnapshot CurrentTelemetry
    {
        get { lock (_stateSync) return _telemetry; }
    }

    public ControllerParameters CurrentParameters
    {
        get { lock (_stateSync) return _parameters; }
    }

    public DateTimeOffset? LastValidPacketUtc
    {
        get { lock (_stateSync) return _lastValidPacketUtc; }
    }

    public SerialTransport(
        Func<ISerialPortAdapter>? portFactory = null,
        TimeSpan? staleTimeout = null,
        TimeSpan? keepAliveInterval = null)
    {
        _portFactory = portFactory ?? (() => new SystemSerialPortAdapter());
        _staleTimeout = staleTimeout ?? TimeSpan.FromSeconds(3);
        _keepAliveInterval = keepAliveInterval ?? TimeSpan.FromSeconds(1);
    }

    public Task ConnectAsync(string portName, CancellationToken cancellationToken = default) =>
        ConnectInternalAsync(portName, _portFactory, isVirtual: false, cancellationToken);

    public Task ConnectWithAdapterAsync(
        string portLabel,
        Func<ISerialPortAdapter> adapterFactory,
        bool isVirtual,
        CancellationToken cancellationToken = default) =>
        ConnectInternalAsync(portLabel, adapterFactory, isVirtual, cancellationToken);

    private async Task ConnectInternalAsync(
        string portName,
        Func<ISerialPortAdapter> factory,
        bool isVirtual,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(portName))
            throw new ArgumentException("Porta COM inválida.", nameof(portName));

        await DisconnectAsync().ConfigureAwait(false);
        SetState(ConnectionState.Connecting, $"Conectando em {portName}...");

        var port = factory();
        try
        {
            await Task.Run(() =>
            {
                port.Open(portName, BaudRate);
                port.PulseDtrRts();
            }, cancellationToken).ConfigureAwait(false);
        }
        catch (Exception ex)
        {
            await port.DisposeAsync().ConfigureAwait(false);
            SetState(ConnectionState.Faulted, ex.Message);
            throw;
        }

        lock (_stateSync)
        {
            _port = port;
            _isVirtualSession = isVirtual;
            _connectedPortName = portName;
            _parser.Reset();
            _telemetry = TelemetrySnapshot.Empty;
            _parameters = ControllerParameters.Empty;
            _lastValidPacketUtc = DateTimeOffset.UtcNow;
            _lastErrorCode = 0;
            _validPacketCount = 0;
            _cts = new CancellationTokenSource();
            _txChannel = Channel.CreateBounded<TxItem>(new BoundedChannelOptions(64)
            {
                FullMode = BoundedChannelFullMode.Wait,
                SingleReader = true,
                SingleWriter = false
            });
        }

        // BUG-07 corrigido: não envia SysCmd 0x06 no connect; envia apenas keep-alive legado.
        _txChannel.Writer.TryWrite(new TxItem(Crc16.KeepAlivePacket, null));

        var token = _cts.Token;
        _rxTask = Task.Run(() => ReadLoopAsync(port, token), token);
        _txTask = Task.Run(() => WriteLoopAsync(port, _txChannel.Reader, token), token);
        _watchdogTask = Task.Run(() => WatchdogLoopAsync(token), token);

        string suffix = isVirtual ? " (Loopback Virtual)" : $" @ {BaudRate} bps";
        SetState(ConnectionState.ConnectedLive, $"Online em {portName}{suffix}");
    }

    /// <summary>
    /// Canal interno exclusivo do FardriverWriter (Seção 4.3 — porta única de escrita serializada).
    /// </summary>
    internal async Task EnqueueCommandFrameAsync(byte[] frame, CancellationToken cancellationToken)
    {
        Channel<TxItem>? channel;
        lock (_stateSync)
        {
            if (_state != ConnectionState.ConnectedLive || _txChannel is null)
                throw new InvalidOperationException("Transporte serial não está em estado ConnectedLive.");
            channel = _txChannel;
        }

        var tcs = new TaskCompletionSource<bool>(TaskCreationOptions.RunContinuationsAsynchronously);
        using var reg = cancellationToken.Register(() => tcs.TrySetCanceled(cancellationToken));

        await channel.Writer.WriteAsync(new TxItem(frame, tcs), cancellationToken).ConfigureAwait(false);
        await tcs.Task.ConfigureAwait(false);
    }

    public async Task DisconnectAsync()
    {
        CancellationTokenSource? cts;
        ISerialPortAdapter? port;
        Task? rx, tx, wd;
        Channel<TxItem>? channel;

        lock (_stateSync)
        {
            cts = _cts;
            port = _port;
            rx = _rxTask;
            tx = _txTask;
            wd = _watchdogTask;
            channel = _txChannel;

            _cts = null;
            _port = null;
            _rxTask = null;
            _txTask = null;
            _watchdogTask = null;
            _txChannel = null;
            _isVirtualSession = false;
            _connectedPortName = string.Empty;
        }

        channel?.Writer.TryComplete();
        if (cts is not null)
        {
            await cts.CancelAsync().ConfigureAwait(false);
            cts.Dispose();
        }

        if (port is not null)
            await port.DisposeAsync().ConfigureAwait(false);

        foreach (var task in new[] { rx, tx, wd })
        {
            if (task is null) continue;
            try
            {
                await task.WaitAsync(TimeSpan.FromSeconds(1)).ConfigureAwait(false);
            }
            catch
            {
                // Cancelamento esperado no desligamento.
            }
        }

        SetState(ConnectionState.Disconnected, "Desconectado");
    }

    private async Task ReadLoopAsync(ISerialPortAdapter port, CancellationToken token)
    {
        var buffer = new byte[512];
        try
        {
            while (!token.IsCancellationRequested && port.IsOpen)
            {
                int read = await port.ReadAsync(buffer, 0, buffer.Length, token).ConfigureAwait(false);
                if (read <= 0)
                    continue;

                var frames = _parser.PushBytes(buffer.AsSpan(0, read));
                if (frames.Count == 0)
                    continue;

                var now = DateTimeOffset.UtcNow;
                foreach (var frame in frames)
                {
                    TelemetrySnapshot updatedTelemetry;
                    ControllerParameters updatedParameters;
                    bool paramsChanged;
                    ErrorEntry? newError = null;
                    bool wasStale;

                    lock (_stateSync)
                    {
                        wasStale = _state == ConnectionState.Stale;
                        var prevParams = _parameters;
                        (updatedTelemetry, updatedParameters) = FardriverCodec.DecodeBlock(
                            frame.Address,
                            frame.Data12,
                            _telemetry,
                            _parameters,
                            now);

                        _validPacketCount++;
                        updatedTelemetry = updatedTelemetry with { ValidPacketCount = _validPacketCount };

                        _telemetry = updatedTelemetry;
                        _parameters = updatedParameters;
                        _lastValidPacketUtc = now;
                        paramsChanged = !ReferenceEquals(prevParams, updatedParameters);

                        if (updatedTelemetry.ErrorCode != 0 && updatedTelemetry.ErrorCode != _lastErrorCode)
                        {
                            newError = new ErrorEntry(
                                DateTimeOffset.Now,
                                updatedTelemetry.ErrorCode,
                                updatedTelemetry.ErrorDescription);
                        }
                        if (frame.Address == 0xE2)
                            _lastErrorCode = updatedTelemetry.ErrorCode;
                    }

                    if (wasStale)
                        SetState(ConnectionState.ConnectedLive, "Comunicação restabelecida");

                    if (newError is not null)
                        ErrorRecorded?.Invoke(newError);

                    TelemetryUpdated?.Invoke(updatedTelemetry);
                    if (paramsChanged)
                        ParametersUpdated?.Invoke(updatedParameters);
                }
            }
        }
        catch (OperationCanceledException)
        {
            // Encerramento normal
        }
        catch (Exception ex)
        {
            SetState(ConnectionState.Faulted, $"Erro serial na leitura: {ex.Message}");
        }
    }

    private async Task WriteLoopAsync(
        ISerialPortAdapter port,
        ChannelReader<TxItem> reader,
        CancellationToken token)
    {
        using var keepAliveTimer = new PeriodicTimer(_keepAliveInterval);
        var waitRead = reader.WaitToReadAsync(token).AsTask();
        var waitTimer = keepAliveTimer.WaitForNextTickAsync(token).AsTask();

        try
        {
            while (!token.IsCancellationRequested && port.IsOpen)
            {
                var completed = await Task.WhenAny(waitRead, waitTimer).ConfigureAwait(false);
                if (completed == waitRead)
                {
                    if (!await waitRead.ConfigureAwait(false))
                        break;

                    while (reader.TryRead(out var item))
                    {
                        try
                        {
                            await port.WriteAsync(item.Payload, token).ConfigureAwait(false);
                            item.Completion?.TrySetResult(true);
                        }
                        catch (Exception ex)
                        {
                            item.Completion?.TrySetException(ex);
                            throw;
                        }
                    }

                    waitRead = reader.WaitToReadAsync(token).AsTask();
                }
                else
                {
                    if (await waitTimer.ConfigureAwait(false))
                        await port.WriteAsync(Crc16.KeepAlivePacket, token).ConfigureAwait(false);

                    waitTimer = keepAliveTimer.WaitForNextTickAsync(token).AsTask();
                }
            }
        }
        catch (OperationCanceledException)
        {
            // Encerramento normal
        }
        catch (Exception ex)
        {
            SetState(ConnectionState.Faulted, $"Erro serial no envio TX: {ex.Message}");
        }
        finally
        {
            while (reader.TryRead(out var pending))
                pending.Completion?.TrySetCanceled();
        }
    }

    private async Task WatchdogLoopAsync(CancellationToken token)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMilliseconds(250));
        try
        {
            while (await timer.WaitForNextTickAsync(token).ConfigureAwait(false))
            {
                bool transitionToStale = false;
                TimeSpan age = TimeSpan.Zero;

                lock (_stateSync)
                {
                    if (_state == ConnectionState.ConnectedLive && _lastValidPacketUtc.HasValue)
                    {
                        age = DateTimeOffset.UtcNow - _lastValidPacketUtc.Value;
                        if (age > _staleTimeout)
                        {
                            _state = ConnectionState.Stale;
                            transitionToStale = true;
                        }
                    }
                }

                if (transitionToStale)
                {
                    ConnectionStateChanged?.Invoke(
                        ConnectionState.Stale,
                        $"Sem dado válido há {age.TotalSeconds:F1} s");
                }
            }
        }
        catch (OperationCanceledException)
        {
            // Encerramento normal
        }
    }

    private void SetState(ConnectionState next, string? message)
    {
        lock (_stateSync)
        {
            if (_state == next)
                return;
            _state = next;
        }
        ConnectionStateChanged?.Invoke(next, message);
    }

    public async ValueTask DisposeAsync()
    {
        await DisconnectAsync().ConfigureAwait(false);
    }
}
