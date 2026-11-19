using System.Collections.ObjectModel;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using FardriverPro.Core.Models;

namespace FardriverPro.Ui.ViewModels;

public sealed partial class ErrorLogViewModel : ObservableObject
{
    public ObservableCollection<ErrorEntry> Entries { get; } = [];

    [ObservableProperty] private string _summaryText = "Nenhuma falha registrada na sessão.";

    public void AddEntry(ErrorEntry entry)
    {
        Entries.Insert(0, entry);
        UpdateSummary();
    }

    public IReadOnlyList<ErrorEntry> GetAllEntries() => Entries.Reverse().ToArray();

    [RelayCommand]
    public void Clear()
    {
        Entries.Clear();
        UpdateSummary();
    }

    private void UpdateSummary()
    {
        SummaryText = Entries.Count == 0
            ? "Nenhuma falha registrada na sessão."
            : $"{Entries.Count} registro(s) de falha na sessão.";
    }
}
