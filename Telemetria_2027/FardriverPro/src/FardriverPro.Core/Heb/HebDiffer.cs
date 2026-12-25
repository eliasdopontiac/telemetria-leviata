using System.Globalization;
using FardriverPro.Core.Models;

namespace FardriverPro.Core.Heb;

public sealed record ParameterDiffItem(
    string Category,
    string ParameterName,
    string BaselineValue,
    string CurrentValue);

/// <summary>
/// Compara duas calibrações (.HEB, perfil .JSON ou flash atual) destacando todas as divergências.
/// </summary>
public static class HebDiffer
{
    public static IReadOnlyList<ParameterDiffItem> Compare(ControllerParameters baseline, ControllerParameters current)
    {
        var diffs = new List<ParameterDiffItem>();

        CompareDouble("Limites", "Corrente Linha Máx. (A)", baseline.MaxLineCurrA, current.MaxLineCurrA, "F1");
        CompareDouble("Limites", "Corrente Fase Máx. (A)", baseline.MaxPhaseCurrA, current.MaxPhaseCurrA, "F1");
        CompareInt("Limites", "Regen Stop (A)", baseline.StopBackCurrA, current.StopBackCurrA);
        CompareInt("Limites", "Regen Máx. (A)", baseline.MaxBackCurrA, current.MaxBackCurrA);

        CompareInt("Motor", "Pares de Polos", baseline.PolePairs, current.PolePairs);
        CompareInt("Motor", "Velocidade Nominal (RPM)", baseline.RatedSpeedRpm, current.RatedSpeedRpm);
        CompareInt("Motor", "Velocidade Máxima (RPM)", baseline.MaxSpeedRpm, current.MaxSpeedRpm);
        CompareDouble("Motor", "Tensão Nominal (V)", baseline.RatedVoltageV, current.RatedVoltageV, "F1");
        CompareInt("Motor", "Potência Nominal (W)", baseline.RatedPowerW, current.RatedPowerW);
        CompareDouble("Motor", "Offset de Fase (°)", baseline.PhaseOffsetDeg, current.PhaseOffsetDeg, "F1");
        CompareInt("Motor", "Direção", baseline.Direction, current.Direction);

        CompareInt("Acelerador/WF", "Resposta Acelerador", baseline.ThrottleResponse, current.ThrottleResponse);
        CompareInt("Acelerador/WF", "Campo Fraco (WeakA)", baseline.WeakA, current.WeakA);
        CompareInt("Acelerador/WF", "Sensor Temp. Motor", baseline.TempSensor, current.TempSensor);
        CompareDouble("Acelerador/WF", "Acelerador Idle (V)", baseline.ThrottleLowV, current.ThrottleLowV, "F2");
        CompareDouble("Acelerador/WF", "Acelerador Full (V)", baseline.ThrottleHighV, current.ThrottleHighV, "F2");

        CompareDouble("Proteções", "Subtensão (V)", baseline.LowVolProtectV, current.LowVolProtectV, "F1");
        CompareInt("Proteções", "Temp. Motor Prot. (°C)", baseline.MotorTempProtectC, current.MotorTempProtectC);
        CompareInt("Proteções", "Temp. Ctrl Prot. (°C)", baseline.MosTempProtectC, current.MosTempProtectC);

        CompareInt("PID", "StartKI", baseline.StartKi, current.StartKi);
        CompareInt("PID", "MidKI", baseline.MidKi, current.MidKi);
        CompareInt("PID", "MaxKI", baseline.MaxKi, current.MaxKi);
        CompareInt("PID", "StartKP", baseline.StartKp, current.StartKp);
        CompareInt("PID", "MidKP", baseline.MidKp, current.MidKp);
        CompareInt("PID", "MaxKP", baseline.MaxKp, current.MaxKp);

        for (int i = 0; i < ControllerParameters.RpmLabels.Count; i++)
        {
            string lbl = ControllerParameters.RpmLabels[i];
            int bRatio = baseline.RatioTable.TryGetValue(lbl, out var bv) ? bv : 100;
            int cRatio = current.RatioTable.TryGetValue(lbl, out var cv) ? cv : 100;
            CompareInt("Tabela Ratio", $"Ratio [{lbl} RPM] (%)", bRatio, cRatio);

            int bRegen = baseline.NRatioTable.TryGetValue($"n{i}", out var br) ? br : 0;
            int cRegen = current.NRatioTable.TryGetValue($"n{i}", out var cr) ? cr : 0;
            CompareInt("Tabela Regen", $"Regen [{lbl} RPM] (%)", bRegen, cRegen);
        }

        return diffs;

        void CompareInt(string cat, string name, int a, int b)
        {
            if (a != b)
                diffs.Add(new ParameterDiffItem(cat, name, a.ToString(CultureInfo.InvariantCulture), b.ToString(CultureInfo.InvariantCulture)));
        }

        void CompareDouble(string cat, string name, double a, double b, string fmt)
        {
            if (Math.Abs(a - b) > 0.005)
                diffs.Add(new ParameterDiffItem(cat, name, a.ToString(fmt, CultureInfo.InvariantCulture), b.ToString(fmt, CultureInfo.InvariantCulture)));
        }
    }
}
