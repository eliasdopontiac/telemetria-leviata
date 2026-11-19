namespace FardriverPro.Protocol;

public interface ISerialPortAdapter : IAsyncDisposable
{
    bool IsOpen { get; }
    string PortName { get; }
    void Open(string portName, int baudRate);
    Task<int> ReadAsync(byte[] buffer, int offset, int count, CancellationToken cancellationToken);
    Task WriteAsync(ReadOnlyMemory<byte> buffer, CancellationToken cancellationToken);
    void PulseDtrRts();
    void Close();
}

public interface ISerialPortDiscovery
{
    IReadOnlyList<string> GetAvailablePorts();
}
