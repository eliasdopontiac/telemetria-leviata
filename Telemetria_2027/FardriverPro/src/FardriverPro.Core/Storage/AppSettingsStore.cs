using System.Text.Json;

namespace FardriverPro.Core.Storage;

public enum AppThemePreference
{
    System = 0,
    Dark = 1,
    Light = 2
}

public sealed record AppSettings
{
    public AppThemePreference Theme { get; init; } = AppThemePreference.Dark;
    public string? LastComPort { get; init; }
}

public static class AppSettingsStore
{
    private static readonly JsonSerializerOptions JsonOptions = new() { WriteIndented = true };

    public static string GetDefaultPath() =>
        Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "Leviata",
            "FardriverPro",
            "settings.json");

    public static AppSettings Load(string? path = null)
    {
        var target = path ?? GetDefaultPath();
        if (!File.Exists(target))
            return new AppSettings();

        try
        {
            var json = File.ReadAllText(target);
            return JsonSerializer.Deserialize<AppSettings>(json, JsonOptions) ?? new AppSettings();
        }
        catch
        {
            return new AppSettings();
        }
    }

    public static void Save(AppSettings settings, string? path = null)
    {
        var target = path ?? GetDefaultPath();
        var dir = Path.GetDirectoryName(target);
        if (!string.IsNullOrWhiteSpace(dir))
            Directory.CreateDirectory(dir);
        File.WriteAllText(target, JsonSerializer.Serialize(settings, JsonOptions));
    }
}
