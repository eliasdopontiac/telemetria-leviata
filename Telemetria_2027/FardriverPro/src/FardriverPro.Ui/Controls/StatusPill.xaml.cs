using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;

namespace FardriverPro.Ui.Controls;

public enum PillTone
{
    Healthy,
    Accent,
    Alert
}

public partial class StatusPill : UserControl
{
    public static readonly DependencyProperty LabelProperty =
        DependencyProperty.Register(nameof(Label), typeof(string), typeof(StatusPill),
            new PropertyMetadata(string.Empty, (d, e) => ((StatusPill)d).LabelText.Text = (string)e.NewValue));

    public static readonly DependencyProperty IsActiveProperty =
        DependencyProperty.Register(nameof(IsActive), typeof(bool), typeof(StatusPill),
            new PropertyMetadata(false, (d, _) => ((StatusPill)d).UpdateVisual()));

    public static readonly DependencyProperty ToneProperty =
        DependencyProperty.Register(nameof(Tone), typeof(PillTone), typeof(StatusPill),
            new PropertyMetadata(PillTone.Healthy, (d, _) => ((StatusPill)d).UpdateVisual()));

    public StatusPill()
    {
        InitializeComponent();
        UpdateVisual();
        Theme.ThemeChanged += _ => Dispatcher.InvokeAsync(UpdateVisual);
    }

    public string Label { get => (string)GetValue(LabelProperty); set => SetValue(LabelProperty, value); }
    public bool IsActive { get => (bool)GetValue(IsActiveProperty); set => SetValue(IsActiveProperty, value); }
    public PillTone Tone { get => (PillTone)GetValue(ToneProperty); set => SetValue(ToneProperty, value); }

    private void UpdateVisual()
    {
        var palette = Theme.CurrentPalette;
        if (IsActive)
        {
            Color activeColor = Tone switch
            {
                PillTone.Alert => palette.Danger,
                PillTone.Accent => palette.Warning,
                _ => palette.Success
            };

            PillBorder.Background = new SolidColorBrush(Color.FromArgb(0x20, activeColor.R, activeColor.G, activeColor.B));
            PillBorder.BorderBrush = new SolidColorBrush(Color.FromArgb(0x88, activeColor.R, activeColor.G, activeColor.B));
            var activeBrush = new SolidColorBrush(activeColor);
            LabelText.Foreground = activeBrush;
            StatusDot.Fill = activeBrush;
        }
        else
        {
            PillBorder.Background = new SolidColorBrush(palette.SubtleBg);
            PillBorder.BorderBrush = new SolidColorBrush(palette.Border);
            var muted = new SolidColorBrush(palette.TextMuted);
            LabelText.Foreground = muted;
            StatusDot.Fill = muted;
        }
    }
}
