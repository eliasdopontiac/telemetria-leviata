using System.Collections.ObjectModel;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Text;
using System.Windows;
using System.Windows.Threading;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using FardriverPro.Core.Heb;
using FardriverPro.Core.Models;
using FardriverPro.Core.Reports;
using FardriverPro.Core.Simulator;
using FardriverPro.Core.Storage;
using FardriverPro.Protocol;
using Microsoft.Win32;

namespace FardriverPro.Ui.ViewModels;

public sealed partial class MainViewModel : ObservableObject, IDisposable
{
    private readonly Dispatcher _dispatcher;
    private readonly ISerialPortDiscovery _portDiscovery;
    private readonly SerialTransport _transport;
    private readonly DispatcherTimer _demoTimer;
    private readonly DispatcherTimer _staleRefreshTimer;
    private readonly SyntheticTelemetrySource _demoSource = new();

    private AppSettings _settings;
    private SessionCsvRecorder? _csvRecorder;

    public DashboardViewModel Dashboard { get; } = new();
    public ParamsViewModel Parameters { get; } = new();
    public DataCollectionViewModel DataCollection { get; } = new();
    public ErrorLogViewModel ErrorLog { get; } = new();

    public ObservableCollection<string> AvailablePorts { get; } = [];
    public IReadOnlyList<AppThemePreference> ThemeChoices { get; } =
        [AppThemePreference.Dark, AppThemePreference.Light, AppThemePreference.System];

    [ObservableProperty] private string? _selectedPort;
    [ObservableProperty] private AppThemePreference _selectedTheme;
    [ObservableProperty] private ConnectionState _connectionState = ConnectionState.Disconnected;
    [ObservableProperty] private string _statusBadgeText = "desligado";
    [ObservableProperty] private string _connectButtonText = "Conectar";
    [ObservableProperty] private string _sessionCsvPathText = "Gravação contínua aguardando sessão";
    [ObservableProperty] private string _footerReadingText = "Sem leituras na sessão";
    private bool _isDemoActive;
    [ObservableProperty] private bool _isConnectedOrDemo;
    [ObservableProperty] private bool _isLiveDotVisible;
    [ObservableProperty] private string _modeBannerText = "Somente leitura · Fase 2.5";

    public bool IsDemoActive
    {
        get => _isDemoActive;
        set
        {
            if (SetProperty(ref _isDemoActive, value))
            {
                if (value && !_demoTimer.IsEnabled)
                {
                    if (_transport.State != ConnectionState.Disconnected)
                        _ = _transport.DisconnectAsync();
                    StartDemo();
                }
                else if (!value && _demoTimer.IsEnabled)
                {
                    StopDemo();
                }
            }
        }
    }

    public bool IsDarkThemeSelected
    {
        get => SelectedTheme == AppThemePreference.Dark;
        set { if (value) SelectedTheme = AppThemePreference.Dark; }
    }

    public bool IsLightThemeSelected
    {
        get => SelectedTheme == AppThemePreference.Light;
        set { if (value) SelectedTheme = AppThemePreference.Light; }
    }

    public bool IsSystemThemeSelected
    {
        get => SelectedTheme == AppThemePreference.System;
        set { if (value) SelectedTheme = AppThemePreference.System; }
    }

    public MainViewModel(bool startInDemoMode, AppSettings settings)
    {
        _dispatcher = Application.Current?.Dispatcher ?? Dispatcher.CurrentDispatcher;
        _settings = settings;
        _selectedTheme = settings.Theme;

        _portDiscovery = new SystemSerialPortDiscovery();
        _transport = new SerialTransport();
        _transport.ConnectionStateChanged += OnTransportStateChanged;
        _transport.TelemetryUpdated += OnTransportTelemetryUpdated;
        _transport.ParametersUpdated += OnTransportParametersUpdated;
        _transport.ErrorRecorded += OnTransportErrorRecorded;

        _demoTimer = new DispatcherTimer(DispatcherPriority.Background, _dispatcher)
        {
            Interval = TimeSpan.FromMilliseconds(100)
        };
        _demoTimer.Tick += (_, _) => ProcessDemoTick();

        _staleRefreshTimer = new DispatcherTimer(DispatcherPriority.Background, _dispatcher)
        {
            Interval = TimeSpan.FromMilliseconds(500)
        };
        _staleRefreshTimer.Tick += (_, _) =>
        {
            if (ConnectionState == ConnectionState.Stale)
                Dashboard.UpdateConnectionState(ConnectionState.Stale, _transport.LastValidPacketUtc);
        };
        _staleRefreshTimer.Start();

        RefreshPorts();

        if (startInDemoMode)
            StartDemo();
    }

    partial void OnSelectedThemeChanged(AppThemePreference value)
    {
        Theme.Apply(value);
        _settings = _settings with { Theme = value };
        AppSettingsStore.Save(_settings);
        OnPropertyChanged(nameof(IsDarkThemeSelected));
        OnPropertyChanged(nameof(IsLightThemeSelected));
        OnPropertyChanged(nameof(IsSystemThemeSelected));
    }

    [RelayCommand]
    public void RefreshPorts()
    {
        var ports = _portDiscovery.GetAvailablePorts();
        AvailablePorts.Clear();
        if (ports.Count == 0)
        {
            AvailablePorts.Add("Nenhuma porta detectada");
            SelectedPort = AvailablePorts[0];
        }
        else
        {
            foreach (var p in ports)
                AvailablePorts.Add(p);

            SelectedPort = !string.IsNullOrWhiteSpace(_settings.LastComPort) && ports.Contains(_settings.LastComPort)
                ? _settings.LastComPort
                : ports[0];
        }
    }

    [RelayCommand]
    public async Task ToggleConnectionAsync()
    {
        if (IsDemoActive)
            IsDemoActive = false;

        if (_transport.State is ConnectionState.ConnectedLive or ConnectionState.Stale or ConnectionState.Connecting)
        {
            await _transport.DisconnectAsync();
            CloseRecorder();
            IsConnectedOrDemo = false;
            IsLiveDotVisible = false;
            return;
        }

        if (string.IsNullOrWhiteSpace(SelectedPort) || SelectedPort.Contains("Nenhuma", StringComparison.OrdinalIgnoreCase))
        {
            MessageBox.Show("Conecte o adaptador USB-TTL ou ative o Modo Demo.", "Fardriver Pro", MessageBoxButton.OK, MessageBoxImage.Warning);
            return;
        }

        Dashboard.ResetSession();
        ErrorLog.Clear();
        StartNewRecorder($"live_{SelectedPort}");

        try
        {
            _settings = _settings with { LastComPort = SelectedPort };
            AppSettingsStore.Save(_settings);
            await _transport.ConnectAsync(SelectedPort);
            IsConnectedOrDemo = true;
        }
        catch (Exception ex)
        {
            CloseRecorder();
            IsConnectedOrDemo = false;
            IsLiveDotVisible = false;
            MessageBox.Show($"Não foi possível abrir a porta {SelectedPort}.\n\n{ex.Message}", "Falha na Conexão", MessageBoxButton.OK, MessageBoxImage.Error);
        }
    }

    [RelayCommand]
    public void LoadHeb()
    {
        var dlg = new OpenFileDialog
        {
            Title = "Selecionar Backup Fardriver (.HEB)",
            Filter = "Arquivos Fardriver (*.heb)|*.heb|Todos (*.*)|*.*"
        };
        if (dlg.ShowDialog() != true) return;

        try
        {
            var parsed = HebParser.ParseFile(dlg.FileName);
            Parameters.LoadFromParameters(parsed, $"Backup .HEB carregado: {Path.GetFileName(dlg.FileName)}");
            MessageBox.Show("Arquivo .HEB lido com sucesso (offsets corrigidos).", "Fardriver Pro", MessageBoxButton.OK, MessageBoxImage.Information);
        }
        catch (Exception ex)
        {
            MessageBox.Show($"Falha ao ler o arquivo .HEB:\n{ex.Message}", "Erro", MessageBoxButton.OK, MessageBoxImage.Error);
        }
    }

    [RelayCommand]
    public void SaveProfile()
    {
        var dlg = new SaveFileDialog
        {
            Title = "Salvar Perfil JSON",
            FileName = $"Perfil_Leviata_{DateTime.Now:yyyyMMdd}.json",
            Filter = "JSON (*.json)|*.json"
        };
        if (dlg.ShowDialog() != true) return;

        try
        {
            ProfileStore.Save(dlg.FileName, Parameters.BuildSnapshotForExport());
            MessageBox.Show($"Perfil salvo em:\n{dlg.FileName}", "Perfil Salvo", MessageBoxButton.OK, MessageBoxImage.Information);
        }
        catch (Exception ex)
        {
            MessageBox.Show($"Erro ao salvar perfil:\n{ex.Message}", "Erro", MessageBoxButton.OK, MessageBoxImage.Error);
        }
    }

    [RelayCommand]
    public void LoadProfile()
    {
        var dlg = new OpenFileDialog
        {
            Title = "Carregar Perfil JSON",
            Filter = "JSON (*.json)|*.json"
        };
        if (dlg.ShowDialog() != true) return;

        try
        {
            var profile = ProfileStore.Load(dlg.FileName);
            var updated = profile.ApplyTo(Parameters.CurrentParameters);
            Parameters.LoadFromParameters(updated, $"Perfil JSON carregado: {Path.GetFileName(dlg.FileName)}");
            MessageBox.Show("Perfil carregado na aba Parâmetros.", "Perfil Carregado", MessageBoxButton.OK, MessageBoxImage.Information);
        }
        catch (Exception ex)
        {
            MessageBox.Show($"Falha ao carregar perfil:\n{ex.Message}", "Erro", MessageBoxButton.OK, MessageBoxImage.Error);
        }
    }

    [RelayCommand]
    public void ExportCsv()
    {
        var samples = Dashboard.GetSamplesSnapshot();
        if (samples.Count == 0)
        {
            MessageBox.Show("Não há amostras na sessão atual para exportar.", "Sem Dados", MessageBoxButton.OK, MessageBoxImage.Warning);
            return;
        }

        var dlg = new SaveFileDialog
        {
            Title = "Exportar Sessão CSV",
            FileName = $"Dados_Leviata_{DateTime.Now:yyyyMMdd_HHmm}.csv",
            Filter = "CSV (*.csv)|*.csv"
        };
        if (dlg.ShowDialog() != true) return;

        var sb = new StringBuilder();
        sb.AppendLine("Amostra,TimestampUtc,RPM,Tensao_V,Corrente_A,Potencia_W,Torque_Nm,Temp_Motor_C,Temp_Ctrl_C,Acelerador_V,SOC_Pct,Erro");
        for (int i = 0; i < samples.Count; i++)
        {
            var s = samples[i];
            sb.AppendLine(string.Create(
                CultureInfo.InvariantCulture,
                $"{i},{s.TimestampUtc:O},{s.Rpm},{s.VoltageV:F2},{s.CurrentA:F2},{s.PowerW:F1},{s.TorqueNm:F1},{s.MotorTempC},{s.MosfetTempC},{s.ThrottleV:F2},{s.BatterySocPct},{s.ErrorCode}"));
        }
        File.WriteAllText(dlg.FileName, sb.ToString(), new UTF8Encoding(true));
        MessageBox.Show($"CSV exportado em:\n{dlg.FileName}", "CSV Exportado", MessageBoxButton.OK, MessageBoxImage.Information);
    }

    [RelayCommand]
    public void GenerateHtmlReport()
    {
        var samples = Dashboard.GetSamplesSnapshot();
        if (samples.Count == 0)
        {
            MessageBox.Show("Inicie a conexão ou o Modo Demo para gerar o relatório.", "Sem Dados", MessageBoxButton.OK, MessageBoxImage.Warning);
            return;
        }

        var dlg = new SaveFileDialog
        {
            Title = "Salvar Relatório Offline (HTML)",
            FileName = $"Relatorio_Leviata_{DateTime.Now:yyyyMMdd_HHmm}.html",
            Filter = "HTML (*.html)|*.html"
        };
        if (dlg.ShowDialog() != true) return;

        try
        {
            string label = IsDemoActive ? "Simulação (--demo)" : $"Porta {SelectedPort}";
            HtmlReportGenerator.WriteHtmlFile(new ReportSessionData
            {
                LatestTelemetry = Dashboard.LatestSnapshot,
                Samples = samples,
                Errors = ErrorLog.GetAllEntries(),
                SessionLabel = label
            }, dlg.FileName);

            Process.Start(new ProcessStartInfo(dlg.FileName) { UseShellExecute = true });
        }
        catch (Exception ex)
        {
            MessageBox.Show($"Falha ao gerar relatório:\n{ex.Message}", "Erro", MessageBoxButton.OK, MessageBoxImage.Error);
        }
    }

    private void StartDemo()
    {
        Dashboard.ResetSession();
        ErrorLog.Clear();
        _isDemoActive = true;
        OnPropertyChanged(nameof(IsDemoActive));
        IsConnectedOrDemo = true;
        IsLiveDotVisible = true;
        ConnectionState = ConnectionState.ConnectedLive;
        StatusBadgeText = "demo";
        ConnectButtonText = "Conectar";
        ModeBannerText = "Simulação --demo · Somente leitura";

        Parameters.LoadFromParameters(SyntheticTelemetrySource.CreateDemoParameters(), "Parâmetros simulados (--demo)");
        StartNewRecorder("demo");
        _demoTimer.Start();
    }

    private void StopDemo()
    {
        _demoTimer.Stop();
        _isDemoActive = false;
        OnPropertyChanged(nameof(IsDemoActive));
        IsConnectedOrDemo = false;
        IsLiveDotVisible = false;
        CloseRecorder();
        ConnectionState = ConnectionState.Disconnected;
        StatusBadgeText = "desligado";
        FooterReadingText = "Sem leituras na sessão";
        ModeBannerText = "Somente leitura · Fase 2.5";
        Dashboard.UpdateConnectionState(ConnectionState.Disconnected, null);
    }

    private void ProcessDemoTick()
    {
        var snap = _demoSource.NextSnapshot();
        Dashboard.UpdateTelemetry(snap, ConnectionState.ConnectedLive);
        _csvRecorder?.RecordSample(snap, ConnectionState.ConnectedLive);
        FooterReadingText = $"Última leitura às {DateTime.Now:HH:mm:ss} · {_csvRecorder?.SampleCount ?? 0} amostras";
    }

    private void OnTransportStateChanged(ConnectionState state, string? message)
    {
        _dispatcher.InvokeAsync(() =>
        {
            ConnectionState = state;
            IsLiveDotVisible = state == ConnectionState.ConnectedLive;
            StatusBadgeText = state switch
            {
                ConnectionState.ConnectedLive => "ao vivo",
                ConnectionState.Connecting => "conectando…",
                ConnectionState.Stale => "sem dado",
                ConnectionState.Faulted => "falha serial",
                _ => "desligado"
            };
            ConnectButtonText = state is ConnectionState.ConnectedLive or ConnectionState.Stale or ConnectionState.Connecting
                ? "Desconectar"
                : "Conectar";
            IsConnectedOrDemo = state is ConnectionState.ConnectedLive or ConnectionState.Stale;
            Dashboard.UpdateConnectionState(state, _transport.LastValidPacketUtc);
        });
    }

    private void OnTransportTelemetryUpdated(TelemetrySnapshot snapshot)
    {
        _csvRecorder?.RecordSample(snapshot, _transport.State);
        _dispatcher.InvokeAsync(() =>
        {
            Dashboard.UpdateTelemetry(snapshot, _transport.State);
            FooterReadingText = $"Última leitura às {DateTime.Now:HH:mm:ss} · {_csvRecorder?.SampleCount ?? 0} amostras";
        });
    }

    private void OnTransportParametersUpdated(ControllerParameters parameters)
    {
        _dispatcher.InvokeAsync(() => Parameters.LoadFromParameters(parameters, $"Flash lida via {SelectedPort}"));
    }

    private void OnTransportErrorRecorded(ErrorEntry entry)
    {
        _dispatcher.InvokeAsync(() => ErrorLog.AddEntry(entry));
    }

    private void StartNewRecorder(string tag)
    {
        CloseRecorder();
        string safeTag = string.Concat(tag.Where(c => char.IsLetterOrDigit(c) || c == '_'));
        _csvRecorder = new SessionCsvRecorder(
            SessionCsvRecorder.GetDefaultSessionsDirectory(),
            $"Sessao_{safeTag}_{DateTime.Now:yyyyMMdd_HHmmss}.csv");
        SessionCsvPathText = $"CSV: {Path.GetFileName(_csvRecorder.FilePath)}";
    }

    private void CloseRecorder()
    {
        _csvRecorder?.Dispose();
        _csvRecorder = null;
    }

    public void Dispose()
    {
        _demoTimer.Stop();
        _staleRefreshTimer.Stop();
        CloseRecorder();
        _transport.DisposeAsync().AsTask().GetAwaiter().GetResult();
    }
}
