using System.Globalization;
using System.Reflection;
using System.Text;
using System.Text.Json;
using FardriverPro.Core.Models;

namespace FardriverPro.Core.Reports;

public sealed record ReportSessionData
{
    public required TelemetrySnapshot LatestTelemetry { get; init; }
    public required IReadOnlyList<TelemetrySnapshot> Samples { get; init; }
    public required IReadOnlyList<ErrorEntry> Errors { get; init; }
    public string SessionLabel { get; init; } = "Bancada / Pista";
}

/// <summary>
/// Gera relatório HTML 100% offline com Chart.js embarcado inline, logo em Base64 e histórico real de falhas (BUG-09 corrigido).
/// </summary>
public static class HtmlReportGenerator
{
    public static string GenerateHtml(ReportSessionData session)
    {
        if (session.Samples.Count == 0)
            throw new InvalidOperationException("Não há amostras gravadas para gerar relatório.");

        var samples = Downsample(session.Samples, maxPoints: 3000);
        int maxRpm = samples.Max(s => s.Rpm);
        double peakCurr = samples.Max(s => s.CurrentA);
        double minVolt = samples.Min(s => s.VoltageV);
        double avgMotorTemp = samples.Average(s => s.MotorTempC);
        int maxMotorTemp = samples.Max(s => s.MotorTempC);
        double avgMosTemp = samples.Average(s => s.MosfetTempC);
        int maxMosTemp = samples.Max(s => s.MosfetTempC);

        var labelsJson = JsonSerializer.Serialize(Enumerable.Range(0, samples.Count).ToArray());
        var rpmJson = JsonSerializer.Serialize(samples.Select(s => s.Rpm).ToArray());
        var currJson = JsonSerializer.Serialize(samples.Select(s => Math.Round(s.CurrentA, 2)).ToArray());
        var voltJson = JsonSerializer.Serialize(samples.Select(s => Math.Round(s.VoltageV, 2)).ToArray());

        string chartJs = LoadEmbeddedText("FardriverPro.Core.Reports.Assets.chart.umd.min.js")
            .Replace("</script>", "<\\/script>", StringComparison.OrdinalIgnoreCase);
        byte[]? logoBytes = LoadEmbeddedBytes("FardriverPro.Core.Reports.Assets.logo.png");
        string logoHtml = logoBytes is { Length: > 0 }
            ? $"<img src=\"data:image/png;base64,{Convert.ToBase64String(logoBytes)}\" alt=\"Logotipo Leviatã\" class=\"logo-img\" />"
            : string.Empty;

        int criticalCount = session.Errors.Count(e => e.Code != 0);
        string statusBadge = criticalCount == 0
            ? "<span class=\"badge badge-ok\">OK — Sem falhas registradas</span>"
            : $"<span class=\"badge badge-err\">{criticalCount} falha(s) registrada(s) na sessão</span>";

        var errorRows = new StringBuilder();
        if (criticalCount == 0)
        {
            errorRows.Append("<tr><td colspan=\"3\" class=\"muted\">Nenhuma falha registrada durante esta sessão.</td></tr>");
        }
        else
        {
            foreach (var err in session.Errors.Where(e => e.Code != 0))
            {
                var desc = EscapeHtmlText(err.Description);
                errorRows.Append($"<tr><td>{err.TimestampLocal:HH:mm:ss}</td><td>{err.Code:D2}</td><td>{desc}</td></tr>");
            }
        }

        string nowText = DateTime.Now.ToString("dd/MM/yyyy 'às' HH:mm:ss", CultureInfo.GetCultureInfo("pt-BR"));
        string latestVolt = session.LatestTelemetry.VoltageV.ToString("F1", CultureInfo.InvariantCulture);

        return $$"""
        <!DOCTYPE html>
        <html lang="pt-BR">
        <head>
            <meta charset="UTF-8" />
            <title>Relatório Fardriver Pro — {{DateTime.Now:yyyyMMdd_HHmmss}}</title>
            <style>
                body { font-family: 'Segoe UI', Tahoma, sans-serif; background-color: #f4f6f9; color: #1f2937; margin: 0; padding: 32px; }
                .container { max-width: 1040px; margin: auto; background: #fff; padding: 28px 32px; border-radius: 10px; box-shadow: 0 4px 16px rgba(0,0,0,0.08); }
                .header-container { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0d6efd; padding-bottom: 12px; margin-bottom: 18px; }
                .brand { display: flex; align-items: center; gap: 14px; }
                .logo-img { height: 48px; object-fit: contain; }
                h1 { color: #0d6efd; margin: 0; font-size: 22px; }
                h3 { margin: 22px 0 10px; color: #111827; font-size: 15px; text-transform: uppercase; letter-spacing: 0.04em; }
                .header-info { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; color: #4b5563; font-size: 0.92em; margin-bottom: 24px; }
                .badge { padding: 4px 10px; border-radius: 999px; font-weight: 600; font-size: 0.85em; }
                .badge-ok { background: #dcfce7; color: #166534; }
                .badge-err { background: #fee2e2; color: #991b1b; }
                .metrics-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: 24px; }
                .metric-box { background: #f9fafb; border: 1px solid #e5e7eb; padding: 14px; border-radius: 8px; text-align: center; }
                .metric-title { font-size: 0.78em; color: #6b7280; text-transform: uppercase; font-weight: 700; }
                .metric-value { font-size: 1.65em; font-weight: 700; color: #111827; margin-top: 6px; }
                .charts-wrapper { display: flex; flex-direction: column; gap: 24px; margin-top: 14px; }
                .chart-container { width: 100%; height: 260px; }
                table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 0.9em; }
                th, td { border: 1px solid #e5e7eb; padding: 8px 10px; text-align: left; }
                th { background: #f9fafb; color: #374151; }
                .muted { color: #6b7280; text-align: center; }
                .btn-print { background-color: #0d6efd; color: white; border: none; padding: 9px 15px; border-radius: 6px; cursor: pointer; font-weight: 600; }
                .btn-print:hover { background-color: #0b5ed7; }
                @media print {
                    .btn-print { display: none; }
                    body { padding: 0; background-color: #fff; }
                    .container { box-shadow: none; max-width: 100%; padding: 0; }
                    .chart-container { height: 230px; page-break-inside: avoid; }
                }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header-container">
                    <div class="brand">
                        {{logoHtml}}
                        <div>
                            <h1>Relatório de Teste Físico — Leviatã / Fardriver Pro</h1>
                            <div style="font-size:12px;color:#6b7280;">{{EscapeHtmlText(session.SessionLabel)}} · {{session.Samples.Count}} amostras</div>
                        </div>
                    </div>
                    <button class="btn-print" onclick="window.print()">Salvar PDF</button>
                </div>

                <div class="header-info">
                    <span><strong>Data da Exportação:</strong> {{nowText}}</span>
                    <span><strong>Status da Sessão:</strong> {{statusBadge}}</span>
                </div>

                <h3>Análise Geral de Potência</h3>
                <div class="metrics-grid">
                    <div class="metric-box"><div class="metric-title">RPM Máximo</div><div class="metric-value">{{maxRpm}}</div></div>
                    <div class="metric-box"><div class="metric-title">Pico de Corrente</div><div class="metric-value">{{peakCurr.ToString("F1", CultureInfo.InvariantCulture)}} A</div></div>
                    <div class="metric-box"><div class="metric-title">Tensão Mínima</div><div class="metric-value">{{minVolt.ToString("F1", CultureInfo.InvariantCulture)}} V</div></div>
                    <div class="metric-box"><div class="metric-title">Última Tensão</div><div class="metric-value">{{latestVolt}} V</div></div>
                </div>

                <h3>Análise Térmica</h3>
                <div class="metrics-grid">
                    <div class="metric-box"><div class="metric-title">Motor (Média)</div><div class="metric-value">{{avgMotorTemp.ToString("F1", CultureInfo.InvariantCulture)}} °C</div></div>
                    <div class="metric-box"><div class="metric-title">Motor (Máximo)</div><div class="metric-value">{{maxMotorTemp}} °C</div></div>
                    <div class="metric-box"><div class="metric-title">Controladora (Média)</div><div class="metric-value">{{avgMosTemp.ToString("F1", CultureInfo.InvariantCulture)}} °C</div></div>
                    <div class="metric-box"><div class="metric-title">Controladora (Máximo)</div><div class="metric-value">{{maxMosTemp}} °C</div></div>
                </div>

                <h3>Gráficos de Comportamento</h3>
                <div class="charts-wrapper">
                    <div class="chart-container"><canvas id="graficoRPM"></canvas></div>
                    <div class="chart-container"><canvas id="graficoCorrente"></canvas></div>
                    <div class="chart-container"><canvas id="graficoTensao"></canvas></div>
                </div>

                <h3>Histórico de Falhas da Sessão</h3>
                <table>
                    <thead><tr><th>Hora</th><th>Código</th><th>Descrição</th></tr></thead>
                    <tbody>{{errorRows}}</tbody>
                </table>
            </div>

            <script>{{chartJs}}</script>
            <script>
                const labelsX = {{labelsJson}};
                const commonOptions = {
                    responsive: true,
                    maintainAspectRatio: false,
                    animation: false,
                    interaction: { mode: 'index', intersect: false },
                    plugins: { legend: { position: 'top' } }
                };

                function renderLine(canvasId, label, data, borderColor, bgColor, yTitle) {
                    const ctx = document.getElementById(canvasId).getContext('2d');
                    new Chart(ctx, {
                        type: 'line',
                        data: {
                            labels: labelsX,
                            datasets: [{ label, data, borderColor, backgroundColor: bgColor, borderWidth: 2, fill: true, pointRadius: 0 }]
                        },
                        options: {
                            ...commonOptions,
                            scales: {
                                x: { display: false },
                                y: { display: true, title: { display: true, text: yTitle } }
                            }
                        }
                    });
                }

                renderLine('graficoRPM', 'Rotação (RPM)', {{rpmJson}}, '#16a34a', 'rgba(22, 163, 74, 0.12)', 'RPM');
                renderLine('graficoCorrente', 'Corrente Linha (A)', {{currJson}}, '#dc2626', 'rgba(220, 38, 38, 0.12)', 'Amperes (A)');
                renderLine('graficoTensao', 'Tensão Bateria (V)', {{voltJson}}, '#0284c7', 'rgba(2, 132, 199, 0.12)', 'Volts (V)');
            </script>
        </body>
        </html>
        """;
    }

    public static string WriteHtmlFile(ReportSessionData session, string outputPath)
    {
        var html = GenerateHtml(session);
        var dir = Path.GetDirectoryName(outputPath);
        if (!string.IsNullOrWhiteSpace(dir))
            Directory.CreateDirectory(dir);
        File.WriteAllText(outputPath, html, new UTF8Encoding(encoderShouldEmitUTF8Identifier: false));
        return outputPath;
    }

    private static string EscapeHtmlText(string value) =>
        value.Replace("&", "&amp;")
             .Replace("<", "&lt;")
             .Replace(">", "&gt;")
             .Replace("\"", "&quot;")
             .Replace("'", "&#39;");

    private static List<TelemetrySnapshot> Downsample(IReadOnlyList<TelemetrySnapshot> source, int maxPoints)
    {
        if (source.Count <= maxPoints)
            return source.ToList();

        int step = Math.Max(1, source.Count / maxPoints);
        var result = new List<TelemetrySnapshot>(maxPoints + 1);
        for (int i = 0; i < source.Count; i += step)
            result.Add(source[i]);
        return result;
    }

    private static string LoadEmbeddedText(string resourceName)
    {
        var bytes = LoadEmbeddedBytes(resourceName)
            ?? throw new InvalidOperationException($"Recurso embutido '{resourceName}' não encontrado.");
        return Encoding.UTF8.GetString(bytes);
    }

    private static byte[]? LoadEmbeddedBytes(string resourceName)
    {
        var asm = Assembly.GetExecutingAssembly();
        using var stream = asm.GetManifestResourceStream(resourceName);
        if (stream is null) return null;
        using var ms = new MemoryStream();
        stream.CopyTo(ms);
        return ms.ToArray();
    }
}
