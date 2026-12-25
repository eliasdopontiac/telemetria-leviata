using System.Windows;
using System.Windows.Controls;
using FardriverPro.Ui.ViewModels;
using ScottPlot.Plottables;

namespace FardriverPro.Ui.Views;

public partial class ParamsView : UserControl
{
    private ParamsViewModel? _boundVm;
    private Scatter? _ratioScatter;
    private Scatter? _regenScatter;
    private static readonly double[] PointIndices = Enumerable.Range(0, 20).Select(i => (double)i).ToArray();

    public ParamsView()
    {
        InitializeComponent();
        DataContextChanged += OnDataContextChanged;
        Loaded += (_, _) =>
        {
            ApplyPlotTheme(Theme.CurrentPalette);
            if (_boundVm is not null)
            {
                var (r, n) = _boundVm.GetRatioCurveArrays();
                UpdateCurve(r, n);
            }
        };
        Theme.ThemeChanged += palette => Dispatcher.InvokeAsync(() => ApplyPlotTheme(palette));
    }

    private void OnDataContextChanged(object sender, DependencyPropertyChangedEventArgs e)
    {
        if (_boundVm is not null)
            _boundVm.RatioCurveChanged -= UpdateCurve;

        _boundVm = e.NewValue as ParamsViewModel;
        if (_boundVm is not null)
        {
            _boundVm.RatioCurveChanged += UpdateCurve;
            var (r, n) = _boundVm.GetRatioCurveArrays();
            UpdateCurve(r, n);
        }
    }

    private void UpdateCurve(double[] ratios, double[] regens)
    {
        var palette = Theme.CurrentPalette;
        if (_ratioScatter is not null) PlotRatioCurve.Plot.Remove(_ratioScatter);
        if (_regenScatter is not null) PlotRatioCurve.Plot.Remove(_regenScatter);

        if (ratios.Length == PointIndices.Length)
        {
            _ratioScatter = PlotRatioCurve.Plot.Add.Scatter(PointIndices, ratios);
            StyleScatter(_ratioScatter, ToScottColor(palette.PlotRpm), "Ratio (%)");
        }

        if (regens.Length == PointIndices.Length)
        {
            _regenScatter = PlotRatioCurve.Plot.Add.Scatter(PointIndices, regens);
            StyleScatter(_regenScatter, ToScottColor(palette.PlotVoltage), "Regen (%)");
        }

        PlotRatioCurve.Plot.Axes.SetLimitsX(0, 19);
        PlotRatioCurve.Plot.Axes.SetLimitsY(-20, 120);
        PlotRatioCurve.Refresh();
    }

    private void ApplyPlotTheme(ThemePalette palette)
    {
        var bg = ToScottColor(palette.Card);
        var muted = ToScottColor(palette.TextMuted);
        var grid = ToScottColor(palette.PlotGrid);

        PlotRatioCurve.Plot.FigureBackground.Color = bg;
        PlotRatioCurve.Plot.DataBackground.Color = bg;
        PlotRatioCurve.Plot.Axes.Color(muted);
        PlotRatioCurve.Plot.Grid.MajorLineColor = grid;
        PlotRatioCurve.Plot.Legend.BackgroundColor = ToScottColor(palette.Surface);
        PlotRatioCurve.Plot.Legend.FontColor = ToScottColor(palette.TextPrimary);
        PlotRatioCurve.Plot.Legend.OutlineColor = ToScottColor(palette.Border);
        PlotRatioCurve.Plot.Axes.Bottom.TickLabelStyle.IsVisible = false;
        PlotRatioCurve.Plot.Axes.SetLimitsX(0, 19);
        PlotRatioCurve.Plot.Axes.SetLimitsY(-20, 120);

        if (_ratioScatter is not null) StyleScatter(_ratioScatter, ToScottColor(palette.PlotRpm), "Ratio (%)");
        if (_regenScatter is not null) StyleScatter(_regenScatter, ToScottColor(palette.PlotVoltage), "Regen (%)");
        PlotRatioCurve.Refresh();
    }

    private static void StyleScatter(Scatter sp, ScottPlot.Color color, string legendText)
    {
        sp.Color = color;
        sp.LineWidth = 2.0f;
        sp.MarkerSize = 4f;
        sp.LegendText = legendText;
    }

    private static ScottPlot.Color ToScottColor(System.Windows.Media.Color c) =>
        new(c.R, c.G, c.B, c.A);
}
