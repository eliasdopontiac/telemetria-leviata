using System.Globalization;
using System.Text;
using FardriverPro.Core.Models;

namespace FardriverPro.Core.Storage;

/// <summary>
/// Grava continuamente em disco (CSV) cada amostra de telemetria para evitar perda de testes em caso de queda.
/// </summary>
public sealed class SessionCsvRecorder : IDisposable
{
    private readonly object _sync = new();
    private readonly StreamWriter _writer;
    private readonly DateTimeOffset _sessionStartUtc;
    private int _samplesSinceFlush;
    private bool _disposed;

    public string FilePath { get; }
    public long SampleCount { get; private set; }

    public SessionCsvRecorder(string directoryPath, string? fileName = null)
    {
        Directory.CreateDirectory(directoryPath);
        _sessionStartUtc = DateTimeOffset.UtcNow;
        var resolvedName = string.IsNullOrWhiteSpace(fileName)
            ? $"Sessao_Fardriver_{DateTime.Now:yyyyMMdd_HHmmss}.csv"
            : fileName;
        FilePath = Path.Combine(directoryPath, resolvedName);

        var stream = new FileStream(FilePath, FileMode.Create, FileAccess.Write, FileShare.Read);
        _writer = new StreamWriter(stream, new UTF8Encoding(encoderShouldEmitUTF8Identifier: true));
        _writer.WriteLine(
            "Sample,TimestampUtc,ElapsedSec,State,Rpm,VoltageV,CurrentA,PowerW,TorqueNm," +
            "MotorTempC,MosfetTempC,ThrottleV,BatterySocPct,HallA,HallB,HallC,Forward,Reverse,Brake,Motion,ErrorCode,PhaseOffsetDeg");
        _writer.Flush();
    }

    public static string GetDefaultSessionsDirectory() =>
        Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "Leviata",
            "FardriverPro",
            "Sessions");

    public void RecordSample(TelemetrySnapshot snapshot, ConnectionState state)
    {
        lock (_sync)
        {
            if (_disposed) return;

            var elapsed = Math.Max(0.0, (snapshot.TimestampUtc - _sessionStartUtc).TotalSeconds);
            _writer.WriteLine(string.Create(
                CultureInfo.InvariantCulture,
                $"{SampleCount},{snapshot.TimestampUtc:O},{elapsed:F3},{state},{snapshot.Rpm},{snapshot.VoltageV:F2},{snapshot.CurrentA:F2}," +
                $"{snapshot.PowerW:F1},{snapshot.TorqueNm:F1},{snapshot.MotorTempC},{snapshot.MosfetTempC},{snapshot.ThrottleV:F2}," +
                $"{snapshot.BatterySocPct},{(snapshot.HallA ? 1 : 0)},{(snapshot.HallB ? 1 : 0)},{(snapshot.HallC ? 1 : 0)}," +
                $"{(snapshot.Forward ? 1 : 0)},{(snapshot.Reverse ? 1 : 0)},{(snapshot.Brake ? 1 : 0)},{(snapshot.Motion ? 1 : 0)}," +
                $"{snapshot.ErrorCode},{snapshot.PhaseOffsetDeg:F1}"));

            SampleCount++;
            _samplesSinceFlush++;
            if (_samplesSinceFlush >= 10)
            {
                _writer.Flush();
                _samplesSinceFlush = 0;
            }
        }
    }

    public void Flush()
    {
        lock (_sync)
        {
            if (!_disposed)
                _writer.Flush();
        }
    }

    public void Dispose()
    {
        lock (_sync)
        {
            if (_disposed) return;
            _disposed = true;
            _writer.Flush();
            _writer.Dispose();
        }
    }
}
