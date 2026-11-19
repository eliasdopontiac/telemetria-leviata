using System.Windows;
using FardriverPro.Core.Storage;
using FardriverPro.Ui.ViewModels;
using FardriverPro.Ui.Views;

namespace FardriverPro.Ui;

public partial class App : Application
{
    private Mutex? _singleInstanceMutex;
    private MainViewModel? _mainViewModel;

    protected override void OnStartup(StartupEventArgs e)
    {
        base.OnStartup(e);

        bool demoMode = e.Args.Any(a => string.Equals(a, "--demo", StringComparison.OrdinalIgnoreCase));
        if (!demoMode)
        {
            _singleInstanceMutex = new Mutex(true, @"Local\Leviata_FardriverPro_SingleInstance", out bool createdNew);
            if (!createdNew)
            {
                MessageBox.Show(
                    "O Fardriver Pro já está em execução nesta sessão.",
                    "Fardriver Pro",
                    MessageBoxButton.OK,
                    MessageBoxImage.Information);
                Shutdown(0);
                return;
            }
        }

        DispatcherUnhandledException += (_, args) =>
        {
            MessageBox.Show(
                $"Erro inesperado na interface:\n{args.Exception.Message}",
                "Fardriver Pro — Erro",
                MessageBoxButton.OK,
                MessageBoxImage.Error);
            args.Handled = true;
        };

        var settings = AppSettingsStore.Load();
        Theme.Apply(settings.Theme);

        _mainViewModel = new MainViewModel(demoMode, settings);
        var window = new MainWindow { DataContext = _mainViewModel };
        MainWindow = window;
        window.Show();
    }

    protected override void OnExit(ExitEventArgs e)
    {
        _mainViewModel?.Dispose();
        _singleInstanceMutex?.ReleaseMutex();
        _singleInstanceMutex?.Dispose();
        base.OnExit(e);
    }
}
