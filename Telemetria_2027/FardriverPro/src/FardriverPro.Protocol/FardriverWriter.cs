using System.Buffers.Binary;
using FardriverPro.Core.Models;
using FardriverPro.Core.Storage;

namespace FardriverPro.Protocol;

/// <summary>
/// Modo do cabeçalho byte1 nos frames TX (BUG-02: pendente confirmação em captura real da Fase 0).
/// </summary>
public enum TxWriteHeaderMode
{
    /// <summary>Referência C++ canônica (fardriver_controller.hpp:38): 0xC0 + length (flags=3).</summary>
    ControllerCpp0xC0 = 0xC0,

    /// <summary>Legado Python (fardriver_serial.py:1105): 0x40 + length (flags=1) para parâmetros e 0xC0 para SysCmd.</summary>
    LegacyPython0x40 = 0x40
}

public sealed record CriticalCommandConfirmation(string CommandName, bool OperatorConfirmed, string Reason);

public sealed record BasicControllerWriteRequest(
    double MaxLineCurrA,
    double MaxPhaseCurrA,
    int StopBackCurrA,
    int MaxBackCurrA,
    int PolePairs,
    int ThrottleResponse,
    int WeakA);

public sealed record WriteOperationResult(
    bool Succeeded,
    string Message,
    IReadOnlyList<string> SentHexFrames);

/// <summary>
/// Porta única de escrita na controladora Fardriver ND72450 (Seção 4.3 do plano).
/// Implementa todas as 7 regras de segurança obrigatórias + trava de proteção de hardware
/// enquanto a Fase 0 não valida os frames TX reais na bancada.
/// </summary>
public sealed class FardriverWriter : IDisposable
{
    private readonly SerialTransport _transport;
    private readonly WriteAuditLogger _audit;
    private readonly SemaphoreSlim _writeLock = new(1, 1);
    private readonly TimeSpan _interCommandDelay;
    private readonly TimeSpan _writeTimeout;

    /// <summary>
    /// Regra 2: trava explícita de sessão. Sempre inicia travada (false).
    /// </summary>
    public bool IsWriteUnlocked { get; set; }

    /// <summary>
    /// Guarda de segurança pré-Fase 0: por padrão bloqueia escrita em portas COM físicas,
    /// permitindo testes completos em sessões virtuais de loopback (VirtualFardriverPort).
    /// </summary>
    public bool AllowPhysicalHardwareWrites { get; set; }

    /// <summary>
    /// Formato do cabeçalho byte1 (BUG-02). Padrão segue fardriver_controller.hpp (0xC0 + len).
    /// </summary>
    public TxWriteHeaderMode HeaderMode { get; set; } = TxWriteHeaderMode.ControllerCpp0xC0;

    public FardriverWriter(
        SerialTransport transport,
        WriteAuditLogger? auditLogger = null,
        TimeSpan? interCommandDelay = null,
        TimeSpan? writeTimeout = null)
    {
        _transport = transport ?? throw new ArgumentNullException(nameof(transport));
        _audit = auditLogger ?? new WriteAuditLogger();
        _interCommandDelay = interCommandDelay ?? TimeSpan.FromMilliseconds(120);
        _writeTimeout = writeTimeout ?? TimeSpan.FromSeconds(3);
    }

    public static byte[] BuildWriteWordFrame(byte address, byte byte0, byte byte1, TxWriteHeaderMode mode = TxWriteHeaderMode.ControllerCpp0xC0)
    {
        // fardriver_controller.hpp:21-52 -> length = 2 + 4 = 6; total = 8 bytes com CRC16
        byte[] frame = new byte[8];
        frame[0] = FardriverRegisters.SyncByte;
        frame[1] = (byte)((byte)mode + 6);
        frame[2] = address;
        frame[3] = address;
        frame[4] = byte0;
        frame[5] = byte1;
        var (crcA, crcB) = Crc16.ComputeCrc16(frame.AsSpan(0, 6));
        frame[6] = crcA;
        frame[7] = crcB;
        return frame;
    }

    public static byte[] BuildSysCmdFrame(byte sysCommand)
    {
        // SysCmd sempre usa flags=3 (0xC6) em ambos Python e C++ (fardriver_controller.hpp:75-80)
        return BuildWriteWordFrame(FardriverRegisters.WriteSysCmd, 0x88, sysCommand, TxWriteHeaderMode.ControllerCpp0xC0);
    }

    public static string? ValidateBasicRequest(BasicControllerWriteRequest req)
    {
        if (req.MaxLineCurrA is < 0 or > 300)
            return $"Corrente de linha fora da faixa segura (0..300 A): {req.MaxLineCurrA:F1} A.";
        if (req.MaxPhaseCurrA is < 0 or > 800)
            return $"Corrente de fase fora da faixa segura (0..800 A): {req.MaxPhaseCurrA:F1} A.";
        if (req.StopBackCurrA is < 0 or > 150)
            return $"Regen Stop fora da faixa segura (0..150 A): {req.StopBackCurrA} A.";
        if (req.MaxBackCurrA is < 0 or > 150)
            return $"Regen Máx fora da faixa segura (0..150 A): {req.MaxBackCurrA} A.";
        if (req.StopBackCurrA > req.MaxBackCurrA)
            return $"Regen Stop ({req.StopBackCurrA} A) não pode exceder Regen Máx ({req.MaxBackCurrA} A).";
        if (req.PolePairs is < 1 or > 40)
            return $"Pares de polos fora da faixa segura (1..40): {req.PolePairs}.";
        if (req.ThrottleResponse is < 0 or > 2)
            return $"Resposta do acelerador fora da faixa (0..2): {req.ThrottleResponse}.";
        if (req.WeakA is < 0 or > 3)
            return $"Campo fraco (WeakA) fora da faixa (0..3): {req.WeakA}.";
        return null;
    }

    public async Task<WriteOperationResult> WriteBasicParametersAsync(
        BasicControllerWriteRequest request,
        CancellationToken cancellationToken = default)
    {
        var guardError = CheckPreconditions("WriteBasicParameters");
        if (guardError is not null)
            return new WriteOperationResult(false, guardError, []);

        var rangeError = ValidateBasicRequest(request);
        if (rangeError is not null)
        {
            _audit.Log("WriteBasicParameters", 0x00, [], "REJECTED_RANGE", rangeError);
            return new WriteOperationResult(false, rangeError, []);
        }

        // Regra 4 (RMW obrigatório): exigir snapshot de flash com bytes crus de 0x1A e 0x14
        var current = _transport.CurrentParameters;
        if (!current.HasAnyData || current.RawCfg26Low is null || current.RawCfg26High is null || current.RawUnk14High is null)
        {
            const string msg = "RMW bloqueado: aguarde a leitura completa da flash (blocos 0x12 e 0x18) antes de gravar.";
            _audit.Log("WriteBasicParameters", FardriverRegisters.WriteCfg26, [], "BLOCKED_NO_RMW_SNAPSHOT", msg);
            return new WriteOperationResult(false, msg, []);
        }

        byte newCfg26Low = (byte)((current.RawCfg26Low.Value & 0xC3)
            | ((request.ThrottleResponse & 0x03) << 2)
            | ((request.WeakA & 0x03) << 4));
        byte preservedCfg26High = current.RawCfg26High.Value;
        byte preservedUnk14High = current.RawUnk14High.Value;

        var commands = new List<(string Name, byte Addr, byte[] Frame, string Details)>
        {
            BuildUInt16Command("MaxLineCurr", FardriverRegisters.WriteMaxLineCurr, (ushort)Math.Round(request.MaxLineCurrA * 4.0), $"{current.MaxLineCurrA:F1}A -> {request.MaxLineCurrA:F1}A"),
            BuildUInt16Command("MaxPhaseCurr", FardriverRegisters.WriteMaxPhaseCurr, (ushort)Math.Round(request.MaxPhaseCurrA * 4.0), $"{current.MaxPhaseCurrA:F1}A -> {request.MaxPhaseCurrA:F1}A"),
            BuildUInt16Command("StopBackCurr", FardriverRegisters.WriteStopBackCurr, (ushort)request.StopBackCurrA, $"{current.StopBackCurrA}A -> {request.StopBackCurrA}A"),
            BuildUInt16Command("MaxBackCurr", FardriverRegisters.WriteMaxBackCurr, (ushort)request.MaxBackCurrA, $"{current.MaxBackCurrA}A -> {request.MaxBackCurrA}A"),
            ("PolePairs_RMW", FardriverRegisters.WritePolePairs,
                BuildWriteWordFrame(FardriverRegisters.WritePolePairs, (byte)request.PolePairs, preservedUnk14High, HeaderMode),
                $"polos={current.PolePairs}->{request.PolePairs}, unk14h=0x{preservedUnk14High:X2}"),
            ("Cfg26_RMW", FardriverRegisters.WriteCfg26,
                BuildWriteWordFrame(FardriverRegisters.WriteCfg26, newCfg26Low, preservedCfg26High, HeaderMode),
                $"cfg26l=0x{current.RawCfg26Low.Value:X2}->0x{newCfg26Low:X2}, cfg26h=0x{preservedCfg26High:X2}")
        };

        return await SendSerializedBatchAsync(commands, cancellationToken).ConfigureAwait(false);
    }

    public Task<WriteOperationResult> StartAutoLearnAsync(
        CriticalCommandConfirmation confirmation,
        CancellationToken cancellationToken = default) =>
        SendCriticalSysCmdAsync("StartAutoLearn", 0x02, confirmation, cancellationToken);

    public Task<WriteOperationResult> CancelAutoLearnAsync(
        CriticalCommandConfirmation confirmation,
        CancellationToken cancellationToken = default) =>
        SendCriticalSysCmdAsync("CancelAutoLearn", 0x03, confirmation, cancellationToken);

    public Task<WriteOperationResult> FactoryResetAsync(
        CriticalCommandConfirmation confirmation,
        CancellationToken cancellationToken = default) =>
        SendCriticalSysCmdAsync("FactoryReset", 0x08, confirmation, cancellationToken);

    private async Task<WriteOperationResult> SendCriticalSysCmdAsync(
        string commandName,
        byte sysCmdByte,
        CriticalCommandConfirmation? confirmation,
        CancellationToken cancellationToken)
    {
        var guardError = CheckPreconditions(commandName);
        if (guardError is not null)
            return new WriteOperationResult(false, guardError, []);

        // Regra 6: confirmação dupla explícita obrigatória
        if (confirmation is null ||
            !confirmation.OperatorConfirmed ||
            !string.Equals(confirmation.CommandName, commandName, StringComparison.Ordinal) ||
            string.IsNullOrWhiteSpace(confirmation.Reason))
        {
            string msg = $"Comando crítico '{commandName}' recusado: confirmação dupla explícita obrigatória.";
            _audit.Log(commandName, FardriverRegisters.WriteSysCmd, [], "BLOCKED_NO_CONFIRMATION", msg);
            return new WriteOperationResult(false, msg, []);
        }

        byte[] frame = BuildSysCmdFrame(sysCmdByte);
        return await SendSerializedBatchAsync(
            [(commandName, FardriverRegisters.WriteSysCmd, frame, $"confirmado='{confirmation.Reason}'")],
            cancellationToken).ConfigureAwait(false);
    }

    private (string Name, byte Addr, byte[] Frame, string Details) BuildUInt16Command(
        string name,
        byte addr,
        ushort rawValue,
        string details)
    {
        Span<byte> le = stackalloc byte[2];
        BinaryPrimitives.WriteUInt16LittleEndian(le, rawValue);
        return (name, addr, BuildWriteWordFrame(addr, le[0], le[1], HeaderMode), details);
    }

    private string? CheckPreconditions(string action)
    {
        // Regra 1: Estado ConnectedLive obrigatório
        if (_transport.State != ConnectionState.ConnectedLive)
        {
            string msg = $"Escrita bloqueada: conexão está em estado '{_transport.State}' (exigido ConnectedLive).";
            _audit.Log(action, 0x00, [], "BLOCKED_LINK_STATE", msg);
            return msg;
        }

        // Regra 2: Trava de sessão obrigatória
        if (!IsWriteUnlocked)
        {
            const string msg = "Escrita bloqueada: ative o desbloqueio explícito de gravação na sessão.";
            _audit.Log(action, 0x00, [], "BLOCKED_LOCKED", msg);
            return msg;
        }

        // Proteção adicional pré-Fase 0 em porta COM física
        if (!_transport.IsVirtualSession && !AllowPhysicalHardwareWrites)
        {
            const string msg = "Proteção Fase 0 ativa: escrita em porta COM física permanece bloqueada até validação das fixtures reais da ND72450. Use a Controladora Virtual (Loopback) para testes offline.";
            _audit.Log(action, 0x00, [], "BLOCKED_PHASE0_HARDWARE_GUARD", msg);
            return msg;
        }

        return null;
    }

    private async Task<WriteOperationResult> SendSerializedBatchAsync(
        IReadOnlyList<(string Name, byte Addr, byte[] Frame, string Details)> commands,
        CancellationToken cancellationToken)
    {
        var sentHex = new List<string>(commands.Count);
        await _writeLock.WaitAsync(cancellationToken).ConfigureAwait(false);
        try
        {
            for (int i = 0; i < commands.Count; i++)
            {
                var cmd = commands[i];
                if (_transport.State != ConnectionState.ConnectedLive)
                {
                    string lostMsg = $"Envio interrompido antes de '{cmd.Name}': link deixou ConnectedLive.";
                    _audit.Log(cmd.Name, cmd.Addr, cmd.Frame, "ABORTED_LINK_LOST", lostMsg);
                    return new WriteOperationResult(false, lostMsg, sentHex);
                }

                using var timeoutCts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
                timeoutCts.CancelAfter(_writeTimeout);

                try
                {
                    await _transport.EnqueueCommandFrameAsync(cmd.Frame, timeoutCts.Token).ConfigureAwait(false);
                    string hex = Convert.ToHexString(cmd.Frame);
                    sentHex.Add(hex);
                    _audit.Log(cmd.Name, cmd.Addr, cmd.Frame, "SENT", cmd.Details);
                }
                catch (Exception ex)
                {
                    _audit.Log(cmd.Name, cmd.Addr, cmd.Frame, "ERROR", ex.Message);
                    return new WriteOperationResult(false, $"Falha ao enviar '{cmd.Name}': {ex.Message}", sentHex);
                }

                if (i + 1 < commands.Count && _interCommandDelay > TimeSpan.Zero)
                    await Task.Delay(_interCommandDelay, cancellationToken).ConfigureAwait(false);
            }

            return new WriteOperationResult(true, $"{commands.Count} comando(s) enviado(s) e auditado(s) com sucesso.", sentHex);
        }
        finally
        {
            _writeLock.Release();
        }
    }

    public void Dispose() => _writeLock.Dispose();
}
