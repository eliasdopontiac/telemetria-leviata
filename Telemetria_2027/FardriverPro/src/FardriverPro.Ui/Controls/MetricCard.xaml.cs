using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;

namespace FardriverPro.Ui.Controls;

public partial class MetricCard : UserControl
{
    public static readonly DependencyProperty TitleProperty =
        DependencyProperty.Register(nameof(Title), typeof(string), typeof(MetricCard),
            new PropertyMetadata(string.Empty, (d, e) => ((MetricCard)d).TitleText.Text = (string)e.NewValue));

    public static readonly DependencyProperty UnitProperty =
        DependencyProperty.Register(nameof(Unit), typeof(string), typeof(MetricCard),
            new PropertyMetadata(string.Empty, (d, e) => ((MetricCard)d).UnitText.Text = (string)e.NewValue));

    public static readonly DependencyProperty DisplayValueProperty =
        DependencyProperty.Register(nameof(DisplayValue), typeof(string), typeof(MetricCard),
            new PropertyMetadata("—", (d, e) => ((MetricCard)d).ValueText.Text = (string)e.NewValue));

    public static readonly DependencyProperty DeltaTextProperty =
        DependencyProperty.Register(nameof(DeltaDisplay), typeof(string), typeof(MetricCard),
            new PropertyMetadata(string.Empty, OnDeltaChanged));

    public static readonly DependencyProperty IsPositiveGoodProperty =
        DependencyProperty.Register(nameof(IsPositiveGood), typeof(bool), typeof(MetricCard),
            new PropertyMetadata(true, OnDeltaChanged));

    public static readonly DependencyProperty DeltaSignProperty =
        DependencyProperty.Register(nameof(DeltaSign), typeof(int), typeof(MetricCard),
            new PropertyMetadata(0, OnDeltaChanged));

    public static readonly DependencyProperty IsAlertProperty =
        DependencyProperty.Register(nameof(IsAlert), typeof(bool), typeof(MetricCard),
            new PropertyMetadata(false, OnVisualChanged));

    public static readonly DependencyProperty IsStaleProperty =
        DependencyProperty.Register(nameof(IsStale), typeof(bool), typeof(MetricCard),
            new PropertyMetadata(false, OnVisualChanged));

    public static readonly DependencyProperty FractionProperty =
        DependencyProperty.Register(nameof(Fraction), typeof(double), typeof(MetricCard),
            new PropertyMetadata(0.0, OnFractionChanged));

    public static readonly DependencyProperty IconProperty =
        DependencyProperty.Register(nameof(Icon), typeof(Geometry), typeof(MetricCard),
            new PropertyMetadata(null, (d, e) => ((MetricCard)d).IconPath.Data = (Geometry?)e.NewValue));

    public static readonly DependencyProperty ShowRingProperty =
        DependencyProperty.Register(nameof(ShowRing), typeof(bool), typeof(MetricCard),
            new PropertyMetadata(false, OnShowRingChanged));

    public MetricCard()
    {
        InitializeComponent();
        BarHost.SizeChanged += (_, _) => UpdateBarWidth();
        Theme.ThemeChanged += _ => Dispatcher.InvokeAsync(UpdateVisualState);
    }

    public string Title { get => (string)GetValue(TitleProperty); set => SetValue(TitleProperty, value); }
    public string Unit { get => (string)GetValue(UnitProperty); set => SetValue(UnitProperty, value); }
    public string DisplayValue { get => (string)GetValue(DisplayValueProperty); set => SetValue(DisplayValueProperty, value); }
    public string DeltaDisplay { get => (string)GetValue(DeltaTextProperty); set => SetValue(DeltaTextProperty, value); }
    public bool IsPositiveGood { get => (bool)GetValue(IsPositiveGoodProperty); set => SetValue(IsPositiveGoodProperty, value); }
    public int DeltaSign { get => (int)GetValue(DeltaSignProperty); set => SetValue(DeltaSignProperty, value); }
    public bool IsAlert { get => (bool)GetValue(IsAlertProperty); set => SetValue(IsAlertProperty, value); }
    public bool IsStale { get => (bool)GetValue(IsStaleProperty); set => SetValue(IsStaleProperty, value); }
    public double Fraction { get => (double)GetValue(FractionProperty); set => SetValue(FractionProperty, value); }
    public Geometry? Icon { get => (Geometry?)GetValue(IconProperty); set => SetValue(IconProperty, value); }
    public bool ShowRing { get => (bool)GetValue(ShowRingProperty); set => SetValue(ShowRingProperty, value); }

    private static void OnDeltaChanged(DependencyObject d, DependencyPropertyChangedEventArgs e) =>
        ((MetricCard)d).UpdateDeltaVisual();

    private static void OnVisualChanged(DependencyObject d, DependencyPropertyChangedEventArgs e) =>
        ((MetricCard)d).UpdateVisualState();

    private static void OnFractionChanged(DependencyObject d, DependencyPropertyChangedEventArgs e)
    {
        var card = (MetricCard)d;
        card.UpdateBarWidth();
        card.RingIndicator.Fraction = Math.Clamp(card.Fraction, 0.0, 1.0);
    }

    private static void OnShowRingChanged(DependencyObject d, DependencyPropertyChangedEventArgs e)
    {
        var card = (MetricCard)d;
        bool ring = card.ShowRing;
        card.RingIndicator.Visibility = ring ? Visibility.Visible : Visibility.Collapsed;
        card.TileContainer.CornerRadius = ring ? new CornerRadius(15) : new CornerRadius(6);
        card.TileContainer.Margin = ring ? new Thickness(4) : new Thickness(0);
    }

    private void UpdateBarWidth()
    {
        double f = Math.Clamp(Fraction, 0.0, 1.0);
        double hostW = BarHost.ActualWidth;
        if (hostW <= 0) return;

        FillBar.Width = f * hostW;
        BarGlow.Opacity = (!IsStale && f > 0.04) ? 0.45 : 0.0;
    }

    private void UpdateDeltaVisual()
    {
        if (string.IsNullOrWhiteSpace(DeltaDisplay) || DeltaSign == 0)
        {
            DeltaBadge.Visibility = Visibility.Collapsed;
            return;
        }

        DeltaBadge.Visibility = Visibility.Visible;
        DeltaText.Text = DeltaDisplay;

        var palette = Theme.CurrentPalette;
        bool good = (DeltaSign > 0 && IsPositiveGood) || (DeltaSign < 0 && !IsPositiveGood);
        Color c = good ? palette.Success : palette.Danger;
        DeltaText.Foreground = new SolidColorBrush(c);
        DeltaBadge.Background = new SolidColorBrush(Color.FromArgb(0x20, c.R, c.G, c.B));
    }

    private void UpdateVisualState()
    {
        var palette = Theme.CurrentPalette;
        ValueText.Opacity = IsStale ? 0.50 : 1.0;

        if (IsAlert)
        {
            CardBorder.BorderBrush = new SolidColorBrush(palette.Danger);
            FillBar.SetResourceReference(Border.BackgroundProperty, "Ember.Alert");
            RingIndicator.SetResourceReference(RingArc.StrokeProperty, "Ember.Alert");
        }
        else if (IsStale)
        {
            CardBorder.SetResourceReference(Border.BorderBrushProperty, "Card.Stroke");
            FillBar.SetResourceReference(Border.BackgroundProperty, "Level.Stale");
            RingIndicator.SetResourceReference(RingArc.StrokeProperty, "Level.Stale");
        }
        else
        {
            CardBorder.SetResourceReference(Border.BorderBrushProperty, "Card.Stroke");
            FillBar.SetResourceReference(Border.BackgroundProperty, "Ember");
            RingIndicator.SetResourceReference(RingArc.StrokeProperty, "Ember");
        }

        UpdateBarWidth();
        UpdateDeltaVisual();
    }
}
