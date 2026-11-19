using System.Windows;
using System.Windows.Controls;

namespace FardriverPro.Ui.Views;

public partial class MainWindow : Window
{
    private int _currentSection;

    public MainWindow()
    {
        InitializeComponent();
        Loaded += (_, _) => Motion.FadeIn(this, 160);
        StateChanged += OnWindowStateChanged;
    }

    public void SelectSection(int index)
    {
        if (index is < 0 or > 3 || index == _currentSection)
            return;

        int dir = index >= _currentSection ? 1 : -1;
        _currentSection = index;

        NavDashboard.IsChecked = index == 0;
        NavParams.IsChecked = index == 1;
        NavCollect.IsChecked = index == 2;
        NavErrors.IsChecked = index == 3;

        UIElement[] views = [ViewDashboard, ViewParams, ViewCollect, ViewErrors];
        for (int i = 0; i < views.Length; i++)
            views[i].Visibility = i == index ? Visibility.Visible : Visibility.Collapsed;

        Motion.EnterView(views[index], dir);
    }

    private void OnWindowStateChanged(object? sender, EventArgs e)
    {
        if (WindowState == WindowState.Maximized)
        {
            RootFrame.Padding = new Thickness(7);
            BtnMaxRestore.Content = "\uE923";
        }
        else
        {
            RootFrame.Padding = new Thickness(0);
            BtnMaxRestore.Content = "\uE922";
        }
    }

    private void NavSegment_Click(object sender, RoutedEventArgs e)
    {
        if (sender is RadioButton rb && int.TryParse(rb.Tag?.ToString(), out int idx))
            SelectSection(idx);
    }

    private void Minimize_Click(object sender, RoutedEventArgs e) =>
        WindowState = WindowState.Minimized;

    private void MaximizeRestore_Click(object sender, RoutedEventArgs e) =>
        WindowState = WindowState == WindowState.Maximized ? WindowState.Normal : WindowState.Maximized;

    private void Close_Click(object sender, RoutedEventArgs e) =>
        Close();
}
