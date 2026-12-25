using System.Globalization;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using FardriverPro.Core.Models;
using FardriverPro.Core.Storage;

namespace FardriverPro.Ui.ViewModels;

public sealed partial class DashboardViewModel : ObservableObject
{
    private TelemetrySnapshot? _previous;
    private readonly List<TelemetrySnapshot> _sessionSamples = new(4096);
    private readonly List<double> _xHistory = new(4096);
    private readonly List<double> _voltHistory = new(4096);
    private readonly List<double> _currHistory = new(4096);
    private readonly List<double> _rpmHistory = new(4096);
    private long _sampleTick;

    // Replay offline state
    private IReadOnlyList<TelemetrySnapshot>? _replaySamples;
    private bool _suppressReplaySeek;

    [ObservableProperty] private string _rpmDisplay = "—";
    [ObservableProperty] private string _rpmDelta = string.Empty;
    [ObservableProperty] private int _rpmDeltaSign;
    [ObservableProperty] private double _rpmFraction;

    [ObservableProperty] private string _voltageDisplay = "—";
    [ObservableProperty] private string _voltageDelta = string.Empty;
    [ObservableProperty] private int _voltageDeltaSign;
    [ObservableProperty] private double _voltageFraction;
    [ObservableProperty] private bool _voltageAlert;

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

    // Janela dos gráficos (10 s, 30 s, 60 s) e readout do cursor
    [ObservableProperty] private int _windowSeconds = 10;
    [ObservableProperty] private string _hoverReadoutText = "Passe o cursor sobre um gráfico para inspecionar";

    // Controles de Replay Offline (.CSV / .BIN)
    [ObservableProperty] private bool _isReplayMode;
    [ObservableProperty] private bool _isReplayPlaying;
    [ObservableProperty] private string _replaySourceName = string.Empty;
    [ObservableProperty] private int _replayIndex;
    [ObservableProperty] private int _replayMaxIndex;
    [ObservableProperty] private string _replayTimeText = "00:00 / 00:00";
    [ObservableProperty] private int _replaySpeed = 1;
    [ObservableProperty] private string _replayPlayButtonText = "Pausar";

    public bool IsWindow10Selected
    {
        get => WindowSeconds == 10;
        set { if (value) SetWindowSeconds(10); }
    }

    public bool IsWindow30Selected
    {
        get => WindowSeconds == 30;
        set { if (value) SetWindowSeconds(30); }
    }

    public bool IsWindow60Selected
    {
        get => WindowSeconds == 60;
        set { if (value) SetWindowSeconds(60); }
    }

    public string ChartSectionTitle => $"Análise de Desempenho em Tempo Real · janela de {WindowSeconds} s";

    public TelemetrySnapshot LatestSnapshot { get; private set; } = TelemetrySnapshot.Empty;

    public event Action<double[], double[], double[], double[], double>? PlotDataUpdated;
    public event Action? ExitReplayRequested;

    public IReadOnlyList<TelemetrySnapshot> GetSamplesSnapshot()
    {
        lock (_sessionSamples)
            return _sessionSamples.ToArray();
    }

    private void SetWindowSeconds(int seconds)
    {
        if (WindowSeconds == seconds) return;
        WindowSeconds = seconds;
        OnPropertyChanged(nameof(IsWindow10Selected));
        OnPropertyChanged(nameof(IsWindow30Selected));
        OnPropertyChanged(nameof(IsWindow60Selected));
        OnPropertyChanged(nameof(ChartSectionTitle));
        PublishCurrentWindow();
    }

    public void UpdateTelemetry(TelemetrySnapshot snapshot, ConnectionState state)
    {
        LatestSnapshot = snapshot;
        lock (_sessionSamples)
            _sessionSamples.Add(snapshot);

        ApplySnapshotToCards(snapshot, state);

        _sampleTick++;
        double x = _sampleTick * 0.1;
        _xHistory.Add(x);
        _voltHistory.Add(snapshot.VoltageV);
        _currHistory.Add(snapshot.CurrentA);
        _rpmHistory.Add(snapshot.Rpm);

        PublishCurrentWindow();
    }

    public void LoadReplaySession(ReplaySession session)
    {
        ResetSession();
        _replaySamples = session.Samples;
        lock (_sessionSamples)
            _sessionSamples.AddRange(session.Samples);

        IsReplayMode = true;
        IsReplayPlaying = true;
        ReplayPlayButtonText = "Pausar";
        ReplaySourceName = session.SourceName;
        ReplaySpeed = 1;
        ReplayMaxIndex = Math.Max(0, session.Samples.Count - 1);

        SeekReplayTo(0);
    }

    public void ExitReplay()
    {
        _replaySamples = null;
        IsReplayMode = false;
        IsReplayPlaying = false;
        ReplaySourceName = string.Empty;
        ReplayMaxIndex = 0;
        _suppressReplaySeek = true;
        ReplayIndex = 0;
        _suppressReplaySeek = false;
        ReplayTimeText = "00:00 / 00:00";
    }

    public void AdvanceReplayStep()
    {
        if (!IsReplayMode || !IsReplayPlaying || _replaySamples is null || _replaySamples.Count == 0)
            return;

        int next = ReplayIndex + Math.Max(1, ReplaySpeed);
        if (next >= _replaySamples.Count)
        {
            next = _replaySamples.Count - 1;
            IsReplayPlaying = false;
            ReplayPlayButtonText = "Reproduzir";
        }
        SeekReplayTo(next);
    }

    partial void OnReplayIndexChanged(int value)
    {
        if (!_suppressReplaySeek && IsReplayMode)
            SeekReplayTo(value);
    }

    [RelayCommand]
    public void ToggleReplayPlayPause()
    {
        if (!IsReplayMode || _replaySamples is null || _replaySamples.Count == 0) return;
        if (!IsReplayPlaying && ReplayIndex >= ReplayMaxIndex)
            SeekReplayTo(0);

        IsReplayPlaying = !IsReplayPlaying;
        ReplayPlayButtonText = IsReplayPlaying ? "Pausar" : "Reproduzir";
    }

    [RelayCommand]
    public void CycleReplaySpeed()
    {
        ReplaySpeed = ReplaySpeed switch
        {
            1 => 2,
            2 => 5,
            5 => 10,
            _ => 1
        };
    }

    [RelayCommand]
    public void RequestExitReplay()
    {
        ExitReplayRequested?.Invoke();
    }

    public void SeekReplayTo(int index)
    {
        if (_replaySamples is null || _replaySamples.Count == 0) return;
        index = Math.Clamp(index, 0, _replaySamples.Count - 1);

        _suppressReplaySeek = true;
        ReplayIndex = index;
        _suppressReplaySeek = false;

        var firstTs = _replaySamples[0].TimestampUtc;
        var lastTs = _replaySamples[^1].TimestampUtc;
        var current = _replaySamples[index];
        _previous = index > 0 ? _replaySamples[index - 1] : null;
        LatestSnapshot = current;

        ApplySnapshotToCards(current, ConnectionState.ConnectedLive);

        TimeSpan elapsed = current.TimestampUtc >= firstTs ? current.TimestampUtc - firstTs : TimeSpan.FromSeconds(index * 0.1);
        TimeSpan total = lastTs >= firstTs ? lastTs - firstTs : TimeSpan.FromSeconds((_replaySamples.Count - 1) * 0.1);
        ReplayTimeText = $"{FormatShort(elapsed)} / {FormatShort(total)} · #{index + 1}/{_replaySamples.Count}";

        // Reconstrói janela deslizante até o índice atual do replay
        int pointsToShow = Math.Min(index + 1, WindowSeconds * 10);
        int start = Math.Max(0, index + 1 - pointsToShow);
        var xs = new double[pointsToShow];
        var vs = new double[pointsToShow];
        var cs = new double[pointsToShow];
        var rs = new double[pointsToShow];

        for (int i = 0; i < pointsToShow; i++)
        {
            var s = _replaySamples[start + i];
            double tSec = s.TimestampUtc >= firstTs ? (s.TimestampUtc - firstTs).TotalSeconds : (start + i) * 0.1;
            xs[i] = tSec;
            vs[i] = s.VoltageV;
            cs[i] = s.CurrentA;
            rs[i] = s.Rpm;
        }

        PlotDataUpdated?.Invoke(xs, vs, cs, rs, WindowSeconds);
    }

    private void ApplySnapshotToCards(TelemetrySnapshot snapshot, ConnectionState state)
    {
        var prev = _previous;
        RpmDisplay = snapshot.Rpm.ToString(CultureInfo.InvariantCulture);
        RpmFraction = Math.Clamp(snapshot.Rpm / 6000.0, 0.0, 1.0);
        SetDelta(prev is null ? 0 : snapshot.Rpm - prev.Rpm, "RPM", true, out var rTxt, out var rSign);
        RpmDelta = rTxt;
        RpmDeltaSign = rSign;

        VoltageDisplay = snapshot.VoltageV.ToString("F1", CultureInfo.InvariantCulture);
        VoltageFraction = Math.Clamp((snapshot.VoltageV - 36.0) / 28.0, 0.0, 1.0);
        VoltageAlert = snapshot.VoltageV is > 1.0 and < 44.0;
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
        ErrorStatusText = snapshot.ErrorCode != 0 ? snapshot.ErrorDescription : (IsReplayMode ? "replay offline" : "sistema ok");

        IsStale = state == ConnectionState.Stale;
        _previous = snapshot;
    }

    private void PublishCurrentWindow()
    {
        if (IsReplayMode)
        {
            SeekReplayTo(ReplayIndex);
            return;
        }

        int maxPoints = WindowSeconds * 10;
        int count = _xHistory.Count;
        if (count == 0)
        {
            PlotDataUpdated?.Invoke([], [], [], [], WindowSeconds);
            return;
        }

        int start = Math.Max(0, count - maxPoints);
        int len = count - start;
        var xs = new double[len];
        var vs = new double[len];
        var cs = new double[len];
        var rs = new double[len];

        _xHistory.CopyTo(start, xs, 0, len);
        _voltHistory.CopyTo(start, vs, 0, len);
        _currHistory.CopyTo(start, cs, 0, len);
        _rpmHistory.CopyTo(start, rs, 0, len);

        PlotDataUpdated?.Invoke(xs, vs, cs, rs, WindowSeconds);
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
        _xHistory.Clear();
        _voltHistory.Clear();
        _currHistory.Clear();
        _rpmHistory.Clear();

        RpmDisplay = VoltageDisplay = CurrentDisplay = PowerDisplay = SocDisplay =
            TorqueDisplay = MotorTempDisplay = MosfetTempDisplay = ThrottleDisplay = PhaseOffsetDisplay = "—";
        RpmFraction = VoltageFraction = CurrentFraction = PowerFraction = SocFraction =
            TorqueFraction = MotorTempFraction = MosfetTempFraction = ThrottleFraction = PhaseOffsetFraction = 0.0;
        RpmDelta = VoltageDelta = CurrentDelta = PowerDelta = TorqueDelta = string.Empty;
        RpmDeltaSign = VoltageDeltaSign = CurrentDeltaSign = PowerDeltaSign = TorqueDeltaSign = 0;
        MotorTempAlert = MosfetTempAlert = VoltageAlert = false;
        HallA = HallB = HallC = Forward = Reverse = Brake = Motion = false;
        IsStale = false;
        StaleBannerMessage = string.Empty;
        IsErrorActive = false;
        IsHealthyOnline = false;
        ErrorStatusText = "aguardando conexão";
        HoverReadoutText = "Passe o cursor sobre um gráfico para inspecionar";
        LatestSnapshot = TelemetrySnapshot.Empty;

        PlotDataUpdated?.Invoke([], [], [], [], WindowSeconds);
    }

    private static string FormatShort(TimeSpan t) =>
        t.TotalHours >= 1
            ? t.ToString(@"hh\:mm\:ss", CultureInfo.InvariantCulture)
            : t.ToString(@"mm\:ss", CultureInfo.InvariantCulture);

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
