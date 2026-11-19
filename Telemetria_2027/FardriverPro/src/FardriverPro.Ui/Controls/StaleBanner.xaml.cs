using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;

namespace FardriverPro.Ui.Controls;

public partial class StaleBanner : UserControl
{
    public static readonly DependencyProperty IsBannerVisibleProperty =
        DependencyProperty.Register(nameof(IsBannerVisible), typeof(bool), typeof(StaleBanner),
            new PropertyMetadata(false, OnChanged));

    public static readonly DependencyProperty BannerMessageProperty =
        DependencyProperty.Register(nameof(BannerMessage), typeof(string), typeof(StaleBanner),
            new PropertyMetadata(string.Empty, OnChanged));

    public StaleBanner()
    {
        InitializeComponent();
        UpdateTheme();
        Theme.ThemeChanged += _ => Dispatcher.InvokeAsync(UpdateTheme);
    }

    public bool IsBannerVisible
    {
        get => (bool)GetValue(IsBannerVisibleProperty);
        set => SetValue(IsBannerVisibleProperty, value);
    }

    public string BannerMessage
    {
        get => (string)GetValue(BannerMessageProperty);
        set => SetValue(BannerMessageProperty, value);
    }

    private static void OnChanged(DependencyObject d, DependencyPropertyChangedEventArgs e)
    {
        var banner = (StaleBanner)d;
        banner.BannerBorder.Visibility = banner.IsBannerVisible ? Visibility.Visible : Visibility.Collapsed;
        banner.MessageText.Text = banner.BannerMessage;
    }

    private void UpdateTheme()
    {
        var w = Theme.CurrentPalette.Warning;
        BannerBorder.Background = new SolidColorBrush(Color.FromArgb(0x1E, w.R, w.G, w.B));
    }
}
