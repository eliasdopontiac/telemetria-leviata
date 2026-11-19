namespace FardriverPro.Core.Models;

/// <summary>
/// Fotografia imutável da telemetria em tempo real da controladora Fardriver ND72450.
/// </summary>
public sealed record TelemetrySnapshot
{
    public DateTimeOffset TimestampUtc { get; init; } = DateTimeOffset.UtcNow;

    // Potência e rotação
    public int Rpm { get; init; }
    public double VoltageV { get; init; }
    public double CurrentA { get; init; }
    public double PowerW { get; init; }
    public double TorqueNm { get; init; }

    // Temperaturas e bateria
    public int MotorTempC { get; init; }
    public int MosfetTempC { get; init; }
    public int BatterySocPct { get; init; }

    // Acelerador e diagnóstico
    public double ThrottleV { get; init; }
    public double PhaseOffsetDeg { get; init; }

    // Sensores Hall (A/B/C)
    public bool HallA { get; init; }
    public bool HallB { get; init; }
    public bool HallC { get; init; }

    // Status de movimento
    public bool Forward { get; init; }
    public bool Reverse { get; init; }
    public bool Brake { get; init; }
    public bool Motion { get; init; }

    // Erro ativo (0 = OK)
    public int ErrorCode { get; init; }
    public string ErrorDescription { get; init; } = FardriverErrorCatalog.GetDescription(0);

    // Contadores de diagnóstico
    public long ValidPacketCount { get; init; }

    public static TelemetrySnapshot Empty { get; } = new();
}
