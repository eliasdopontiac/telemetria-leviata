using System.IO.Ports;

namespace FardriverPro.Protocol;

public sealed class SystemSerialPortDiscovery : ISerialPortDiscovery
{
    public IReadOnlyList<string> GetAvailablePorts() =>
        SerialPort.GetPortNames().OrderBy(p => p, StringComparer.OrdinalIgnoreCase).ToArray();
}

public sealed class SystemSerialPortAdapter : ISerialPortAdapter
{
    private SerialPort? _port;

    public bool IsOpen => _port?.IsOpen == true;
    public string PortName => _port?.PortName ?? string.Empty;

    public void Open(string portName, int baudRate)
    {
        Close();
        _port = new SerialPort(portName, baudRate, Parity.None, 8, StopBits.One)
        {
            ReadTimeout = 150,
            WriteTimeout = 500
        };
        _port.Open();
    }

    public void PulseDtrRts()
    {
        if (_port is null || !_port.IsOpen) return;
        try
        {
            _port.DtrEnable = false;
            _port.RtsEnable = false;
            Thread.Sleep(80);
            _port.DtrEnable = true;
            _port.RtsEnable = true;
        }
        catch
        {
            // Adaptadores USB-TTL sem linhas DTR/RTS ignoram silenciosamente.
        }
    }

    public async Task<int> ReadAsync(byte[] buffer, int offset, int count, CancellationToken cancellationToken)
    {
        if (_port is null || !_port.IsOpen)
            return 0;

        int available = _port.BytesToRead;
        if (available <= 0)
        {
            await Task.Delay(10, cancellationToken).ConfigureAwait(false);
            return 0;
        }

        int toRead = Math.Min(count, available);
        return await _port.BaseStream.ReadAsync(buffer.AsMemory(offset, toRead), cancellationToken).ConfigureAwait(false);
    }

    public async Task WriteAsync(ReadOnlyMemory<byte> buffer, CancellationToken cancellationToken)
    {
        if (_port is null || !_port.IsOpen)
            throw new InvalidOperationException("Porta serial fechada.");

        await _port.BaseStream.WriteAsync(buffer, cancellationToken).ConfigureAwait(false);
        await _port.BaseStream.FlushAsync(cancellationToken).ConfigureAwait(false);
    }

    public void Close()
    {
        if (_port is null) return;
        try
        {
            if (_port.IsOpen)
                _port.Close();
        }
        catch
        {
            // Ignora erro ao fechar porta já removida fisicamente.
        }
        finally
        {
            _port.Dispose();
            _port = null;
        }
    }

    public ValueTask DisposeAsync()
    {
        Close();
        return ValueTask.CompletedTask;
    }
}
