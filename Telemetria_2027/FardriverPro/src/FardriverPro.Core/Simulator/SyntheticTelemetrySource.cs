using FardriverPro.Core.Models;

namespace FardriverPro.Core.Simulator;

/// <summary>
/// Gera amostras sintéticas realistas para o modo offline (--demo) sem necessidade da controladora física.
/// </summary>
public sealed class SyntheticTelemetrySource
{
    private long _tick;

    public TelemetrySnapshot NextSnapshot()
    {
        _tick++;
        double t = _tick * 0.1; // 10 Hz

        // Ciclo de aceleração suave com trecho de regeneração/freio
        double phase = t % 24.0;
        bool brake = phase is >= 19.0 and < 22.0;
        double throttleNorm = phase switch
        {
            < 3.0 => 0.0,
            < 11.0 => (phase - 3.0) / 8.0,
            < 17.0 => 0.85 + 0.15 * Math.Sin((phase - 11.0) * 1.4),
            < 19.0 => Math.Max(0.0, 0.85 * (1.0 - (phase - 17.0) / 2.0)),
            _ => 0.0
        };

        int rpm = brake
            ? (int)Math.Max(0, 2600 - (phase - 19.0) * 850)
            : (int)Math.Round(throttleNorm * 4850 + (throttleNorm > 0.05 ? 90 * Math.Sin(t * 2.5) : 0));
        if (rpm < 20) rpm = 0;

        double current = brake
            ? -22.0 * (rpm / 2600.0)
            : Math.Round(1.5 + throttleNorm * 118.0 + 4.0 * Math.Sin(t * 1.8), 1);

        double voltage = Math.Round(54.2 - Math.Max(0, current) * 0.028 - Math.Min(1.2, t * 0.002), 1);
        double power = Math.Round(voltage * current, 1);
        double torque = Math.Round(rpm > 0 ? Math.Abs(current) * 0.42 : 0.0, 1);
        double throttleV = Math.Round(0.85 + throttleNorm * 3.35, 2);

        int hallSector = (int)(_tick % 6);
        bool ha = hallSector is 0 or 1 or 5;
        bool hb = hallSector is 1 or 2 or 3;
        bool hc = hallSector is 3 or 4 or 5;

        int motorTemp = (int)Math.Round(38 + Math.Min(35, t * 0.12) + 2.0 * Math.Sin(t * 0.2));
        int mosTemp = (int)Math.Round(33 + Math.Min(28, t * 0.09) + 1.5 * Math.Cos(t * 0.15));

        return new TelemetrySnapshot
        {
            TimestampUtc = DateTimeOffset.UtcNow,
            Rpm = rpm,
            VoltageV = voltage,
            CurrentA = current,
            PowerW = power,
            TorqueNm = torque,
            MotorTempC = motorTemp,
            MosfetTempC = mosTemp,
            BatterySocPct = (int)Math.Clamp(Math.Round((voltage - 42.0) / 12.6 * 100.0), 0, 100),
            ThrottleV = throttleV,
            PhaseOffsetDeg = 120.0,
            HallA = rpm > 0 ? ha : true,
            HallB = rpm > 0 ? hb : false,
            HallC = rpm > 0 ? hc : true,
            Forward = rpm > 0 || throttleNorm > 0.02,
            Reverse = false,
            Brake = brake,
            Motion = rpm > 0,
            ErrorCode = 0,
            ErrorDescription = FardriverErrorCatalog.GetDescription(0),
            ValidPacketCount = _tick
        };
    }

    public static ControllerParameters CreateDemoParameters() => new()
    {
        PolePairs = 5,
        MaxSpeedRpm = 5500,
        RatedSpeedRpm = 4200,
        RatedPowerW = 4000,
        RatedVoltageV = 48.0,
        PhaseOffsetDeg = 120.0,
        Direction = 0,
        BackSpeedRpm = 900,
        LowSpeedRpm = 1800,
        MaxLineCurrA = 120.0,
        MaxPhaseCurrA = 320.0,
        CustomMaxLineCurrA = 120.0,
        CustomMaxPhaseCurrA = 320.0,
        StopBackCurrA = 30,
        MaxBackCurrA = 40,
        ThrottleLowV = 0.85,
        ThrottleHighV = 4.20,
        FollowConfig = 0,
        ThrottleResponse = 1,
        WeakA = 1,
        BrakeConfig = 0,
        TempSensor = 3, // KTY84-130
        LowVolProtectV = 40.0,
        MotorTempProtectC = 120,
        MotorTempRestoreC = 100,
        MosTempProtectC = 95,
        MosTempRestoreC = 80,
        StartKi = 6,
        MidKi = 6,
        MaxKi = 9,
        StartKp = 60,
        MidKp = 60,
        MaxKp = 90,
        ZeroBattCoeff = 420,
        FullBattCoeff = 546,
        TorqueCoeff = 8192,
        HardwareVersion = "D",
        SoftwareVersion = "7",
        An = 2,
        Lm = 4,
        RawCfg26Low = 0x14,
        RawCfg26High = 0x00,
        RawUnk14High = 0x59,
        HasAnyData = true
    };
}
