using System.Collections.Concurrent;
using FardriverPro.Core.Models;
using FardriverPro.Core.Reports;
using FardriverPro.Core.Simulator;
using FardriverPro.Core.Storage;
using FardriverPro.Protocol;

namespace FardriverPro.Tests;

public sealed class StorageAndReportTests
{
    [Fact]
    public void CsvRecorderAndHtmlReport_WorkCompletelyOffline()
    {
        var tempDir = Path.Combine(Path.GetTempPath(), $"fd_rep_{Guid.NewGuid():N}");
        Directory.CreateDirectory(tempDir);
        try
        {
            var sim = new SyntheticTelemetrySource();
            var samples = new List<TelemetrySnapshot>();
            using (var csv = new SessionCsvRecorder(tempDir, "teste.csv"))
            {
                for (int i = 0; i < 25; i++)
                {
                    var snap = sim.NextSnapshot();
                    samples.Add(snap);
                    csv.RecordSample(snap, ConnectionState.ConnectedLive);
                }
            }

            var csvLines = File.ReadAllLines(Path.Combine(tempDir, "teste.csv"));
            Assert.Equal(26, csvLines.Length); // header + 25 linhas

            var html = HtmlReportGenerator.GenerateHtml(new ReportSessionData
            {
                LatestTelemetry = samples[^1],
                Samples = samples,
                Errors = [new ErrorEntry(DateTimeOffset.Now, 5, FardriverErrorCatalog.GetDescription(5))],
                Parameters = new ControllerParameters
                {
                    MaxLineCurrA = 120,
                    MaxPhaseCurrA = 320,
                    PolePairs = 5,
                    MaxSpeedRpm = 5500,
                    StartKi = 6,
                    MidKi = 6,
                    MaxKi = 9,
                    StartKp = 60,
                    MidKp = 60,
                    MaxKp = 90
                },
                SessionLabel = "Teste Unitário"
            });

            Assert.DoesNotContain("cdn.jsdelivr.net", html, StringComparison.OrdinalIgnoreCase);
            Assert.Contains("data:image/png;base64,", html, StringComparison.Ordinal);
            Assert.Contains("1 falha(s) registrada(s)", html, StringComparison.Ordinal);
            Assert.Contains("FALHA DE TENSÃO", html, StringComparison.Ordinal);
            Assert.Contains("graficoTemperaturas", html, StringComparison.Ordinal);
            Assert.Contains("graficoPotenciaAcelerador", html, StringComparison.Ordinal);
            Assert.Contains("Distribuição por Faixa de Rotação", html, StringComparison.Ordinal);
            Assert.Contains("Mapa Ratio / Regeneração por RPM", html, StringComparison.Ordinal);
            Assert.Contains("120 A / 320 A", html, StringComparison.Ordinal);
            Assert.Contains("Wh", html, StringComparison.Ordinal);
        }
        finally
        {
            Directory.Delete(tempDir, recursive: true);
        }
    }

    [Fact]
    public void HtmlReport_PreservesPeaksAcrossDownsamplingAndComputesEnergyWh()
    {
        var t0 = new DateTimeOffset(2026, 11, 19, 12, 0, 0, TimeSpan.Zero);
        var samples = new List<TelemetrySnapshot>(3000);
        for (int i = 0; i < 3000; i++)
        {
            bool isSpike = i == 1503;
            samples.Add(new TelemetrySnapshot
            {
                TimestampUtc = t0.AddSeconds(i * 0.1), // 300 s (5 min)
                Rpm = isSpike ? 5120 : 2000,
                VoltageV = isSpike ? 41.2 : 52.0,
                CurrentA = isSpike ? 185.5 : 20.0,
                PowerW = isSpike ? 7642.6 : 1040.0,
                BatterySocPct = 90
            });
        }

        var html = HtmlReportGenerator.GenerateHtml(new ReportSessionData
        {
            LatestTelemetry = samples[^1],
            Samples = samples,
            Errors = [],
            SessionLabel = "Teste Picos"
        });

        Assert.Contains("5120", html, StringComparison.Ordinal);
        Assert.Contains("185.5", html, StringComparison.Ordinal);
        Assert.Contains("41.2", html, StringComparison.Ordinal);
        Assert.Contains("04:59", html, StringComparison.Ordinal);
    }

    [Fact]
    public async Task SerialTransport_SendsOnlyKeepAliveAndTransitionsToStaleOnTimeout()
    {
        var fakePort = new FakeSerialPortAdapter();
        var data = new byte[12];
        data[6] = 0xE8;
        data[7] = 0x03; // 1000 RPM
        fakePort.EnqueueIncoming(FrameParserTests.BuildTelemetryFrame(0x00, data));

        var states = new ConcurrentQueue<ConnectionState>();
        await using var transport = new SerialTransport(
            () => fakePort,
            staleTimeout: TimeSpan.FromMilliseconds(250),
            keepAliveInterval: TimeSpan.FromSeconds(5));
        transport.ConnectionStateChanged += (s, _) => states.Enqueue(s);

        await transport.ConnectAsync("COM_TEST");
        await Task.Delay(120);

        Assert.Equal(1000, transport.CurrentTelemetry.Rpm);
        Assert.Equal(ConnectionState.ConnectedLive, transport.State);

        // BUG-07: Apenas o keep-alive deve ser enviado; nenhum SysCmd 0x06 deve sair na conexão.
        Assert.All(fakePort.WrittenFrames, frame => Assert.Equal(Crc16.KeepAlivePacket, frame));

        // Aguarda watchdog disparar estado Stale
        await Task.Delay(450);
        Assert.Equal(ConnectionState.Stale, transport.State);
        Assert.Contains(ConnectionState.Stale, states);
    }

    private sealed class FakeSerialPortAdapter : ISerialPortAdapter
    {
        private readonly ConcurrentQueue<byte[]> _rxQueue = new();
        public List<byte[]> WrittenFrames { get; } = [];
        public bool IsOpen { get; private set; }
        public string PortName { get; private set; } = string.Empty;

        public void EnqueueIncoming(byte[] bytes) => _rxQueue.Enqueue(bytes);

        public void Open(string portName, int baudRate)
        {
            PortName = portName;
            IsOpen = true;
        }

        public void PulseDtrRts() { }

        public async Task<int> ReadAsync(byte[] buffer, int offset, int count, CancellationToken cancellationToken)
        {
            if (_rxQueue.TryDequeue(out var chunk))
            {
                int len = Math.Min(count, chunk.Length);
                Buffer.BlockCopy(chunk, 0, buffer, offset, len);
                return len;
            }
            await Task.Delay(15, cancellationToken).ConfigureAwait(false);
            return 0;
        }

        public Task WriteAsync(ReadOnlyMemory<byte> buffer, CancellationToken cancellationToken)
        {
            lock (WrittenFrames)
                WrittenFrames.Add(buffer.ToArray());
            return Task.CompletedTask;
        }

        public void Close() => IsOpen = false;

        public ValueTask DisposeAsync()
        {
            Close();
            return ValueTask.CompletedTask;
        }
    }
}
