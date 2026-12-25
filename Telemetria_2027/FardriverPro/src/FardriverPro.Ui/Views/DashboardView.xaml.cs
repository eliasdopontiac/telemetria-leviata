using System.Globalization;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using FardriverPro.Ui.ViewModels;
using ScottPlot.Plottables;
using ScottPlot.WPF;

namespace FardriverPro.Ui.Views;

public partial class DashboardView : UserControl
{
    private DashboardViewModel? _boundVm;
    private Scatter? _voltScatter;
    private Scatter? _currScatter;
    private Scatter? _rpmScatter;

    public DashboardView()
    {
        InitializeComponent();
        DataContextChanged += OnDataContextChanged;
        Loaded += (_, _) => ApplyPlotTheme(Theme.CurrentPalette);
        Theme.ThemeChanged += palette => Dispatcher.InvokeAsync(() => ApplyPlotTheme(palette));

        AttachHover(PlotVoltage, "Tensão", "V", "F1");
        AttachHover(PlotCurrent, "Corrente", "A", "F1");
        AttachHover(PlotRpm, "Rotação", "RPM", "F0");
    }

    private void AttachHover(WpfPlot plot, string label, string unit, string format)
    {
        plot.MouseMove += (_, e) =>
        {
            if (_boundVm is null) return;
            Point pos = e.GetPosition(plot);
            var px = new ScottPlot.Pixel((float)pos.X, (float)pos.Y);
            var coords = plot.Plot.GetCoordinates(px);
            _boundVm.HoverReadoutText = string.Create(
                CultureInfo.InvariantCulture,
                $"Cursor · t={coords.X:F1} s · {label}: {coords.Y.ToString(format, CultureInfo.InvariantCulture)} {unit}");
        };
        plot.MouseLeave += (_, _) =>
        {
            if (_boundVm is not null)
                _boundVm.HoverReadoutText = "Passe o cursor sobre um gráfico para inspecionar";
        };
    }

    private void OnDataContextChanged(object sender, DependencyPropertyChangedEventArgs e)
    {
        if (_boundVm is not null)
            _boundVm.PlotDataUpdated -= OnPlotDataUpdated;

        _boundVm = e.NewValue as DashboardViewModel;
        if (_boundVm is not null)
            _boundVm.PlotDataUpdated += OnPlotDataUpdated;
    }

    private void OnPlotDataUpdated(double[] xs, double[] volts, double[] currs, double[] rpms, double windowSeconds)
    {
        var palette = Theme.CurrentPalette;
        _voltScatter = UpdateSeries(PlotVoltage, _voltScatter, xs, volts, ToScottColor(palette.PlotVoltage), windowSeconds);
        _currScatter = UpdateSeries(PlotCurrent, _currScatter, xs, currs, ToScottColor(palette.PlotCurrent), windowSeconds);
        _rpmScatter = UpdateSeries(PlotRpm, _rpmScatter, xs, rpms, ToScottColor(palette.PlotRpm), windowSeconds);
    }

    private void ApplyPlotTheme(ThemePalette palette)
    {
        ConfigurePlotChrome(PlotVoltage, "Tensão Bateria (V)", 35, 65, palette);
        ConfigurePlotChrome(PlotCurrent, "Corrente Linha (A)", -40, 160, palette);
        ConfigurePlotChrome(PlotRpm, "Rotação Motor (RPM)", 0, 6000, palette);

        if (_voltScatter is not null) StyleScatter(_voltScatter, ToScottColor(palette.PlotVoltage));
        if (_currScatter is not null) StyleScatter(_currScatter, ToScottColor(palette.PlotCurrent));
        if (_rpmScatter is not null) StyleScatter(_rpmScatter, ToScottColor(palette.PlotRpm));

        PlotVoltage.Refresh();
        PlotCurrent.Refresh();
        PlotRpm.Refresh();
    }

    private static Scatter? UpdateSeries(
        WpfPlot control,
        Scatter? previous,
        double[] xs,
        double[] ys,
        ScottPlot.Color lineColor,
        double windowSeconds)
    {
        if (previous is not null)
            control.Plot.Remove(previous);

        Scatter? next = null;
        if (xs.Length > 0)
        {
            next = control.Plot.Add.Scatter(xs, ys);
            StyleScatter(next, lineColor);

            double xMin = xs[0];
            double xMax = Math.Max(xMin + windowSeconds, xs[^1]);
            control.Plot.Axes.SetLimitsX(xMin, xMax);
        }
        else
        {
            control.Plot.Axes.SetLimitsX(0, windowSeconds);
        }

        control.Refresh();
        return next;
    }

    private static void StyleScatter(Scatter sp, ScottPlot.Color lineColor)
    {
        sp.Color = lineColor;
        sp.LineWidth = 2.2f;
        sp.MarkerSize = 0;
        sp.FillY = true;
        sp.FillYColor = lineColor.WithAlpha(0.14f);
    }

    private static void ConfigurePlotChrome(WpfPlot control, string title, double yMin, double yMax, ThemePalette palette)
    {
        var bg = ToScottColor(palette.Card);
        var text = ToScottColor(palette.TextPrimary);
        var muted = ToScottColor(palette.TextMuted);
        var grid = ToScottColor(palette.PlotGrid);

        control.Plot.FigureBackground.Color = bg;
        control.Plot.DataBackground.Color = bg;
        control.Plot.Axes.Color(muted);
        control.Plot.Grid.MajorLineColor = grid;
        control.Plot.Title(title);
        control.Plot.Axes.Title.Label.ForeColor = text;
        control.Plot.Axes.Title.Label.FontSize = 12.5f;
        control.Plot.Axes.Bottom.TickLabelStyle.IsVisible = false;
        control.Plot.Axes.SetLimitsY(yMin, yMax);
    }

    private static ScottPlot.Color ToScottColor(System.Windows.Media.Color c) =>
        new(c.R, c.G, c.B, c.A);
}
