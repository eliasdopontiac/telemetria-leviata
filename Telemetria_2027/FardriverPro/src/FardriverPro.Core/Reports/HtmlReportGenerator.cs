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
    public ControllerParameters? Parameters { get; init; }
    public string SessionLabel { get; init; } = "Bancada / Pista";
}

/// <summary>
/// Gera relatório HTML 100% offline com Chart.js embarcado inline, logo em Base64,
/// métricas energéticas, preservação de picos e histórico real de falhas (BUG-09 corrigido).
/// </summary>
public static class HtmlReportGenerator
{
    public static string GenerateHtml(ReportSessionData session)
    {
        if (session.Samples.Count == 0)
            throw new InvalidOperationException("Não há amostras gravadas para gerar relatório.");

        var all = session.Samples;
        var firstTs = all[0].TimestampUtc;
        var lastTs = all[^1].TimestampUtc;
        var duration = lastTs >= firstTs ? lastTs - firstTs : TimeSpan.Zero;
        string durationText = duration.TotalHours >= 1
            ? duration.ToString(@"hh\:mm\:ss", CultureInfo.InvariantCulture)
            : duration.ToString(@"mm\:ss", CultureInfo.InvariantCulture);

        // Métricas exatas calculadas sobre TODAS as amostras (antes do downsampling visual)
        int maxRpm = all.Max(s => s.Rpm);
        double peakCurr = all.Max(s => s.CurrentA);
        double peakPowerW = all.Max(s => s.PowerW);
        double avgPowerW = all.Average(s => s.PowerW);
        double minVolt = all.Min(s => s.VoltageV);
        double avgMotorTemp = all.Average(s => s.MotorTempC);
        int maxMotorTemp = all.Max(s => s.MotorTempC);
        double avgMosTemp = all.Average(s => s.MosfetTempC);
        int maxMosTemp = all.Max(s => s.MosfetTempC);
        int startSoc = all[0].BatterySocPct;
        int endSoc = all[^1].BatterySocPct;

        double consumedWh = 0;
        double regenWh = 0;
        double netAh = 0;
        for (int i = 1; i < all.Count; i++)
        {
            var prev = all[i - 1];
            var curr = all[i];
            double dtHours = (curr.TimestampUtc - prev.TimestampUtc).TotalHours;
            if (dtHours <= 0 || dtHours > 0.05) continue;

            double avgP = 0.5 * (prev.PowerW + curr.PowerW);
            double avgI = 0.5 * (prev.CurrentA + curr.CurrentA);
            if (avgP >= 0) consumedWh += avgP * dtHours;
            else regenWh += -avgP * dtHours;
            netAh += avgI * dtHours;
        }

        // Downsampling preservando picos e vales para gráficos rápidos e fiéis
        var plotted = DownsampleMinMax(all, maxPoints: 2400);
        var timeLabels = plotted.Select(s => FormatElapsed(s.TimestampUtc - firstTs)).ToArray();

        var labelsJson = JsonSerializer.Serialize(timeLabels);
        var rpmJson = JsonSerializer.Serialize(plotted.Select(s => s.Rpm).ToArray());
        var currJson = JsonSerializer.Serialize(plotted.Select(s => Math.Round(s.CurrentA, 2)).ToArray());
        var voltJson = JsonSerializer.Serialize(plotted.Select(s => Math.Round(s.VoltageV, 2)).ToArray());
        var powerJson = JsonSerializer.Serialize(plotted.Select(s => Math.Round(s.PowerW, 1)).ToArray());
        var throttleJson = JsonSerializer.Serialize(plotted.Select(s => Math.Round(s.ThrottleV, 2)).ToArray());
        var motorTempJson = JsonSerializer.Serialize(plotted.Select(s => s.MotorTempC).ToArray());
        var mosTempJson = JsonSerializer.Serialize(plotted.Select(s => s.MosfetTempC).ToArray());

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
                errorRows.Append($"<tr><td class=\"num\">{err.TimestampLocal:HH:mm:ss}</td><td class=\"num\">{err.Code:D2}</td><td>{desc}</td></tr>");
            }
        }

        string paramsSection = BuildParametersHtml(session.Parameters);
        string rpmDistSection = BuildRpmDistributionHtml(all);
        string ratioTableSection = BuildRatioTableHtml(session.Parameters);
        string nowText = DateTime.Now.ToString("dd/MM/yyyy 'às' HH:mm:ss", CultureInfo.GetCultureInfo("pt-BR"));
        string latestVolt = session.LatestTelemetry.VoltageV.ToString("F1", CultureInfo.InvariantCulture);

        return $$"""
        <!DOCTYPE html>
        <html lang="pt-BR">
        <head>
            <meta charset="UTF-8" />
            <title>Relatório Fardriver Pro — {{DateTime.Now:yyyyMMdd_HHmmss}}</title>
            <style>
                :root {
                    --bg: #f1f5f9;
                    --card: #ffffff;
                    --subtle: #f8fafc;
                    --border: #d8e2ee;
                    --ink: #0f172a;
                    --muted: #64748b;
                    --cobalt: #0284c7;
                    --amber: #d97706;
                    --ruby: #e11d48;
                    --emerald: #059669;
                }
                * { box-sizing: border-box; }
                body {
                    font-family: 'Segoe UI Variable Text', 'Segoe UI', Tahoma, sans-serif;
                    background-color: var(--bg);
                    color: var(--ink);
                    margin: 0;
                    padding: 28px;
                    -webkit-print-color-adjust: exact;
                    print-color-adjust: exact;
                }
                .container {
                    max-width: 1080px;
                    margin: auto;
                    background: var(--card);
                    padding: 28px 32px;
                    border-radius: 12px;
                    border: 1px solid var(--border);
                    box-shadow: 0 6px 24px rgba(15, 23, 42, 0.06);
                }
                .header-container {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 16px;
                    border-bottom: 2px solid var(--cobalt);
                    padding-bottom: 14px;
                    margin-bottom: 16px;
                }
                .brand { display: flex; align-items: center; gap: 14px; }
                .logo-img { height: 48px; object-fit: contain; }
                h1 { color: var(--ink); margin: 0; font-size: 21px; font-weight: 700; }
                h1 .dot { color: var(--amber); }
                .subtitle { font-size: 12.5px; color: var(--muted); margin-top: 2px; }
                h3 {
                    margin: 24px 0 10px;
                    color: var(--cobalt);
                    font-size: 12.5px;
                    font-weight: 700;
                    text-transform: uppercase;
                    letter-spacing: 0.06em;
                    break-after: avoid;
                }
                .header-info {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    flex-wrap: wrap;
                    gap: 12px;
                    color: #334155;
                    font-size: 0.9em;
                    margin-bottom: 20px;
                    padding: 10px 14px;
                    background: var(--subtle);
                    border: 1px solid var(--border);
                    border-radius: 8px;
                }
                .badge { padding: 4px 10px; border-radius: 999px; font-weight: 600; font-size: 0.85em; }
                .badge-ok { background: #dcfce7; color: #065f46; }
                .badge-err { background: #ffe4e6; color: #9f1239; }
                .metrics-grid {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
                    gap: 12px;
                    margin-bottom: 16px;
                }
                .metric-box {
                    background: var(--subtle);
                    border: 1px solid var(--border);
                    padding: 12px 14px;
                    border-radius: 8px;
                    break-inside: avoid;
                }
                .metric-title { font-size: 11px; color: var(--muted); text-transform: uppercase; font-weight: 700; letter-spacing: 0.04em; }
                .metric-value {
                    font-size: 22px;
                    font-weight: 700;
                    color: var(--ink);
                    margin-top: 5px;
                    font-variant-numeric: tabular-nums;
                }
                .metric-sub { font-size: 11.5px; color: var(--muted); margin-top: 2px; font-variant-numeric: tabular-nums; }
                .charts-wrapper { display: flex; flex-direction: column; gap: 18px; margin-top: 10px; }
                .chart-card {
                    border: 1px solid var(--border);
                    border-radius: 10px;
                    padding: 12px 14px;
                    background: var(--card);
                    break-inside: avoid;
                }
                .chart-container { width: 100%; height: 245px; }
                table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 0.9em; }
                th, td { border: 1px solid var(--border); padding: 8px 10px; text-align: left; }
                th { background: var(--subtle); color: #334155; font-weight: 700; }
                tr { break-inside: avoid; }
                .num { font-variant-numeric: tabular-nums; }
                .muted { color: var(--muted); text-align: center; }
                .btn-print {
                    background-color: var(--cobalt);
                    color: #ffffff;
                    border: none;
                    padding: 9px 16px;
                    border-radius: 6px;
                    cursor: pointer;
                    font-weight: 600;
                    font-size: 13px;
                }
                .btn-print:hover { background-color: #0369a1; }
                @media print {
                    .btn-print { display: none; }
                    body { padding: 0; background-color: #ffffff; }
                    .container { box-shadow: none; border: none; max-width: 100%; padding: 0; }
                    .chart-container { height: 205px; }
                }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header-container">
                    <div class="brand">
                        {{logoHtml}}
                        <div>
                            <h1>Fardriver Pro<span class="dot">.</span> — Relatório de Ensaio</h1>
                            <div class="subtitle">{{EscapeHtmlText(session.SessionLabel)}} · {{all.Count}} amostras · Duração {{durationText}}</div>
                        </div>
                    </div>
                    <button class="btn-print" onclick="window.print()">Salvar PDF</button>
                </div>

                <div class="header-info">
                    <span><strong>Exportado em:</strong> {{nowText}}</span>
                    <span><strong>SOC:</strong> <span class="num">{{startSoc}}% &rarr; {{endSoc}}%</span></span>
                    <span><strong>Status:</strong> {{statusBadge}}</span>
                </div>

                <h3>Propulsão, Energia e Tensão</h3>
                <div class="metrics-grid">
                    <div class="metric-box">
                        <div class="metric-title">RPM Máximo</div>
                        <div class="metric-value">{{maxRpm}}</div>
                        <div class="metric-sub">Pico mecânico da sessão</div>
                    </div>
                    <div class="metric-box">
                        <div class="metric-title">Pico de Corrente</div>
                        <div class="metric-value">{{peakCurr.ToString("F1", CultureInfo.InvariantCulture)}} A</div>
                        <div class="metric-sub">Carga líquida {{netAh.ToString("F2", CultureInfo.InvariantCulture)}} Ah</div>
                    </div>
                    <div class="metric-box">
                        <div class="metric-title">Potência (Pico / Média)</div>
                        <div class="metric-value">{{peakPowerW.ToString("F0", CultureInfo.InvariantCulture)}} W</div>
                        <div class="metric-sub">Média {{avgPowerW.ToString("F0", CultureInfo.InvariantCulture)}} W</div>
                    </div>
                    <div class="metric-box">
                        <div class="metric-title">Energia &amp; Tensão</div>
                        <div class="metric-value">{{consumedWh.ToString("F1", CultureInfo.InvariantCulture)}} Wh</div>
                        <div class="metric-sub">Min {{minVolt.ToString("F1", CultureInfo.InvariantCulture)}} V · Final {{latestVolt}} V · Regen {{regenWh.ToString("F1", CultureInfo.InvariantCulture)}} Wh</div>
                    </div>
                </div>

                <h3>Análise Térmica</h3>
                <div class="metrics-grid">
                    <div class="metric-box"><div class="metric-title">Motor (Média)</div><div class="metric-value">{{avgMotorTemp.ToString("F1", CultureInfo.InvariantCulture)}} °C</div></div>
                    <div class="metric-box"><div class="metric-title">Motor (Máximo)</div><div class="metric-value">{{maxMotorTemp}} °C</div></div>
                    <div class="metric-box"><div class="metric-title">Controladora (Média)</div><div class="metric-value">{{avgMosTemp.ToString("F1", CultureInfo.InvariantCulture)}} °C</div></div>
                    <div class="metric-box"><div class="metric-title">Controladora (Máximo)</div><div class="metric-value">{{maxMosTemp}} °C</div></div>
                </div>

                {{paramsSection}}

                <h3>Gráficos de Comportamento</h3>
                <div class="charts-wrapper">
                    <div class="chart-card"><div class="chart-container"><canvas id="graficoRPM"></canvas></div></div>
                    <div class="chart-card"><div class="chart-container"><canvas id="graficoCorrente"></canvas></div></div>
                    <div class="chart-card"><div class="chart-container"><canvas id="graficoTensao"></canvas></div></div>
                    <div class="chart-card"><div class="chart-container"><canvas id="graficoPotenciaAcelerador"></canvas></div></div>
                    <div class="chart-card"><div class="chart-container"><canvas id="graficoTemperaturas"></canvas></div></div>
                </div>

                {{rpmDistSection}}

                {{ratioTableSection}}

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

                function renderLine(canvasId, datasets, yTitle) {
                    const ctx = document.getElementById(canvasId).getContext('2d');
                    new Chart(ctx, {
                        type: 'line',
                        data: { labels: labelsX, datasets },
                        options: {
                            ...commonOptions,
                            scales: {
                                x: {
                                    display: true,
                                    ticks: { maxTicksLimit: 10, color: '#64748b' },
                                    grid: { color: 'rgba(15, 23, 42, 0.06)' }
                                },
                                y: {
                                    display: true,
                                    title: { display: true, text: yTitle, color: '#475569' },
                                    ticks: { color: '#64748b' },
                                    grid: { color: 'rgba(15, 23, 42, 0.08)' }
                                }
                            }
                        }
                    });
                }

                renderLine('graficoRPM', [
                    { label: 'Rotação (RPM)', data: {{rpmJson}}, borderColor: '#0284c7', backgroundColor: 'rgba(2, 132, 199, 0.12)', borderWidth: 2, fill: true, pointRadius: 0 }
                ], 'RPM');

                renderLine('graficoCorrente', [
                    { label: 'Corrente Linha (A)', data: {{currJson}}, borderColor: '#e11d48', backgroundColor: 'rgba(225, 29, 72, 0.12)', borderWidth: 2, fill: true, pointRadius: 0 }
                ], 'Amperes (A)');

                renderLine('graficoTensao', [
                    { label: 'Tensão Bateria (V)', data: {{voltJson}}, borderColor: '#d97706', backgroundColor: 'rgba(217, 119, 6, 0.12)', borderWidth: 2, fill: true, pointRadius: 0 }
                ], 'Volts (V)');

                new Chart(document.getElementById('graficoPotenciaAcelerador').getContext('2d'), {
                    type: 'line',
                    data: {
                        labels: labelsX,
                        datasets: [
                            { label: 'Potência Elétrica (W)', data: {{powerJson}}, borderColor: '#059669', backgroundColor: 'rgba(5, 150, 105, 0.12)', borderWidth: 2, fill: true, pointRadius: 0, yAxisID: 'y' },
                            { label: 'Acelerador (V)', data: {{throttleJson}}, borderColor: '#6366f1', backgroundColor: 'rgba(99, 102, 241, 0.08)', borderWidth: 1.8, fill: false, pointRadius: 0, yAxisID: 'y1' }
                        ]
                    },
                    options: {
                        ...commonOptions,
                        scales: {
                            x: { display: true, ticks: { maxTicksLimit: 10, color: '#64748b' }, grid: { color: 'rgba(15, 23, 42, 0.06)' } },
                            y: { type: 'linear', position: 'left', title: { display: true, text: 'Potência (W)', color: '#059669' }, ticks: { color: '#64748b' }, grid: { color: 'rgba(15, 23, 42, 0.08)' } },
                            y1: { type: 'linear', position: 'right', min: 0, max: 5, title: { display: true, text: 'Acelerador (V)', color: '#6366f1' }, ticks: { color: '#64748b' }, grid: { drawOnChartArea: false } }
                        }
                    }
                });

                renderLine('graficoTemperaturas', [
                    { label: 'Motor (°C)', data: {{motorTempJson}}, borderColor: '#d97706', backgroundColor: 'rgba(217, 119, 6, 0.08)', borderWidth: 2, fill: false, pointRadius: 0 },
                    { label: 'Controladora MOSFET (°C)', data: {{mosTempJson}}, borderColor: '#0284c7', backgroundColor: 'rgba(2, 132, 199, 0.08)', borderWidth: 2, fill: false, pointRadius: 0 }
                ], 'Temperatura (°C)');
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

    private static string BuildParametersHtml(ControllerParameters? p)
    {
        if (p is null) return string.Empty;

        return $"""
                <h3>Calibração da Controladora na Sessão</h3>
                <div class="metrics-grid">
                    <div class="metric-box">
                        <div class="metric-title">Limites Linha / Fase</div>
                        <div class="metric-value" style="font-size:17px;">{p.MaxLineCurrA.ToString("F0", CultureInfo.InvariantCulture)} A / {p.MaxPhaseCurrA.ToString("F0", CultureInfo.InvariantCulture)} A</div>
                        <div class="metric-sub">Regen {p.StopBackCurrA}–{p.MaxBackCurrA} A</div>
                    </div>
                    <div class="metric-box">
                        <div class="metric-title">Motor e Rotação</div>
                        <div class="metric-value" style="font-size:17px;">{p.PolePairs} polos · {p.MaxSpeedRpm} RPM</div>
                        <div class="metric-sub">Tensão nom. {p.RatedVoltageV.ToString("F0", CultureInfo.InvariantCulture)} V · Offset {p.PhaseOffsetDeg.ToString("F1", CultureInfo.InvariantCulture)}°</div>
                    </div>
                    <div class="metric-box">
                        <div class="metric-title">PID de Corrente</div>
                        <div class="metric-value" style="font-size:17px;">KI {p.StartKi}/{p.MidKi}/{p.MaxKi} · KP {p.StartKp}/{p.MidKp}/{p.MaxKp}</div>
                        <div class="metric-sub">WeakA {p.WeakA} · Resp. {p.ThrottleResponse}</div>
                    </div>
                    <div class="metric-box">
                        <div class="metric-title">Identificação Flash</div>
                        <div class="metric-value" style="font-size:17px;">FW {EscapeHtmlText(p.SoftwareVersion)} · HW {EscapeHtmlText(p.HardwareVersion)}</div>
                        <div class="metric-sub">Corte subtensão {p.LowVolProtectV.ToString("F1", CultureInfo.InvariantCulture)} V</div>
                    </div>
                </div>
        """;
    }

    private static string BuildRpmDistributionHtml(IReadOnlyList<TelemetrySnapshot> all)
    {
        var bands = new (string Label, int Min, int Max)[]
        {
            ("Parado (0 RPM)", int.MinValue, 0),
            ("Baixa (1 – 1.500 RPM)", 1, 1500),
            ("Média (1.501 – 3.000 RPM)", 1501, 3000),
            ("Cruzeiro / Alta (3.001 – 4.500 RPM)", 3001, 4500),
            ("Regime Máximo (> 4.500 RPM)", 4501, int.MaxValue)
        };

        var sb = new StringBuilder();
        sb.AppendLine("<h3>Distribuição por Faixa de Rotação</h3>");
        sb.AppendLine("<table><thead><tr><th>Faixa RPM</th><th>Amostras</th><th>Tempo (%)</th><th>Corrente Média (A)</th><th>Potência Média (W)</th></tr></thead><tbody>");
        foreach (var b in bands)
        {
            var subset = all.Where(s => s.Rpm >= b.Min && s.Rpm <= b.Max).ToList();
            double pct = all.Count > 0 ? 100.0 * subset.Count / all.Count : 0.0;
            double avgI = subset.Count > 0 ? subset.Average(s => s.CurrentA) : 0.0;
            double avgP = subset.Count > 0 ? subset.Average(s => s.PowerW) : 0.0;
            sb.AppendLine(string.Create(
                CultureInfo.InvariantCulture,
                $"<tr><td>{b.Label}</td><td class=\"num\">{subset.Count}</td><td class=\"num\">{pct:F1}%</td><td class=\"num\">{avgI:F1} A</td><td class=\"num\">{avgP:F0} W</td></tr>"));
        }
        sb.AppendLine("</tbody></table>");
        return sb.ToString();
    }

    private static string BuildRatioTableHtml(ControllerParameters? p)
    {
        if (p is null) return string.Empty;

        var sb = new StringBuilder();
        sb.AppendLine("<h3>Mapa Ratio / Regeneração por RPM (20 pontos)</h3>");
        sb.AppendLine("<table><thead><tr><th>Faixa RPM</th><th>Ratio (%)</th><th>Regen (%)</th><th>Faixa RPM</th><th>Ratio (%)</th><th>Regen (%)</th></tr></thead><tbody>");
        for (int i = 0; i < 10; i++)
        {
            string l1 = ControllerParameters.RpmLabels[i];
            int r1 = p.RatioTable.TryGetValue(l1, out var rv1) ? rv1 : 100;
            int n1 = p.NRatioTable.TryGetValue($"n{i}", out var nv1) ? nv1 : 0;

            int j = i + 10;
            string l2 = ControllerParameters.RpmLabels[j];
            int r2 = p.RatioTable.TryGetValue(l2, out var rv2) ? rv2 : 100;
            int n2 = p.NRatioTable.TryGetValue($"n{j}", out var nv2) ? nv2 : 0;

            sb.AppendLine($"<tr><td>{l1}</td><td class=\"num\">{r1}%</td><td class=\"num\">{n1}%</td><td>{l2}</td><td class=\"num\">{r2}%</td><td class=\"num\">{n2}%</td></tr>");
        }
        sb.AppendLine("</tbody></table>");
        return sb.ToString();
    }

    private static string FormatElapsed(TimeSpan elapsed)
    {
        if (elapsed < TimeSpan.Zero) elapsed = TimeSpan.Zero;
        return elapsed.TotalHours >= 1
            ? elapsed.ToString(@"hh\:mm\:ss", CultureInfo.InvariantCulture)
            : elapsed.ToString(@"mm\:ss", CultureInfo.InvariantCulture);
    }

    private static string EscapeHtmlText(string value) =>
        value.Replace("&", "&amp;")
             .Replace("<", "&lt;")
             .Replace(">", "&gt;")
             .Replace("\"", "&quot;")
             .Replace("'", "&#39;");

    private static List<TelemetrySnapshot> DownsampleMinMax(IReadOnlyList<TelemetrySnapshot> source, int maxPoints)
    {
        if (source.Count <= maxPoints)
            return source.ToList();

        int buckets = Math.Max(1, maxPoints / 2);
        var indices = new SortedSet<int> { 0, source.Count - 1 };

        for (int b = 0; b < buckets; b++)
        {
            int start = (int)((long)b * source.Count / buckets);
            int end = (int)((long)(b + 1) * source.Count / buckets);
            if (end <= start) continue;

            int minVIdx = start;
            int maxIIdx = start;
            for (int i = start + 1; i < end; i++)
            {
                if (source[i].VoltageV < source[minVIdx].VoltageV) minVIdx = i;
                if (Math.Abs(source[i].CurrentA) > Math.Abs(source[maxIIdx].CurrentA)) maxIIdx = i;
            }

            indices.Add(minVIdx);
            indices.Add(maxIIdx);
        }

        var result = new List<TelemetrySnapshot>(indices.Count);
        foreach (int idx in indices)
            result.Add(source[idx]);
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
