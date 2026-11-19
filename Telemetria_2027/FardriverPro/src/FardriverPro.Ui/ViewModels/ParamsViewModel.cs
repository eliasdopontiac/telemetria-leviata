using System.Collections.ObjectModel;
using CommunityToolkit.Mvvm.ComponentModel;
using FardriverPro.Core.Models;

namespace FardriverPro.Ui.ViewModels;

public sealed partial class RatioRowItem : ObservableObject
{
    public string RpmLabel { get; }
    [ObservableProperty] private int _ratioValue;
    [ObservableProperty] private int _regenValue;

    public RatioRowItem(string rpmLabel, int ratioValue, int regenValue)
    {
        RpmLabel = rpmLabel;
        _ratioValue = ratioValue;
        _regenValue = regenValue;
    }
}

public sealed partial class ParamsViewModel : ObservableObject
{
    [ObservableProperty] private string _firmwareBanner = "Versão do firmware: — | Hardware: —";
    [ObservableProperty] private string _sourceBanner = "Aguardando leitura da flash ou importação de arquivo .HEB / .JSON";

    [ObservableProperty] private int _polePairs = 4;
    [ObservableProperty] private int _ratedSpeedRpm;
    [ObservableProperty] private double _ratedVoltageV = 72.0;
    [ObservableProperty] private int _ratedPowerW;
    [ObservableProperty] private int _maxSpeedRpm;
    [ObservableProperty] private double _phaseOffsetDeg;
    [ObservableProperty] private int _directionIndex;

    [ObservableProperty] private double _maxLineCurrA = 80.0;
    [ObservableProperty] private double _maxPhaseCurrA = 250.0;
    [ObservableProperty] private double _customMaxLineCurrA;
    [ObservableProperty] private int _stopBackCurrA = 30;
    [ObservableProperty] private int _throttleResponseIndex;
    [ObservableProperty] private int _weakAIndex;
    [ObservableProperty] private int _tempSensorIndex = 3;

    [ObservableProperty] private double _throttleLowV = 0.80;
    [ObservableProperty] private double _throttleHighV = 4.20;
    [ObservableProperty] private double _lowVolProtectV = 42.0;
    [ObservableProperty] private int _motorTempProtectC = 120;
    [ObservableProperty] private int _mosTempProtectC = 95;

    [ObservableProperty] private string _selectedPidPreset = "Personalizado";
    [ObservableProperty] private int _startKi;
    [ObservableProperty] private int _midKi;
    [ObservableProperty] private int _maxKi;
    [ObservableProperty] private int _startKp;
    [ObservableProperty] private int _midKp;
    [ObservableProperty] private int _maxKp;

    public IReadOnlyList<string> PidPresetNames { get; } =
        [.. ControllerParameters.PidPresets.Keys, "Personalizado"];

    public IReadOnlyList<string> DirectionOptions { get; } = ["Esquerda (Padrão)", "Direita (Invertido)"];
    public IReadOnlyList<string> ThrottleOptions { get; } = ["Linear (Padrão)", "Sport (Agressivo)", "ECO (Econômico)"];
    public IReadOnlyList<string> WeakAOptions { get; } = ["Nível 0 (Desligado)", "Nível 1", "Nível 2", "Nível 3 (Máximo)"];
    public IReadOnlyList<string> TempSensorOptions => ControllerParameters.TempSensorNames;

    public ObservableCollection<RatioRowItem> RatioRows { get; } = [];

    public ControllerParameters CurrentParameters { get; private set; } = ControllerParameters.Empty;

    public ParamsViewModel()
    {
        for (int i = 0; i < ControllerParameters.RpmLabels.Count; i++)
            RatioRows.Add(new RatioRowItem(ControllerParameters.RpmLabels[i], 100, 0));
    }

    partial void OnSelectedPidPresetChanged(string value)
    {
        if (ControllerParameters.PidPresets.TryGetValue(value, out var p))
        {
            StartKi = p.StartKi;
            MidKi = p.MidKi;
            MaxKi = p.MaxKi;
            StartKp = p.StartKp;
            MidKp = p.MidKp;
            MaxKp = p.MaxKp;
        }
    }

    public void LoadFromParameters(ControllerParameters parameters, string sourceLabel)
    {
        CurrentParameters = parameters;
        FirmwareBanner = $"Versão do firmware: {parameters.SoftwareVersion} | Hardware: {parameters.HardwareVersion} | Modo: Somente Leitura (Fase 2)";
        SourceBanner = sourceLabel;

        PolePairs = parameters.PolePairs;
        RatedSpeedRpm = parameters.RatedSpeedRpm;
        RatedVoltageV = parameters.RatedVoltageV;
        RatedPowerW = parameters.RatedPowerW;
        MaxSpeedRpm = parameters.MaxSpeedRpm;
        PhaseOffsetDeg = parameters.PhaseOffsetDeg;
        DirectionIndex = Math.Clamp(parameters.Direction, 0, DirectionOptions.Count - 1);

        MaxLineCurrA = parameters.MaxLineCurrA;
        MaxPhaseCurrA = parameters.MaxPhaseCurrA;
        CustomMaxLineCurrA = parameters.CustomMaxLineCurrA;
        StopBackCurrA = parameters.StopBackCurrA;
        ThrottleResponseIndex = Math.Clamp(parameters.ThrottleResponse, 0, ThrottleOptions.Count - 1);
        WeakAIndex = Math.Clamp(parameters.WeakA, 0, WeakAOptions.Count - 1);
        TempSensorIndex = Math.Clamp(parameters.TempSensor, 0, TempSensorOptions.Count - 1);

        ThrottleLowV = parameters.ThrottleLowV;
        ThrottleHighV = parameters.ThrottleHighV;
        LowVolProtectV = parameters.LowVolProtectV;
        MotorTempProtectC = parameters.MotorTempProtectC;
        MosTempProtectC = parameters.MosTempProtectC;

        StartKi = parameters.StartKi;
        MidKi = parameters.MidKi;
        MaxKi = parameters.MaxKi;
        StartKp = parameters.StartKp;
        MidKp = parameters.MidKp;
        MaxKp = parameters.MaxKp;
        SelectedPidPreset = "Personalizado";

        for (int i = 0; i < ControllerParameters.RpmLabels.Count; i++)
        {
            string lbl = ControllerParameters.RpmLabels[i];
            int r = parameters.RatioTable.TryGetValue(lbl, out var rv) ? rv : 100;
            int nr = parameters.NRatioTable.TryGetValue($"n{i}", out var nrv) ? nrv : 0;
            RatioRows[i].RatioValue = r;
            RatioRows[i].RegenValue = nr;
        }
    }

    public ControllerParameters BuildSnapshotForExport()
    {
        var ratio = CurrentParameters.RatioTable.ToBuilder();
        var nratio = CurrentParameters.NRatioTable.ToBuilder();
        for (int i = 0; i < RatioRows.Count; i++)
        {
            ratio[RatioRows[i].RpmLabel] = RatioRows[i].RatioValue;
            nratio[$"n{i}"] = RatioRows[i].RegenValue;
        }

        return CurrentParameters with
        {
            PolePairs = PolePairs,
            RatedSpeedRpm = RatedSpeedRpm,
            RatedVoltageV = RatedVoltageV,
            RatedPowerW = RatedPowerW,
            MaxSpeedRpm = MaxSpeedRpm,
            PhaseOffsetDeg = PhaseOffsetDeg,
            Direction = DirectionIndex,
            MaxLineCurrA = MaxLineCurrA,
            MaxPhaseCurrA = MaxPhaseCurrA,
            StopBackCurrA = StopBackCurrA,
            ThrottleResponse = ThrottleResponseIndex,
            WeakA = WeakAIndex,
            TempSensor = TempSensorIndex,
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
