using System.Windows;
using System.Windows.Media;
using FardriverPro.Core.Storage;
using Microsoft.Win32;

namespace FardriverPro.Ui;

public sealed record ThemePalette(
    bool IsDark,
    Color Background,
    Color Surface,
    Color Sidebar,
    Color Card,
    Color CardHover,
    Color InputBg,
    Color SubtleBg,
    Color Border,
    Color BorderFocus,
    Color SelectionBg,
    Color TextPrimary,
    Color TextMuted,
    Color Accent,
    Color Success,
    Color Warning,
    Color Danger,
    Color Info,
    Color PlotGrid,
    Color PlotVoltage,
    Color PlotCurrent,
    Color PlotRpm);

/// <summary>
/// Design tokens **Leviatã 2027 — Naval &amp; Solar Telemetry** sobre a engenharia visual do Joule:
/// ardósia abissal/naval (#0B111E / #111A2E) no escuro de bancada, branco técnico (#F1F5F9 / #FFFFFF) no claro de pista,
/// ciano/cobalto de propulsão (#38BDF8 / #0284C7), âmbar solar (#FBBF24 / #D97706), esmeralda náutico e coral-rubi.
/// </summary>
public static class Theme
{
    private static readonly Dictionary<string, (string Dark, string Light)> JouleTokens = new()
    {
        ["Window.Tint"] = ("#FF0B111E", "#FFF1F5F9"),
        ["Window.Stroke"] = ("#FF1E2D4A", "#FFCBD5E1"),
        ["Card.Fill"] = ("#FF111A2E", "#FFFFFFFF"),
        ["Card.Stroke"] = ("#FF1E2D4A", "#FFD8E2EE"),
        ["Card.FillHover"] = ("#FF16223B", "#FFF8FAFC"),
        ["Tile.Fill"] = ("#FF17243D", "#FFE6F0FA"),
        ["Text.Primary"] = ("#FFF8FAFC", "#FF0F172A"),
        ["Text.Secondary"] = ("#FFCBD5E1", "#FF334155"),
        ["Text.Tertiary"] = ("#FF7C90B0", "#FF64748B"),
        ["Divider"] = ("#FF1E2D4A", "#FFD8E2EE"),
        ["Level.Track"] = ("#FF1D2C4B", "#FFCBD5E1"),
        ["Level.Stale"] = ("#FF526585", "#FF94A3B8"),
        ["Button.Fill"] = ("#FF142038", "#FFFFFFFF"),
        ["Segment.Selected"] = ("#FF1E3054", "#FFFFFFFF"),
        ["Slider.Thumb"] = ("#FF38BDF8", "#FF0284C7"),
    };

    public static readonly ThemePalette DarkPalette = new(
        IsDark: true,
        Background: Color.FromRgb(0x0B, 0x11, 0x1E),
        Surface: Color.FromRgb(0x0F, 0x17, 0x2A),
        Sidebar: Color.FromRgb(0x08, 0x0D, 0x17),
        Card: Color.FromRgb(0x11, 0x1A, 0x2E),
        CardHover: Color.FromRgb(0x16, 0x22, 0x3B),
        InputBg: Color.FromRgb(0x0D, 0x15, 0x26),
        SubtleBg: Color.FromRgb(0x17, 0x24, 0x3D),
        Border: Color.FromRgb(0x1E, 0x2D, 0x4A),
        BorderFocus: Color.FromRgb(0x38, 0xBD, 0xF8),
        SelectionBg: Color.FromArgb(0x38, 0x38, 0xBD, 0xF8),
        TextPrimary: Color.FromRgb(0xF8, 0xFA, 0xFC),
        TextMuted: Color.FromRgb(0x7C, 0x90, 0xB0),
        Accent: Color.FromRgb(0x38, 0xBD, 0xF8),
        Success: Color.FromRgb(0x34, 0xD3, 0x99),
        Warning: Color.FromRgb(0xFB, 0xBF, 0x24),
        Danger: Color.FromRgb(0xFB, 0x71, 0x85),
        Info: Color.FromRgb(0x38, 0xBD, 0xF8),
        PlotGrid: Color.FromArgb(0x26, 0x94, 0xA3, 0xB8),
        PlotVoltage: Color.FromRgb(0xFB, 0xBF, 0x24),
        PlotCurrent: Color.FromRgb(0xFB, 0x71, 0x85),
        PlotRpm: Color.FromRgb(0x38, 0xBD, 0xF8));

    public static readonly ThemePalette LightPalette = new(
        IsDark: false,
        Background: Color.FromRgb(0xF1, 0xF5, 0xF9),
        Surface: Color.FromRgb(0xF8, 0xFA, 0xFC),
        Sidebar: Color.FromRgb(0xE2, 0xE8, 0xF0),
        Card: Color.FromRgb(0xFF, 0xFF, 0xFF),
        CardHover: Color.FromRgb(0xF8, 0xFA, 0xFC),
        InputBg: Color.FromRgb(0xFF, 0xFF, 0xFF),
        SubtleBg: Color.FromRgb(0xE6, 0xF0, 0xFA),
        Border: Color.FromRgb(0xD8, 0xE2, 0xEE),
        BorderFocus: Color.FromRgb(0x02, 0x84, 0xC7),
        SelectionBg: Color.FromArgb(0x24, 0x02, 0x84, 0xC7),
        TextPrimary: Color.FromRgb(0x0F, 0x17, 0x2A),
        TextMuted: Color.FromRgb(0x64, 0x74, 0x8B),
        Accent: Color.FromRgb(0x02, 0x84, 0xC7),
        Success: Color.FromRgb(0x05, 0x96, 0x69),
        Warning: Color.FromRgb(0xD9, 0x77, 0x06),
        Danger: Color.FromRgb(0xE1, 0x1D, 0x48),
        Info: Color.FromRgb(0x03, 0x69, 0xA1),
        PlotGrid: Color.FromArgb(0x1E, 0x0F, 0x17, 0x2A),
        PlotVoltage: Color.FromRgb(0xD9, 0x77, 0x06),
        PlotCurrent: Color.FromRgb(0xE1, 0x1D, 0x48),
        PlotRpm: Color.FromRgb(0x02, 0x84, 0xC7));

    public static bool IsDark { get; private set; } = true;
    public static ThemePalette CurrentPalette { get; private set; } = DarkPalette;

    public static event Action<ThemePalette>? ThemeChanged;

    public static void Apply(AppThemePreference preference)
    {
        bool useDark = preference switch
        {
            AppThemePreference.Dark => true,
            AppThemePreference.Light => false,
            _ => IsSystemDarkMode()
        };

        IsDark = useDark;
        var palette = useDark ? DarkPalette : LightPalette;
        CurrentPalette = palette;

        var res = Application.Current?.Resources;
        if (res is not null)
        {
            // Tokens semânticos Leviatã 2027 (estrutura Joule + Naval & Solar Telemetry)
            foreach (var (key, pair) in JouleTokens)
                res[key] = Brush(useDark ? pair.Dark : pair.Light);

            res["Accent"] = Brush(useDark ? "#FF38BDF8" : "#FF0284C7");
            res["Accent.Foreground"] = Brush(useDark ? "#FF06101E" : "#FFFFFFFF");
            res["Accent.Text"] = Brush(useDark ? "#FF38BDF8" : "#FF0369A1");
            res["Brand.Dot"] = Brush(useDark ? "#FFFBBF24" : "#FFD97706");
            res["Level.Fill"] = Brush(useDark ? "#FFE2E8F0" : "#FF0F172A");
            res["Level.Alert"] = Brush(useDark ? "#FFFB7185" : "#FFE11D48");
            res["Level.Full"] = Brush(useDark ? "#FF34D399" : "#FF059669");

            Color ember = ((SolidColorBrush)res["Accent.Text"]).Color;
            Color alert = ((SolidColorBrush)res["Level.Alert"]).Color;
            Color track = ((SolidColorBrush)res["Level.Track"]).Color;
            res["Ember.Color"] = ember;
            res["Ember"] = Fade(useDark ? Mix(ember, Colors.White, 0.5) : Mix(ember, Colors.Black, 0.2), ember, 0.15);
            res["Ember.Alert"] = Fade(useDark ? Mix(alert, Colors.White, 0.35) : Mix(alert, Colors.Black, 0.2), alert, 0.25);
            res["Level.TrackFade"] = Gradient((track, 0), (track, 0.35), (WithAlpha(track, 0), 1));

            // Aliases estruturais
            SetBrush(res, "BgBrush", palette.Background);
            SetBrush(res, "SurfaceBrush", palette.Surface);
            SetBrush(res, "SidebarBrush", palette.Sidebar);
            SetBrush(res, "CardBrush", palette.Card);
            SetBrush(res, "CardHoverBrush", palette.CardHover);
            SetBrush(res, "InputBgBrush", palette.InputBg);
            SetBrush(res, "SubtleBgBrush", palette.SubtleBg);
            SetBrush(res, "BorderBrushToken", palette.Border);
            SetBrush(res, "BorderFocusBrush", palette.BorderFocus);
            SetBrush(res, "SelectionBgBrush", palette.SelectionBg);
            SetBrush(res, "TextPrimaryBrush", palette.TextPrimary);
            SetBrush(res, "TextMutedBrush", palette.TextMuted);
            SetBrush(res, "AccentBrush", palette.Accent);
            SetBrush(res, "SuccessBrush", palette.Success);
            SetBrush(res, "WarningBrush", palette.Warning);
            SetBrush(res, "DangerBrush", palette.Danger);
            SetBrush(res, "InfoBrush", palette.Info);
        }

        ThemeChanged?.Invoke(palette);
    }

    private static Brush Fade(Color start, Color c, double endAlpha) =>
        Gradient((start, 0), (c, 0.3), (WithAlpha(c, endAlpha), 1));

    private static Brush Gradient(params (Color Color, double At)[] stops)
    {
        var b = new LinearGradientBrush { StartPoint = new Point(0, 0), EndPoint = new Point(1, 0) };
        foreach (var (color, at) in stops) b.GradientStops.Add(new GradientStop(color, at));
        b.Freeze();
        return b;
    }

    private static Color WithAlpha(Color c, double a) =>
        Color.FromArgb((byte)Math.Round(c.A * a), c.R, c.G, c.B);

    private static Color Mix(Color a, Color b, double t) => Color.FromArgb(a.A,
        (byte)Math.Round(a.R + (b.R - a.R) * t),
        (byte)Math.Round(a.G + (b.G - a.G) * t),
        (byte)Math.Round(a.B + (b.B - a.B) * t));

    private static SolidColorBrush Brush(string hex)
    {
        var b = new SolidColorBrush((Color)ColorConverter.ConvertFromString(hex));
        b.Freeze();
        return b;
    }

    private static void SetBrush(ResourceDictionary res, string key, Color color)
    {
        var brush = new SolidColorBrush(color);
        brush.Freeze();
        res[key] = brush;
    }

    private static bool IsSystemDarkMode()
    {
        try
        {
            using var key = Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize");
            if (key?.GetValue("AppsUseLightTheme") is int value)
                return value == 0;
        }
        catch
        {
            // Fallback seguro para tema escuro de bancada.
        }
        return true;
    }
}
