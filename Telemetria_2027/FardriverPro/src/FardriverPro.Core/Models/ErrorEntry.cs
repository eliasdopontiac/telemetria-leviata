namespace FardriverPro.Core.Models;

public sealed record ErrorEntry(DateTimeOffset TimestampLocal, int Code, string Description)
{
    public string FormattedLine => $"[{TimestampLocal:HH:mm:ss}]  Erro {Code:D2}  —  {Description}";
}

public static class FardriverErrorCatalog
{
    private static readonly IReadOnlyDictionary<int, string> Descriptions = new Dictionary<int, string>
    {
        [0] = "NENHUM ERRO (SISTEMA OK)",
        [1] = "FALHA SENSOR HALL DO MOTOR",
        [2] = "FALHA NO ACELERADOR",
        [3] = "ALARME DE PROTEÇÃO ANORMAL",
        [4] = "REINÍCIO POR PROTEÇÃO DE CORRENTE",
        [5] = "FALHA DE TENSÃO (SUB/SOBRETENSÃO)",
        [6] = "ALARME DE PROTEÇÃO (BIT 5 / RESERVADO)",
        [7] = "TEMPERATURA DO MOTOR ANORMAL",
        [8] = "TEMPERATURA DA CONTROLADORA ANORMAL",
        [9] = "EXCESSO DE CORRENTE DE FASE",
        [10] = "FALHA PONTO ZERO CORRENTE DE FASE",
        [11] = "CURTO-CIRCUITO NA FASE DO MOTOR",
        [12] = "FALHA PONTO ZERO CORRENTE DE LINHA",
        [13] = "FALHA MOSFET (PONTE SUPERIOR)",
        [14] = "FALHA MOSFET (PONTE INFERIOR)",
        [15] = "PROTEÇÃO PICO DE CORRENTE DE LINHA"
    };

    public static string GetDescription(int code) =>
        Descriptions.TryGetValue(code, out var desc) ? desc : $"Código {code}";
}
