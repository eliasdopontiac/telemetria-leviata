using System.Collections.Immutable;
using System.Text.Json.Serialization;

namespace FardriverPro.Core.Models;

/// <summary>
/// Perfil de configuração JSON interoperável com perfis de bancada.
/// </summary>
public sealed record ControllerProfile
{
    public int SchemaVersion { get; init; } = 2;
    public DateTimeOffset SavedAtUtc { get; init; } = DateTimeOffset.UtcNow;

    [JsonPropertyName("pole_pairs")]
    public int PolePairs { get; init; } = 4;

    [JsonPropertyName("rated_speed")]
    public int RatedSpeedRpm { get; init; }

    [JsonPropertyName("rated_voltage")]
    public double RatedVoltageV { get; init; } = 72.0;

    [JsonPropertyName("rated_power")]
    public int RatedPowerW { get; init; }

    [JsonPropertyName("max_speed")]
    public int MaxSpeedRpm { get; init; }

    [JsonPropertyName("phase_offset")]
    public double PhaseOffsetDeg { get; init; }

    [JsonPropertyName("direction")]
    public int Direction { get; init; }

    [JsonPropertyName("max_line_curr")]
    public double MaxLineCurrA { get; init; } = 80.0;

    [JsonPropertyName("max_phase_curr")]
    public double MaxPhaseCurrA { get; init; } = 250.0;

    [JsonPropertyName("stop_back_curr")]
    public int StopBackCurrA { get; init; } = 30;

    [JsonPropertyName("throttle_response")]
    public int ThrottleResponse { get; init; }

    [JsonPropertyName("weaka")]
    public int WeakA { get; init; }

    [JsonPropertyName("throttle_low")]
    public double ThrottleLowV { get; init; }

    [JsonPropertyName("throttle_high")]
    public double ThrottleHighV { get; init; }

    [JsonPropertyName("low_vol_protect")]
    public double LowVolProtectV { get; init; }

    [JsonPropertyName("motor_temp_protect")]
    public int MotorTempProtectC { get; init; }

    [JsonPropertyName("mos_temp_protect")]
    public int MosTempProtectC { get; init; }

    [JsonPropertyName("start_ki")]
    public int StartKi { get; init; }

    [JsonPropertyName("mid_ki")]
    public int MidKi { get; init; }

    [JsonPropertyName("max_ki")]
    public int MaxKi { get; init; }

    [JsonPropertyName("start_kp")]
    public int StartKp { get; init; }

    [JsonPropertyName("mid_kp")]
    public int MidKp { get; init; }

    [JsonPropertyName("max_kp")]
    public int MaxKp { get; init; }

    [JsonPropertyName("ratio_table")]
    public Dictionary<string, int> RatioTable { get; init; } = new();

    [JsonPropertyName("nratio_table")]
    public Dictionary<string, int> NRatioTable { get; init; } = new();

    public static ControllerProfile FromParameters(ControllerParameters p) => new()
    {
        PolePairs = p.PolePairs,
        RatedSpeedRpm = p.RatedSpeedRpm,
        RatedVoltageV = p.RatedVoltageV,
        RatedPowerW = p.RatedPowerW,
        MaxSpeedRpm = p.MaxSpeedRpm,
        PhaseOffsetDeg = p.PhaseOffsetDeg,
        Direction = p.Direction,
        MaxLineCurrA = p.MaxLineCurrA,
        MaxPhaseCurrA = p.MaxPhaseCurrA,
        StopBackCurrA = p.StopBackCurrA,
        ThrottleResponse = p.ThrottleResponse,
        WeakA = p.WeakA,
        ThrottleLowV = p.ThrottleLowV,
        ThrottleHighV = p.ThrottleHighV,
        LowVolProtectV = p.LowVolProtectV,
        MotorTempProtectC = p.MotorTempProtectC,
        MosTempProtectC = p.MosTempProtectC,
        StartKi = p.StartKi,
        MidKi = p.MidKi,
        MaxKi = p.MaxKi,
        StartKp = p.StartKp,
        MidKp = p.MidKp,
        MaxKp = p.MaxKp,
        RatioTable = new Dictionary<string, int>(p.RatioTable),
        NRatioTable = new Dictionary<string, int>(p.NRatioTable)
    };

    public ControllerParameters ApplyTo(ControllerParameters baseParams)
    {
        var ratio = baseParams.RatioTable.ToBuilder();
        foreach (var kv in RatioTable)
            ratio[kv.Key] = kv.Value;

        var nratio = baseParams.NRatioTable.ToBuilder();
        foreach (var kv in NRatioTable)
            nratio[kv.Key] = kv.Value;

        return baseParams with
        {
            PolePairs = PolePairs,
            RatedSpeedRpm = RatedSpeedRpm,
            RatedVoltageV = RatedVoltageV,
            RatedPowerW = RatedPowerW,
            MaxSpeedRpm = MaxSpeedRpm,
            PhaseOffsetDeg = PhaseOffsetDeg,
            Direction = Direction,
            MaxLineCurrA = MaxLineCurrA > 0 ? MaxLineCurrA : baseParams.MaxLineCurrA,
            MaxPhaseCurrA = MaxPhaseCurrA > 0 ? MaxPhaseCurrA : baseParams.MaxPhaseCurrA,
            StopBackCurrA = StopBackCurrA > 0 ? StopBackCurrA : baseParams.StopBackCurrA,
            ThrottleResponse = ThrottleResponse,
            WeakA = WeakA,
            ThrottleLowV = ThrottleLowV,
            ThrottleHighV = ThrottleHighV,
            LowVolProtectV = LowVolProtectV,
            MotorTempProtectC = MotorTempProtectC,
            MosTempProtectC = MosTempProtectC,
            StartKi = StartKi,
            MidKi = MidKi,
            MaxKi = MaxKi,
            StartKp = StartKp,
            MidKp = MidKp,
            MaxKp = MaxKp,
            RatioTable = ratio.ToImmutable(),
            NRatioTable = nratio.ToImmutable(),
            HasAnyData = true
        };
    }
}
