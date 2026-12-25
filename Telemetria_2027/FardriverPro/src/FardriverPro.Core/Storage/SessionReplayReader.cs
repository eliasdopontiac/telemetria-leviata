using System.Globalization;
using FardriverPro.Core.Models;

namespace FardriverPro.Core.Storage;

public sealed record ReplaySession(
    string SourceName,
    IReadOnlyList<TelemetrySnapshot> Samples,
    IReadOnlyList<ErrorEntry> Errors,
    ControllerParameters? Parameters = null);

/// <summary>
/// Lê arquivos CSV salvos pelo SessionCsvRecorder ou pela exportação manual do Fardriver Pro
/// para reprodução (replay) offline e geração posterior de relatórios HTML.
/// </summary>
public static class SessionReplayReader
{
    public static ReplaySession LoadCsvFile(string filePath)
    {
        var lines = File.ReadAllLines(filePath);
        return ParseCsvLines(lines, Path.GetFileName(filePath));
    }

    public static ReplaySession ParseCsvLines(IReadOnlyList<string> lines, string sourceName)
    {
        if (lines.Count < 2)
            throw new InvalidDataException($"Arquivo CSV '{sourceName}' não contém amostras.");

        var headers = lines[0].TrimStart('\uFEFF').Split(',')
            .Select((h, idx) => (Name: h.Trim(), Index: idx))
            .ToDictionary(x => x.Name, x => x.Index, StringComparer.OrdinalIgnoreCase);

        int colTs = FindCol(headers, "TimestampUtc");
        int colRpm = FindCol(headers, "Rpm", "RPM");
        int colVolt = FindCol(headers, "VoltageV", "Tensao_V");
        int colCurr = FindCol(headers, "CurrentA", "Corrente_A");
        int colPower = FindCol(headers, "PowerW", "Potencia_W");
        int colTorque = FindCol(headers, "TorqueNm", "Torque_Nm");
        int colMotT = FindCol(headers, "MotorTempC", "Temp_Motor_C");
        int colMosT = FindCol(headers, "MosfetTempC", "Temp_Ctrl_C");
        int colThrot = FindCol(headers, "ThrottleV", "Acelerador_V");
        int colSoc = FindCol(headers, "BatterySocPct", "SOC_Pct");
        int colHallA = FindCol(headers, "HallA");
        int colHallB = FindCol(headers, "HallB");
        int colHallC = FindCol(headers, "HallC");
        int colFwd = FindCol(headers, "Forward");
        int colRev = FindCol(headers, "Reverse");
        int colBrk = FindCol(headers, "Brake");
        int colMot = FindCol(headers, "Motion");
        int colErr = FindCol(headers, "ErrorCode", "Erro");
        int colPhase = FindCol(headers, "PhaseOffsetDeg");

        if (colRpm < 0 || colVolt < 0 || colCurr < 0)
            throw new InvalidDataException($"Cabeçalho CSV incompatível em '{sourceName}' (colunas RPM/Tensão/Corrente ausentes).");

        var samples = new List<TelemetrySnapshot>(lines.Count - 1);
        var errors = new List<ErrorEntry>();
        var fallbackBase = DateTimeOffset.UtcNow.AddSeconds(-(lines.Count - 1) * 0.1);
        int lastErr = 0;

        for (int i = 1; i < lines.Count; i++)
        {
            if (string.IsNullOrWhiteSpace(lines[i])) continue;
            var cols = lines[i].Split(',');

            var ts = colTs >= 0 && colTs < cols.Length &&
                     DateTimeOffset.TryParse(cols[colTs], CultureInfo.InvariantCulture, DateTimeStyles.RoundtripKind, out var parsedTs)
                ? parsedTs
                : fallbackBase.AddMilliseconds((i - 1) * 100);

            int rpm = ReadInt(cols, colRpm);
            double volt = ReadDouble(cols, colVolt);
            double curr = ReadDouble(cols, colCurr);
            double power = colPower >= 0 ? ReadDouble(cols, colPower) : volt * curr;
            int errCode = ReadInt(cols, colErr);

            var snap = new TelemetrySnapshot
            {
                TimestampUtc = ts,
                Rpm = rpm,
                VoltageV = volt,
                CurrentA = curr,
                PowerW = power,
                TorqueNm = ReadDouble(cols, colTorque),
                MotorTempC = ReadInt(cols, colMotT),
                MosfetTempC = ReadInt(cols, colMosT),
                ThrottleV = ReadDouble(cols, colThrot),
                BatterySocPct = ReadInt(cols, colSoc),
                HallA = ReadBool(cols, colHallA),
                HallB = ReadBool(cols, colHallB),
                HallC = ReadBool(cols, colHallC),
                Forward = ReadBool(cols, colFwd),
                Reverse = ReadBool(cols, colRev),
                Brake = ReadBool(cols, colBrk),
                Motion = ReadBool(cols, colMot),
                ErrorCode = errCode,
                ErrorDescription = FardriverErrorCatalog.GetDescription(errCode),
                PhaseOffsetDeg = ReadDouble(cols, colPhase),
                ValidPacketCount = samples.Count + 1
            };
            samples.Add(snap);

            if (errCode != 0 && errCode != lastErr)
                errors.Add(new ErrorEntry(ts.ToLocalTime(), errCode, snap.ErrorDescription));
            lastErr = errCode;
        }

        if (samples.Count == 0)
            throw new InvalidDataException($"Nenhuma amostra válida encontrada no CSV '{sourceName}'.");

        return new ReplaySession(sourceName, samples, errors);
    }

    private static int FindCol(Dictionary<string, int> map, params string[] names)
    {
        foreach (var n in names)
            if (map.TryGetValue(n, out int idx)) return idx;
        return -1;
    }

    private static int ReadInt(string[] cols, int idx) =>
        idx >= 0 && idx < cols.Length && int.TryParse(cols[idx], NumberStyles.Integer, CultureInfo.InvariantCulture, out int v) ? v : 0;

    private static double ReadDouble(string[] cols, int idx) =>
        idx >= 0 && idx < cols.Length && double.TryParse(cols[idx], NumberStyles.Float, CultureInfo.InvariantCulture, out double v) ? v : 0.0;

    private static bool ReadBool(string[] cols, int idx) =>
        idx >= 0 && idx < cols.Length && (cols[idx].Trim() == "1" || cols[idx].Equals("true", StringComparison.OrdinalIgnoreCase));
}
