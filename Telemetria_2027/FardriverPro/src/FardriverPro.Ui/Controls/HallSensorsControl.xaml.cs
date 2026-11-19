using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;

namespace FardriverPro.Ui.Controls;

public partial class HallSensorsControl : UserControl
{
    public static readonly DependencyProperty HallAProperty =
        DependencyProperty.Register(nameof(HallA), typeof(bool), typeof(HallSensorsControl),
            new PropertyMetadata(false, OnHallChanged));

    public static readonly DependencyProperty HallBProperty =
        DependencyProperty.Register(nameof(HallB), typeof(bool), typeof(HallSensorsControl),
            new PropertyMetadata(false, OnHallChanged));

    public static readonly DependencyProperty HallCProperty =
        DependencyProperty.Register(nameof(HallC), typeof(bool), typeof(HallSensorsControl),
            new PropertyMetadata(false, OnHallChanged));

    public HallSensorsControl()
    {
        InitializeComponent();
        UpdateLeds();
        Theme.ThemeChanged += _ => Dispatcher.InvokeAsync(UpdateLeds);
    }

    public bool HallA { get => (bool)GetValue(HallAProperty); set => SetValue(HallAProperty, value); }
    public bool HallB { get => (bool)GetValue(HallBProperty); set => SetValue(HallBProperty, value); }
    public bool HallC { get => (bool)GetValue(HallCProperty); set => SetValue(HallCProperty, value); }

    private static void OnHallChanged(DependencyObject d, DependencyPropertyChangedEventArgs e) =>
        ((HallSensorsControl)d).UpdateLeds();

    private void UpdateLeds()
    {
        var palette = Theme.CurrentPalette;
        // Fases U/V/W Fardriver alinhadas à paleta Leviatã: Amarelo/Solar, Verde/Esmeralda e Azul/Ciano Naval
        Color fg = Theme.IsDark ? Color.FromRgb(0x06, 0x10, 0x1E) : Colors.White;
        SetLed(LedA, TxtA, HallA, palette.Warning, fg, palette);
        SetLed(LedB, TxtB, HallB, palette.Success, fg, palette);
        SetLed(LedC, TxtC, HallC, palette.Accent, fg, palette);
    }

    private static void SetLed(Border led, TextBlock txt, bool active, Color activeBg, Color activeFg, ThemePalette palette)
    {
        if (active)
        {
            led.Background = new SolidColorBrush(activeBg);
            led.BorderBrush = new SolidColorBrush(activeBg);
            led.BorderThickness = new Thickness(1);
            txt.Foreground = new SolidColorBrush(activeFg);
        }
        else
        {
            led.Background = new SolidColorBrush(palette.SubtleBg);
            led.BorderBrush = new SolidColorBrush(palette.Border);
            led.BorderThickness = new Thickness(1);
            txt.Foreground = new SolidColorBrush(palette.TextMuted);
        }
    }
}
