using System.Text.Json;
using FardriverPro.Core.Models;

namespace FardriverPro.Core.Storage;

public static class ProfileStore
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        WriteIndented = true,
        PropertyNameCaseInsensitive = true
    };

    public static void Save(string filePath, ControllerParameters parameters)
    {
        var profile = ControllerProfile.FromParameters(parameters);
        var json = JsonSerializer.Serialize(profile, JsonOptions);
        var dir = Path.GetDirectoryName(filePath);
        if (!string.IsNullOrWhiteSpace(dir))
            Directory.CreateDirectory(dir);
        File.WriteAllText(filePath, json);
    }

    public static ControllerProfile Load(string filePath)
    {
        var json = File.ReadAllText(filePath);
        return JsonSerializer.Deserialize<ControllerProfile>(json, JsonOptions)
            ?? throw new InvalidDataException("Arquivo de perfil JSON vazio ou inválido.");
    }
}
