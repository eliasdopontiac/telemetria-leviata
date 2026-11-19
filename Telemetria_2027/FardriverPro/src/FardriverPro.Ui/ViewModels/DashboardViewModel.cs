using System.Globalization;
using CommunityToolkit.Mvvm.ComponentModel;
using FardriverPro.Core.Models;

namespace FardriverPro.Ui.ViewModels;

public sealed partial class DashboardViewModel : ObservableObject
{
    public const int SlidingWindowCapacity = 100; // 10 s @ 10 Hz

    private TelemetrySnapshot? _previous;
    private readonly List<TelemetrySnapshot> _sessionSamples = new(4096);
    private readonly Queue<double> _xWindow = new(SlidingWindowCapacity + 1);
    private readonly Queue<double> _voltWindow = new(SlidingWindowCapacity + 1);
    private readonly Queue<double> _currWindow = new(SlidingWindowCapacity + 1);
    private readonly Queue<double> _rpmWindow = new(SlidingWindowCapacity + 1);
    private long _sampleTick;

    [ObservableProperty] private string _rpmDisplay = "—";
    [ObservableProperty] private string _rpmDelta = string.Empty;
    [ObservableProperty] private int _rpmDeltaSign;
    [ObservableProperty] private double _rpmFraction;

    [ObservableProperty] private string _voltageDisplay = "—";
    [ObservableProperty] private string _voltageDelta = string.Empty;
    [ObservableProperty] private int _voltageDeltaSign;
    [ObservableProperty] private double _voltageFraction;

    [ObservableProperty] private string _currentDisplay = "—";
    [ObservableProperty] private string _currentDelta = string.Empty;
    [ObservableProperty] private int _currentDeltaSign;
    [ObservableProperty] private double _currentFraction;

    [ObservableProperty] private string _powerDisplay = "—";
    [ObservableProperty] private string _powerDelta = string.Empty;
    [ObservableProperty] private int _powerDeltaSign;
    [ObservableProperty] private double _powerFraction;

    [ObservableProperty] private string _socDisplay = "—";
    [ObservableProperty] private double _socFraction;

    [ObservableProperty] private string _torqueDisplay = "—";
    [ObservableProperty] private string _torqueDelta = string.Empty;
    [ObservableProperty] private int _torqueDeltaSign;
    [ObservableProperty] private double _torqueFraction;

    [ObservableProperty] private string _motorTempDisplay = "—";
    [ObservableProperty] private double _motorTempFraction;

    [ObservableProperty] private string _mosfetTempDisplay = "—";
    [ObservableProperty] private double _mosfetTempFraction;

    [ObservableProperty] private string _throttleDisplay = "—";
    [ObservableProperty] private double _throttleFraction;

    [ObservableProperty] private string _phaseOffsetDisplay = "—";
    [ObservableProperty] private double _phaseOffsetFraction;

    [ObservableProperty] private bool _motorTempAlert;
    [ObservableProperty] private bool _mosfetTempAlert;

    [ObservableProperty] private bool _hallA;
    [ObservableProperty] private bool _hallB;
    [ObservableProperty] private bool _hallC;
    [ObservableProperty] private bool _forward;
    [ObservableProperty] private bool _reverse;
    [ObservableProperty] private bool _brake;
    [ObservableProperty] private bool _motion;

    [ObservableProperty] private bool _isStale;
    [ObservableProperty] private string _staleBannerMessage = string.Empty;

    [ObservableProperty] private string _errorStatusText = "aguardando conexão";
    [ObservableProperty] private bool _isErrorActive;
    [ObservableProperty] private bool _isHealthyOnline;

    public TelemetrySnapshot LatestSnapshot { get; private set; } = TelemetrySnapshot.Empty;

    public event Action<double[], double[], double[], double[]>? PlotDataUpdated;

    public IReadOnlyList<TelemetrySnapshot> GetSamplesSnapshot()
    {
        lock (_sessionSamples)
            return _sessionSamples.ToArray();
    }

    public void UpdateTelemetry(TelemetrySnapshot snapshot, ConnectionState state)
    {
        LatestSnapshot = snapshot;
        lock (_sessionSamples)
            _sessionSamples.Add(snapshot);

        var prev = _previous;
        RpmDisplay = snapshot.Rpm.ToString(CultureInfo.InvariantCulture);
        RpmFraction = Math.Clamp(snapshot.Rpm / 6000.0, 0.0, 1.0);
        SetDelta(prev is null ? 0 : snapshot.Rpm - prev.Rpm, "RPM", true, out var rTxt, out var rSign);
        RpmDelta = rTxt;
        RpmDeltaSign = rSign;

        VoltageDisplay = snapshot.VoltageV.ToString("F1", CultureInfo.InvariantCulture);
        VoltageFraction = Math.Clamp((snapshot.VoltageV - 36.0) / 28.0, 0.0, 1.0);
        SetDelta(prev is null ? 0 : snapshot.VoltageV - prev.VoltageV, "V", false, out var vTxt, out var vSign);
        VoltageDelta = vTxt;
        VoltageDeltaSign = vSign;

        CurrentDisplay = snapshot.CurrentA.ToString("F1", CultureInfo.InvariantCulture);
        CurrentFraction = Math.Clamp(Math.Abs(snapshot.CurrentA) / 150.0, 0.0, 1.0);
        SetDelta(prev is null ? 0 : snapshot.CurrentA - prev.CurrentA, "A", false, out var cTxt, out var cSign);
        CurrentDelta = cTxt;
        CurrentDeltaSign = cSign;

        PowerDisplay = snapshot.PowerW.ToString("F0", CultureInfo.InvariantCulture);
        PowerFraction = Math.Clamp(Math.Abs(snapshot.PowerW) / 6000.0, 0.0, 1.0);
        SetDelta(prev is null ? 0 : snapshot.PowerW - prev.PowerW, "W", false, out var pTxt, out var pSign);
        PowerDelta = pTxt;
        PowerDeltaSign = pSign;

        SocDisplay = snapshot.BatterySocPct.ToString(CultureInfo.InvariantCulture);
        SocFraction = Math.Clamp(snapshot.BatterySocPct / 100.0, 0.0, 1.0);

        TorqueDisplay = snapshot.TorqueNm.ToString("F1", CultureInfo.InvariantCulture);
        TorqueFraction = Math.Clamp(snapshot.TorqueNm / 80.0, 0.0, 1.0);
        SetDelta(prev is null ? 0 : snapshot.TorqueNm - prev.TorqueNm, "N·m", false, out var tTxt, out var tSign);
        TorqueDelta = tTxt;
        TorqueDeltaSign = tSign;

        MotorTempDisplay = snapshot.MotorTempC.ToString(CultureInfo.InvariantCulture);
        MotorTempFraction = Math.Clamp(snapshot.MotorTempC / 120.0, 0.0, 1.0);

        MosfetTempDisplay = snapshot.MosfetTempC.ToString(CultureInfo.InvariantCulture);
        MosfetTempFraction = Math.Clamp(snapshot.MosfetTempC / 100.0, 0.0, 1.0);

        ThrottleDisplay = snapshot.ThrottleV.ToString("F2", CultureInfo.InvariantCulture);
        ThrottleFraction = Math.Clamp(snapshot.ThrottleV / 5.0, 0.0, 1.0);

        PhaseOffsetDisplay = snapshot.PhaseOffsetDeg.ToString("F1", CultureInfo.InvariantCulture);
        PhaseOffsetFraction = Math.Clamp(Math.Abs(snapshot.PhaseOffsetDeg) / 180.0, 0.0, 1.0);

        MotorTempAlert = snapshot.MotorTempC > 80;
        MosfetTempAlert = snapshot.MosfetTempC > 70;

        HallA = snapshot.HallA;
        HallB = snapshot.HallB;
        HallC = snapshot.HallC;
        Forward = snapshot.Forward;
        Reverse = snapshot.Reverse;
        Brake = snapshot.Brake;
        Motion = snapshot.Motion;

        IsErrorActive = snapshot.ErrorCode != 0;
        IsHealthyOnline = snapshot.ErrorCode == 0 && state == ConnectionState.ConnectedLive;
        ErrorStatusText = snapshot.ErrorCode != 0 ? snapshot.ErrorDescription : "sistema ok";

        IsStale = state == ConnectionState.Stale;
        _previous = snapshot;

        _sampleTick++;
        EnqueueSlidingPoint(_sampleTick * 0.1, snapshot.VoltageV, snapshot.CurrentA, snapshot.Rpm);
        PlotDataUpdated?.Invoke(_xWindow.ToArray(), _voltWindow.ToArray(), _currWindow.ToArray(), _rpmWindow.ToArray());
    }

    public void UpdateConnectionState(ConnectionState state, DateTimeOffset? lastPacketUtc)
    {
        IsStale = state is ConnectionState.Stale or ConnectionState.Faulted;
        if (state == ConnectionState.Stale && lastPacketUtc.HasValue)
        {
            double sec = Math.Max(0, (DateTimeOffset.UtcNow - lastPacketUtc.Value).TotalSeconds);
            StaleBannerMessage = $"Sem pacotes válidos há {sec:F1} s — valores mantidos na última leitura.";
            IsHealthyOnline = false;
        }
        else if (state == ConnectionState.Faulted)
        {
            StaleBannerMessage = "Falha de comunicação serial. Verifique cabo USB-TTL e porta COM.";
            IsHealthyOnline = false;
        }
        else if (state == ConnectionState.Disconnected)
        {
            IsStale = false;
            StaleBannerMessage = string.Empty;
            IsHealthyOnline = false;
            IsErrorActive = false;
            ErrorStatusText = "aguardando conexão";
        }
        else if (state == ConnectionState.ConnectedLive)
        {
            IsStale = false;
            StaleBannerMessage = string.Empty;
            IsHealthyOnline = LatestSnapshot.ErrorCode == 0;
        }
    }

    public void ResetSession()
    {
        lock (_sessionSamples)
            _sessionSamples.Clear();
        _previous = null;
        _sampleTick = 0;
        _xWindow.Clear();
        _voltWindow.Clear();
        _currWindow.Clear();
        _rpmWindow.Clear();

        RpmDisplay = VoltageDisplay = CurrentDisplay = PowerDisplay = SocDisplay =
            TorqueDisplay = MotorTempDisplay = MosfetTempDisplay = ThrottleDisplay = PhaseOffsetDisplay = "—";
        RpmFraction = VoltageFraction = CurrentFraction = PowerFraction = SocFraction =
            TorqueFraction = MotorTempFraction = MosfetTempFraction = ThrottleFraction = PhaseOffsetFraction = 0.0;
        RpmDelta = VoltageDelta = CurrentDelta = PowerDelta = TorqueDelta = string.Empty;
        RpmDeltaSign = VoltageDeltaSign = CurrentDeltaSign = PowerDeltaSign = TorqueDeltaSign = 0;
        MotorTempAlert = MosfetTempAlert = false;
        HallA = HallB = HallC = Forward = Reverse = Brake = Motion = false;
        IsStale = false;
        StaleBannerMessage = string.Empty;
        IsErrorActive = false;
        IsHealthyOnline = false;
        ErrorStatusText = "aguardando conexão";
        LatestSnapshot = TelemetrySnapshot.Empty;

        PlotDataUpdated?.Invoke([], [], [], []);
    }

    private void EnqueueSlidingPoint(double x, double volt, double curr, double rpm)
    {
        if (_xWindow.Count >= SlidingWindowCapacity)
        {
            _xWindow.Dequeue();
            _voltWindow.Dequeue();
            _currWindow.Dequeue();
            _rpmWindow.Dequeue();
        }
        _xWindow.Enqueue(x);
        _voltWindow.Enqueue(volt);
        _currWindow.Enqueue(curr);
        _rpmWindow.Enqueue(rpm);
    }

    private static void SetDelta(double delta, string unit, bool intFormat, out string text, out int sign)
    {
        if (Math.Abs(delta) < 0.05)
        {
            text = string.Empty;
            sign = 0;
            return;
        }

        sign = delta > 0 ? 1 : -1;
        string arrow = delta > 0 ? "↑" : "↓";
        string formatted = intFormat
            ? Math.Abs((int)Math.Round(delta)).ToString(CultureInfo.InvariantCulture)
            : Math.Abs(delta).ToString("F1", CultureInfo.InvariantCulture);
        text = $"{arrow} {formatted} {unit}";
    }
}
