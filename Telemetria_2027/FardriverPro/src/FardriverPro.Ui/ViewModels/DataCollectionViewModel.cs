using CommunityToolkit.Mvvm.ComponentModel;

namespace FardriverPro.Ui.ViewModels;

public sealed partial class DataCollectionViewModel : ObservableObject
{
    [ObservableProperty]
    private string _statusNotice =
        "Fase 5 (v2): a captura em alta taxa de 2048 amostras na flash da controladora será habilitada após a engenharia reversa do stream de resposta do comando SysCmd 0x06.";
}
