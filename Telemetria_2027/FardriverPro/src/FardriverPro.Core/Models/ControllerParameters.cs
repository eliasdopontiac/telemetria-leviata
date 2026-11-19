using System.Collections.Immutable;

namespace FardriverPro.Core.Models;

/// <summary>
/// Parâmetros completos lidos da flash (ou arquivo .HEB) da controladora ND72450.
/// Inclui os bytes crus de registradores com bitfields (0x1A e 0x14) para Read-Modify-Write seguro na Fase 3.
/// </summary>
public sealed record ControllerParameters
{
    public static readonly IReadOnlyList<string> RpmLabels =
    [
        "min", "500", "1000", "1500", "2000", "2500", "3000", "3500", "4000", "4500",
        "5000", "5500", "6000", "6500", "7000", "7500", "8000", "8500", "9000", "max"
    ];

    public static readonly IReadOnlyList<string> TempSensorNames =
    [
        "Desativado (NoTempSensor)",
        "PTC",
        "NTC230K",
        "KTY84-130",
        "CACU",
        "KTY83-122",
        "NTC10K",
        "NTC100K"
    ];

    public static readonly IReadOnlyDictionary<string, (int StartKi, int MidKi, int MaxKi, int StartKp, int MidKp, int MaxKp)> PidPresets =
        new Dictionary<string, (int, int, int, int, int, int)>
        {
            ["Motor Pequena Potência"] = (8, 8, 12, 80, 80, 120),
            ["Potência Média"] = (6, 6, 9, 60, 60, 90),
            ["Alta Potência"] = (4, 4, 6, 40, 40, 60),
            ["Ultra Alta Potência"] = (2, 2, 3, 20, 20, 30)
        };

    // Motor
    public int PolePairs { get; init; } = 4;
    public int MaxSpeedRpm { get; init; }
    public int RatedSpeedRpm { get; init; }
    public int RatedPowerW { get; init; }
    public double RatedVoltageV { get; init; } = 72.0;
    public double PhaseOffsetDeg { get; init; }
    public int Direction { get; init; }
    public int BackSpeedRpm { get; init; }
    public int LowSpeedRpm { get; init; }

    // Correntes e regeneração
    public double MaxLineCurrA { get; init; } = 80.0;
    public double MaxPhaseCurrA { get; init; } = 250.0;
    public double CustomMaxLineCurrA { get; init; }
    public double CustomMaxPhaseCurrA { get; init; }
    public int StopBackCurrA { get; init; } = 30;
    public int MaxBackCurrA { get; init; } = 38;

    // Acelerador e campo fraco
    public double ThrottleLowV { get; init; } = 0.8;
    public double ThrottleHighV { get; init; } = 4.2;
    public int FollowConfig { get; init; }
    public int ThrottleResponse { get; init; }
    public int WeakA { get; init; }
    public int BrakeConfig { get; init; }
    public int TempSensor { get; init; } = 3; // KTY84-130

    // Proteções
    public double LowVolProtectV { get; init; } = 42.0;
    public int MotorTempProtectC { get; init; } = 120;
    public int MotorTempRestoreC { get; init; } = 100;
    public int MosTempProtectC { get; init; } = 95;
    public int MosTempRestoreC { get; init; } = 80;

    // PID e bateria/torque
    public int StartKi { get; init; }
    public int MidKi { get; init; }
    public int MaxKi { get; init; }
    public int StartKp { get; init; }
    public int MidKp { get; init; }
    public int MaxKp { get; init; }
    public int ZeroBattCoeff { get; init; }
    public int FullBattCoeff { get; init; }
    public int TorqueCoeff { get; init; } = 8192;

    // Versões e Weakening avançado
    public string HardwareVersion { get; init; } = "—";
    public string SoftwareVersion { get; init; } = "—";
    public int An { get; init; }
    public int Lm { get; init; }

    // Tabelas completas de 20 pontos (BUG-10 corrigido)
    public ImmutableDictionary<string, int> RatioTable { get; init; } = CreateDefaultRatioTable();
    public ImmutableDictionary<string, int> NRatioTable { get; init; } = CreateDefaultNRatioTable();

    // Bytes crus preservados para RMW (BUG-03)
    public byte? RawCfg26Low { get; init; }
    public byte? RawCfg26High { get; init; }
    public byte? RawUnk14High { get; init; }

    public bool HasAnyData { get; init; }

    public static ControllerParameters Empty { get; } = new();

    private static ImmutableDictionary<string, int> CreateDefaultRatioTable()
    {
        var builder = ImmutableDictionary.CreateBuilder<string, int>();
        foreach (var label in RpmLabels)
            builder[label] = 100;
        return builder.ToImmutable();
    }

    private static ImmutableDictionary<string, int> CreateDefaultNRatioTable()
    {
        var builder = ImmutableDictionary.CreateBuilder<string, int>();
        for (int i = 0; i < 20; i++)
            builder[$"n{i}"] = 0;
        return builder.ToImmutable();
    }
}
