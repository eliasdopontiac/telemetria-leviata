using System.Windows.Media;

namespace FardriverPro.Ui;

/// <summary>
/// Ícones vetoriais estilo "Silhueta" do Joule (viewBox 20x20, formas preenchidas
/// e traços alargados com espessura 2 e pontas redondas).
/// </summary>
public static class Icons
{
    public static readonly Geometry Refresh = F(null, "M16.25 10a6.25 6.25 0 1 1-1.83-4.42M14.5 2.75v3h-3");
    public static readonly Geometry Spinner = F(null, "M16 10a6 6 0 1 1-6-6");
    public static readonly Geometry Sliders = F(Cap(4.5, 4.5, 6, 4) + Cap(9.5, 11.5, 6, 4), "M3 6.5h14M3 13.5h14");
    public static readonly Geometry Chevron = F(null, "M5 8l5 5 5-5");
    public static readonly Geometry ChevronRight = F(null, "M7.5 4.5 13 10l-5.5 5.5");
    public static readonly Geometry Back = F(null, "M12.5 4.5 7 10l5.5 5.5");
    public static readonly Geometry Clock = F("M10 3a7 7 0 1 1 0 14a7 7 0 1 1 0-14zM9.25 6.25a0.75 0.75 0 0 1 1.5 0V9.6l2.1 1.3a0.75 0.75 0 0 1-0.8 1.3l-2.45-1.5a0.75 0.75 0 0 1-0.35-0.65z");
    public static readonly Geometry Bolt = F("M11.4 2.2 5.2 11.4h4.6l-1.2 6.4 6.2-9.2h-4.6z");
    public static readonly Geometry Folder = F("M2.75 6.25a1.75 1.75 0 0 1 1.75-1.75h3.25l1.75 2h6a1.75 1.75 0 0 1 1.75 1.75v5.5a1.75 1.75 0 0 1-1.75 1.75h-11a1.75 1.75 0 0 1-1.75-1.75z");
    public static readonly Geometry Info = F("M10 3a7 7 0 1 1 0 14a7 7 0 1 1 0-14zM9.25 9.25h1.5v4.5h-1.5z" + Dot(10, 6.6, 0.9));
    public static readonly Geometry External = F(null, "M11.5 4.5h4v4M15.5 4.5l-6 6M13.5 11.5v2.5a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5V8A1.5 1.5 0 0 1 6 6.5h2.5");
    public static readonly Geometry Plug = F(Cap(6.5, 3, 7, 3.2) + Cap(7.9, 4, 4.2, 1.2)
        + "M7.7 6.8h4.6a2.2 2.2 0 0 1 2.2 2.2v1.8a2.2 2.2 0 0 1-2.2 2.2H7.7a2.2 2.2 0 0 1-2.2-2.2V9a2.2 2.2 0 0 1 2.2-2.2zM8.6 13h2.8v1.2a1.4 1.4 0 0 1-2.8 0z",
        "M10 15.4V18");

    // Ícones de telemetria elétrica/motor (estilo Silhueta 20x20)
    public static readonly Geometry Tachometer = F(Dot(10, 12.5, 1.4), "M4.2 14.5a6.5 6.5 0 1 1 11.6 0M10 12.5l3.3-3.8");
    public static readonly Geometry Wave = F(null, "M2.5 10h2.8l2-4.5 3.4 9 2.4-6.2 1.7 1.7H17.5");
    public static readonly Geometry Battery = F(Cap(16.6, 7.6, 1.8, 4.8) + Cap(5.2, 7.5, 7.2, 5), "M3.5 6.2h11a1.5 1.5 0 0 1 1.5 1.5v4.6a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 2 12.3V7.7a1.5 1.5 0 0 1 1.5-1.5z");
    public static readonly Geometry Thermometer = F(Dot(10, 14.2, 2.7), "M10 3.2a1.8 1.8 0 0 1 1.8 1.8v7.2M8.2 12.2V5a1.8 1.8 0 0 1 1.8-1.8");
    public static readonly Geometry Torque = F(Dot(10, 10, 2.1), "M10 3.5a6.5 6.5 0 1 0 5.6 9.8M13.5 3.5h3v3");
    public static readonly Geometry Throttle = F(null, "M4 15.5L14.5 5M11 5h4v4M4 15.5h12");
    public static readonly Geometry Phase = F(Dot(10, 10, 1.4), "M3.5 10c1.8-4.5 4.2-4.5 6.5 0s4.7 4.5 6.5 0");
    public static readonly Geometry Export = F(null, "M10 3.5v9M6.5 9l3.5 3.5L13.5 9M4 15.5h12");
    public static readonly Geometry Alert = F(Dot(10, 13.8, 0.9), "M10 3.5 17 16H3zM10 8.2v3.2");
    public static readonly Geometry Play = F("M6.5 4.5 16 10l-9.5 5.5z");
    public static readonly Geometry Pause = F(Cap(5.5, 4.5, 3, 11) + Cap(11.5, 4.5, 3, 11));
    public static readonly Geometry History = F(null, "M4 10a6 6 0 1 0 1.8-4.3L4 7.5M4 4v3.5h3.5M10 6.5v3.8l2.5 1.5");
    public static readonly Geometry Compare = F(null, "M4 6.5h10M11 3.5l3 3-3 3M16 13.5H6M9 10.5l-3 3 3 3");
    public static readonly Geometry Shield = F(null, "M10 2.8 16 5.2v4.6c0 3.7-2.6 6.2-6 7.4-3.4-1.2-6-3.7-6-7.4V5.2z");
    public static readonly Geometry Moon = F("M15.4 12.6A5.6 5.6 0 0 1 7.4 4.6a6.4 6.4 0 1 0 8 8z");
    public static readonly Geometry Sun = F(Dot(10, 10, 3.2), "M10 2.8v1.6M10 15.6v1.6M2.8 10h1.6M15.6 10h1.6M4.9 4.9l1.1 1.1M14 14l1.1 1.1M15.1 4.9 14 6M6 14l-1.1 1.1");
    public static readonly Geometry Contrast = F("M10 3.5a6.5 6.5 0 0 1 0 13z", "M10 3.5a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13z");

    private static Geometry F(string? fill, string? stroke = null)
    {
        Geometry? g = fill is null ? null : Geometry.Parse("F0 " + fill);
        if (stroke is not null)
        {
            var pen = new Pen(Brushes.Black, 2)
            {
                StartLineCap = PenLineCap.Round,
                EndLineCap = PenLineCap.Round,
                LineJoin = PenLineJoin.Round
            };
            Geometry wide = Geometry.Parse(stroke).GetWidenedPathGeometry(pen);
            g = g is null ? wide : Geometry.Combine(g, wide, GeometryCombineMode.Union, null);
        }
        g!.Freeze();
        return g;
    }

    private static string Cap(double x, double y, double w, double h)
    {
        double r = Math.Min(w, h) / 2;
        return w >= h
            ? FormattableString.Invariant($"M{x + r} {y}h{w - 2 * r}a{r} {r} 0 0 1 0 {h}h{-(w - 2 * r)}a{r} {r} 0 0 1 0 {-h}z")
            : FormattableString.Invariant($"M{x} {y + r}a{r} {r} 0 0 1 {w} 0v{h - 2 * r}a{r} {r} 0 0 1 {-w} 0z");
    }

    private static string Dot(double x, double y, double r) =>
        FormattableString.Invariant($"M{x} {y - r}a{r} {r} 0 1 0 0 {2 * r}a{r} {r} 0 1 0 0 {-2 * r}z");
}
