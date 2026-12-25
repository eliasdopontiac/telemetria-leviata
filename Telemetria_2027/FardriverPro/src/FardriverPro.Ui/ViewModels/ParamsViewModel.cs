using System.Collections.ObjectModel;
using System.IO;
using System.Windows;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using FardriverPro.Core.Heb;
using FardriverPro.Core.Models;
using FardriverPro.Protocol;
using Microsoft.Win32;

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
    private FardriverWriter? _writer;
    private bool _suppressCurveEvents;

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
    [ObservableProperty] private int _maxBackCurrA = 38;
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

    // Ferramentas offline (.HEB template + Diff)
    [ObservableProperty] private string? _loadedHebTemplatePath;
    [ObservableProperty] private bool _hasDiffResults;
    [ObservableProperty] private string _diffSummaryText = string.Empty;

    // Porta única de escrita segura (Fase 3)
    private bool _isWriteUnlocked;
    [ObservableProperty] private bool _canWriteToActiveSession;
    [ObservableProperty] private string _writeGuardNotice = "Proteção Fase 0: escrita bloqueada em porta COM física. Conecte em 'ND72450 Virtual (Loopback)' para testar o FardriverWriter offline.";
    [ObservableProperty] private string _writeStatusText = "Trava de gravação ativada (modo seguro).";

    public bool IsWriteUnlocked
    {
        get => _isWriteUnlocked;
        set
        {
            if (SetProperty(ref _isWriteUnlocked, value))
            {
                if (_writer is not null)
                    _writer.IsWriteUnlocked = value;
                WriteStatusText = value
                    ? "Escrita desbloqueada na sessão (todas as 7 regras de segurança e auditoria ativas)."
                    : "Trava de gravação ativada (modo seguro).";
            }
        }
    }

    public IReadOnlyList<string> PidPresetNames { get; } =
        [.. ControllerParameters.PidPresets.Keys, "Personalizado"];

    public IReadOnlyList<string> DirectionOptions { get; } = ["Esquerda (Padrão)", "Direita (Invertido)"];
    public IReadOnlyList<string> ThrottleOptions { get; } = ["Linear (Padrão)", "Sport (Agressivo)", "ECO (Econômico)"];
    public IReadOnlyList<string> WeakAOptions { get; } = ["Nível 0 (Desligado)", "Nível 1", "Nível 2", "Nível 3 (Máximo)"];
    public IReadOnlyList<string> TempSensorOptions => ControllerParameters.TempSensorNames;

    public ObservableCollection<RatioRowItem> RatioRows { get; } = [];
    public ObservableCollection<ParameterDiffItem> DiffItems { get; } = [];

    public ControllerParameters CurrentParameters { get; private set; } = ControllerParameters.Empty;

    public event Action<double[], double[]>? RatioCurveChanged;

    public ParamsViewModel()
    {
        for (int i = 0; i < ControllerParameters.RpmLabels.Count; i++)
        {
            var row = new RatioRowItem(ControllerParameters.RpmLabels[i], 100, 0);
            row.PropertyChanged += (_, _) =>
            {
                if (!_suppressCurveEvents)
                    NotifyCurveChanged();
            };
            RatioRows.Add(row);
        }
    }

    public void AttachWriter(FardriverWriter writer)
    {
        _writer = writer;
        _writer.IsWriteUnlocked = _isWriteUnlocked;
    }

    public void UpdateWriteSessionContext(ConnectionState state, bool isVirtualSession)
    {
        if (state != ConnectionState.ConnectedLive)
        {
            IsWriteUnlocked = false;
            CanWriteToActiveSession = false;
            WriteGuardNotice = "Conecte em 'ND72450 Virtual (Loopback)' para testar escrita segura offline (COM física permanece protegida até a Fase 0).";
            return;
        }

        if (isVirtualSession)
        {
            CanWriteToActiveSession = true;
            WriteGuardNotice = "Sessão ND72450 Virtual (Loopback) ativa — FardriverWriter pronto para testes com RMW, auditoria e read-back em tempo real.";
        }
        else
        {
            CanWriteToActiveSession = _writer?.AllowPhysicalHardwareWrites == true;
            WriteGuardNotice = CanWriteToActiveSession
                ? "ATENÇÃO: Escrita habilitada em porta COM física. Faça backup .HEB antes de gravar."
                : "Proteção Fase 0 ativa: leitura liberada na porta COM física, escrita bloqueada até validação das fixtures reais.";
        }
    }

    public (double[] Ratios, double[] Regens) GetRatioCurveArrays()
    {
        var r = new double[RatioRows.Count];
        var n = new double[RatioRows.Count];
        for (int i = 0; i < RatioRows.Count; i++)
        {
            r[i] = RatioRows[i].RatioValue;
            n[i] = RatioRows[i].RegenValue;
        }
        return (r, n);
    }

    private void NotifyCurveChanged()
    {
        var (r, n) = GetRatioCurveArrays();
        RatioCurveChanged?.Invoke(r, n);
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

    public void LoadFromParameters(ControllerParameters parameters, string sourceLabel, string? hebTemplatePath = null)
    {
        CurrentParameters = parameters;
        if (!string.IsNullOrWhiteSpace(hebTemplatePath))
            LoadedHebTemplatePath = hebTemplatePath;

        string modeLabel = CanWriteToActiveSession ? "Escrita Segura (Loopback Virtual)" : "Somente Leitura / Edição Offline";
        FirmwareBanner = $"Versão do firmware: {parameters.SoftwareVersion} | Hardware: {parameters.HardwareVersion} | {modeLabel}";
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
        MaxBackCurrA = parameters.MaxBackCurrA;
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

        _suppressCurveEvents = true;
        try
        {
            for (int i = 0; i < ControllerParameters.RpmLabels.Count; i++)
            {
                string lbl = ControllerParameters.RpmLabels[i];
                int r = parameters.RatioTable.TryGetValue(lbl, out var rv) ? rv : 100;
                int nr = parameters.NRatioTable.TryGetValue($"n{i}", out var nrv) ? nrv : 0;
                RatioRows[i].RatioValue = r;
                RatioRows[i].RegenValue = nr;
            }
        }
        finally
        {
            _suppressCurveEvents = false;
        }
        NotifyCurveChanged();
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
            MaxBackCurrA = MaxBackCurrA,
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

    [RelayCommand]
    public void ExportEditedHeb()
    {
        string? template = LoadedHebTemplatePath;
        if (string.IsNullOrWhiteSpace(template) || !File.Exists(template))
        {
            var openTemplate = new OpenFileDialog
            {
                Title = "Selecionar Arquivo .HEB Base (Template)",
                Filter = "Arquivos Fardriver (*.heb)|*.heb|Todos (*.*)|*.*"
            };
            if (openTemplate.ShowDialog() != true) return;
            template = openTemplate.FileName;
            LoadedHebTemplatePath = template;
        }

        var saveDlg = new SaveFileDialog
        {
            Title = "Exportar Backup .HEB Editado",
            FileName = $"Calibracao_Leviata_{DateTime.Now:yyyyMMdd_HHmm}.heb",
            Filter = "Arquivos Fardriver (*.heb)|*.heb"
        };
        if (saveDlg.ShowDialog() != true) return;

        try
        {
            HebParser.SaveFile(template, saveDlg.FileName, BuildSnapshotForExport());
            MessageBox.Show(
                $"Backup .HEB salvo com preservação de bitfields em:\n{saveDlg.FileName}",
                "Fardriver Pro — .HEB Exportado",
                MessageBoxButton.OK,
                MessageBoxImage.Information);
        }
        catch (Exception ex)
        {
            MessageBox.Show($"Erro ao exportar .HEB:\n{ex.Message}", "Erro", MessageBoxButton.OK, MessageBoxImage.Error);
        }
    }

    [RelayCommand]
    public void CompareWithHeb()
    {
        var openDlg = new OpenFileDialog
        {
            Title = "Comparar Calibração Atual com Arquivo .HEB",
            Filter = "Arquivos Fardriver (*.heb)|*.heb|Todos (*.*)|*.*"
        };
        if (openDlg.ShowDialog() != true) return;

        try
        {
            var baseline = HebParser.ParseFile(openDlg.FileName);
            var current = BuildSnapshotForExport();
            var diffs = HebDiffer.Compare(baseline, current);

            DiffItems.Clear();
            foreach (var d in diffs)
                DiffItems.Add(d);

            HasDiffResults = true;
            DiffSummaryText = diffs.Count == 0
                ? $"Nenhuma diferença encontrada frente a {Path.GetFileName(openDlg.FileName)}."
                : $"{diffs.Count} diferença(s) frente a {Path.GetFileName(openDlg.FileName)}:";
        }
        catch (Exception ex)
        {
            MessageBox.Show($"Falha ao comparar .HEB:\n{ex.Message}", "Erro", MessageBoxButton.OK, MessageBoxImage.Error);
        }
    }

    [RelayCommand]
    public void CloseDiff()
    {
        DiffItems.Clear();
        HasDiffResults = false;
        DiffSummaryText = string.Empty;
    }

    [RelayCommand]
    public async Task WriteBasicParametersAsync()
    {
        if (_writer is null) return;

        var req = new BasicControllerWriteRequest(
            MaxLineCurrA,
            MaxPhaseCurrA,
            StopBackCurrA,
            MaxBackCurrA,
            PolePairs,
            ThrottleResponseIndex,
            WeakAIndex);

        var result = await _writer.WriteBasicParametersAsync(req);
        WriteStatusText = result.Message;
        MessageBox.Show(
            result.Succeeded
                ? $"{result.Message}\n\nFrames TX auditados:\n{string.Join("\n", result.SentHexFrames)}"
                : result.Message,
            result.Succeeded ? "Gravação Concluída" : "Escrita Bloqueada",
            MessageBoxButton.OK,
            result.Succeeded ? MessageBoxImage.Information : MessageBoxImage.Warning);
    }

    [RelayCommand]
    public Task StartAutoLearnAsync() =>
        ExecuteCriticalCommandAsync(
            "StartAutoLearn",
            "Iniciar Auto-Learn do Motor",
            "ATENÇÃO: O motor irá girar livremente durante o Auto-Learn.\nConfirme que o eixo/hélice está completamente desacoplado e seguro.",
            (w, c) => w.StartAutoLearnAsync(c));

    [RelayCommand]
    public Task CancelAutoLearnAsync() =>
        ExecuteCriticalCommandAsync(
            "CancelAutoLearn",
            "Cancelar Auto-Learn",
            "Deseja enviar o comando de cancelamento do Auto-Learn (SysCmd 0x03)?",
            (w, c) => w.CancelAutoLearnAsync(c));

    [RelayCommand]
    public Task FactoryResetAsync() =>
        ExecuteCriticalCommandAsync(
            "FactoryReset",
            "Restaurar Padrão de Fábrica (Factory Reset)",
            "PERIGO: Todos os parâmetros da controladora serão restaurados para fábrica (SysCmd 0x08).\nConfirme que há um backup .HEB salvo antes de prosseguir.",
            (w, c) => w.FactoryResetAsync(c));

    private async Task ExecuteCriticalCommandAsync(
        string cmdName,
        string title,
        string warningBody,
        Func<FardriverWriter, CriticalCommandConfirmation, Task<WriteOperationResult>> invoke)
    {
        if (_writer is null) return;

        // Confirmação dupla obrigatória (Regra 6)
        var step1 = MessageBox.Show(warningBody, $"{title} — Confirmação 1/2", MessageBoxButton.YesNo, MessageBoxImage.Warning);
        if (step1 != MessageBoxResult.Yes) return;

        var step2 = MessageBox.Show(
            $"Confirmação final (2/2): executar '{cmdName}' agora e registrar no log de auditoria?",
            $"{title} — Confirmação 2/2",
            MessageBoxButton.YesNo,
            MessageBoxImage.Exclamation);
        if (step2 != MessageBoxResult.Yes) return;

        var confirmation = new CriticalCommandConfirmation(cmdName, true, "Dupla confirmação na UI");
        var result = await invoke(_writer, confirmation);
        WriteStatusText = result.Message;
        MessageBox.Show(
            result.Message,
            result.Succeeded ? title : "Comando Recusado",
            MessageBoxButton.OK,
            result.Succeeded ? MessageBoxImage.Information : MessageBoxImage.Warning);
    }
}
