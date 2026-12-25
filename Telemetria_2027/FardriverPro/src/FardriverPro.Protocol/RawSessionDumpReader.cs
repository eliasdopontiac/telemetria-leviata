using FardriverPro.Core.Models;
using FardriverPro.Core.Storage;

namespace FardriverPro.Protocol;

/// <summary>
/// Reconstrói uma sessão completa de replay a partir de um dump binário bruto (.bin)
/// capturado pelo tools/capture_fardriver.py ou diretamente da UART 19200 bps.
/// </summary>
public static class RawSessionDumpReader
{
    public static ReplaySession LoadBinFile(string filePath)
    {
        byte[] raw = File.ReadAllBytes(filePath);
        return ParseRawBytes(raw, Path.GetFileName(filePath));
    }

    public static ReplaySession ParseRawBytes(ReadOnlySpan<byte> rawBytes, string sourceName)
    {
        var parser = new FardriverFrameParser();
        var frames = parser.PushBytes(rawBytes);
        if (frames.Count == 0)
            throw new InvalidDataException($"Nenhum frame Fardriver válido (CRC16) encontrado em '{sourceName}'.");

        var samples = new List<TelemetrySnapshot>(frames.Count / 3 + 1);
        var errors = new List<ErrorEntry>();
        var telemetry = TelemetrySnapshot.Empty;
        var parameters = ControllerParameters.Empty;
        var baseUtc = DateTimeOffset.UtcNow.AddSeconds(-frames.Count * 0.025);
        int lastErr = 0;
        long packetCount = 0;

        for (int i = 0; i < frames.Count; i++)
        {
            var f = frames[i];
            var ts = baseUtc.AddMilliseconds(i * 25.0);
            (telemetry, parameters) = FardriverCodec.DecodeBlock(f.Address, f.Data12, telemetry, parameters, ts);
            packetCount++;
            telemetry = telemetry with { ValidPacketCount = packetCount };

            if (f.Address == 0xE2)
            {
                if (telemetry.ErrorCode != 0 && telemetry.ErrorCode != lastErr)
                    errors.Add(new ErrorEntry(ts.ToLocalTime(), telemetry.ErrorCode, telemetry.ErrorDescription));
                lastErr = telemetry.ErrorCode;
            }

            if (f.Address is 0xE2 or 0xE8)
                samples.Add(telemetry);
        }

        if (samples.Count == 0)
            samples.Add(telemetry);

        return new ReplaySession(
            sourceName,
            samples,
            errors,
            parameters.HasAnyData ? parameters : null);
    }
}
