namespace FardriverPro.Core.Storage;

/// <summary>
/// Log persistente de auditoria para cada pacote de escrita enviado à controladora.
/// </summary>
public sealed class WriteAuditLogger
{
    private readonly object _sync = new();

    public string LogFilePath { get; }

    public WriteAuditLogger(string? logFilePath = null)
    {
        LogFilePath = logFilePath ?? Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "Leviata",
            "FardriverPro",
            "logs",
            "write_audit.log");
    }

    public void Log(string action, byte address, ReadOnlySpan<byte> frameBytes, string outcome, string? details = null)
    {
        var hex = frameBytes.IsEmpty ? "-" : Convert.ToHexString(frameBytes);
        var line = $"{DateTimeOffset.UtcNow:O} | {action} | addr=0x{address:X2} | tx={hex} | {outcome}" +
                   (string.IsNullOrWhiteSpace(details) ? string.Empty : $" | {details}");

        lock (_sync)
        {
            var dir = Path.GetDirectoryName(LogFilePath);
            if (!string.IsNullOrWhiteSpace(dir))
                Directory.CreateDirectory(dir);
            File.AppendAllText(LogFilePath, line + Environment.NewLine);
        }
    }
}
