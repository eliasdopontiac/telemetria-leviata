using System.Buffers.Binary;
using FardriverPro.Core.Heb;
using FardriverPro.Core.Models;
using FardriverPro.Core.Simulator;
using FardriverPro.Core.Storage;
using FardriverPro.Protocol;

namespace FardriverPro.Tests;

public sealed class ReplayAndDiffTests
{
    [Fact]
    public void SessionReplayReader_LoadsCsvFromSessionCsvRecorder()
    {
        var tempDir = Path.Combine(Path.GetTempPath(), $"fd_replay_{Guid.NewGuid():N}");
        Directory.CreateDirectory(tempDir);
        try
        {
            string csvPath;
            var sim = new SyntheticTelemetrySource();
            using (var rec = new SessionCsvRecorder(tempDir, "sessao_teste.csv"))
            {
                csvPath = rec.FilePath;
                for (int i = 0; i < 15; i++)
                {
                    var snap = sim.NextSnapshot();
                    if (i == 7)
                        snap = snap with { ErrorCode = 5, ErrorDescription = FardriverErrorCatalog.GetDescription(5) };
                    rec.RecordSample(snap, ConnectionState.ConnectedLive);
                }
            }

            var session = SessionReplayReader.LoadCsvFile(csvPath);
            Assert.Equal(15, session.Samples.Count);
            Assert.Single(session.Errors);
            Assert.Equal(5, session.Errors[0].Code);
        }
        finally
        {
            Directory.Delete(tempDir, recursive: true);
        }
    }

    [Fact]
    public void RawSessionDumpReader_DecodesBinaryCaptureIntoReplaySessionAndParameters()
    {
        var dE2 = new byte[12];
        BinaryPrimitives.WriteUInt16LittleEndian(dE2.AsSpan(6, 2), 3450);

        var dE8 = new byte[12];
        BinaryPrimitives.WriteUInt16LittleEndian(dE8.AsSpan(0, 2), 518); // 51.8 V
        BinaryPrimitives.WriteInt16LittleEndian(dE8.AsSpan(4, 2), 240);  // 60.0 A

        var d18 = new byte[12];
        BinaryPrimitives.WriteUInt16LittleEndian(d18.AsSpan(2, 2), 130 * 4); // 130 A

        var raw = new List<byte>();
        raw.AddRange([0x00, 0xFF, 0x11]); // ruído antes do sync
        raw.AddRange(VirtualFardriverPort.BuildRxFrame(0x0A, d18));
        raw.AddRange(VirtualFardriverPort.BuildRxFrame(0x00, dE2));
        raw.AddRange(VirtualFardriverPort.BuildRxFrame(0x01, dE8));

        var session = RawSessionDumpReader.ParseRawBytes(raw.ToArray(), "captura.bin");
        Assert.Equal(2, session.Samples.Count);
        Assert.Equal(3450, session.Samples[^1].Rpm);
        Assert.Equal(51.8, session.Samples[^1].VoltageV, 1);
        Assert.Equal(60.0, session.Samples[^1].CurrentA, 1);
        Assert.NotNull(session.Parameters);
        Assert.Equal(130.0, session.Parameters!.MaxLineCurrA, 1);
    }

    [Fact]
    public void HebDiffer_And_ExtendedHebSave_RoundTripFullTablesAndDetectDiffs()
    {
        var tempDir = Path.Combine(Path.GetTempPath(), $"fd_diff_{Guid.NewGuid():N}");
        Directory.CreateDirectory(tempDir);
        try
        {
            string basePath = Path.Combine(tempDir, "base.heb");
            string editedPath = Path.Combine(tempDir, "edited.heb");

            var template = new byte[276];
            template[48 + 4] = 0x81; // FollowConfig=1 + RXD=2
            template[36 + 4] = 4;    // PolePairs=4
            File.WriteAllBytes(basePath, template);

            var baseline = HebParser.ParseFile(basePath);
            var ratioB = baseline.RatioTable.SetItem("3000", 85);
            var regenB = baseline.NRatioTable.SetItem("n6", -15);
            var modified = baseline with
            {
                MaxLineCurrA = 135.0,
                MaxPhaseCurrA = 340.0,
                StopBackCurrA = 25,
                MaxBackCurrA = 45,
                StartKp = 55,
                RatioTable = ratioB,
                NRatioTable = regenB
            };

            HebParser.SaveFile(basePath, editedPath, modified);
            var reloaded = HebParser.ParseFile(editedPath);

            Assert.Equal(135.0, reloaded.MaxLineCurrA, 1);
            Assert.Equal(340.0, reloaded.MaxPhaseCurrA, 1);
            Assert.Equal(25, reloaded.StopBackCurrA);
            Assert.Equal(45, reloaded.MaxBackCurrA);
            Assert.Equal(55, reloaded.StartKp);
            Assert.Equal(85, reloaded.RatioTable["3000"]);
            Assert.Equal(-15, reloaded.NRatioTable["n6"]);

            var diffs = HebDiffer.Compare(baseline, reloaded);
            Assert.Contains(diffs, d => d.ParameterName.Contains("Linha"));
            Assert.Contains(diffs, d => d.ParameterName.Contains("Fase"));
            Assert.Contains(diffs, d => d.ParameterName.Contains("Ratio [3000 RPM]"));
            Assert.Contains(diffs, d => d.ParameterName.Contains("Regen [3000 RPM]"));
        }
        finally
        {
            Directory.Delete(tempDir, recursive: true);
        }
    }
}
