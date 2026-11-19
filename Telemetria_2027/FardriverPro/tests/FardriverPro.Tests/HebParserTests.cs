using System.Buffers.Binary;
using FardriverPro.Core.Heb;
using FardriverPro.Core.Models;

namespace FardriverPro.Tests;

public sealed class HebParserTests
{
    [Fact]
    public void ParseAndSave_UsesRealAddr2AOffsetAndPreservesCfg26NeighborBits()
    {
        byte[] heb = new byte[312];

        // Addr06 (offset 12)
        heb[12 + 4] = 16;   // 0.80 V
        heb[12 + 5] = 80;   // 4.00 V
        heb[12 + 10] = 0x31; // TempSensor = 3

        // Addr12 (offset 36)
        heb[36 + 4] = 5;    // PolePairs
        heb[36 + 5] = 0x59;

        // Addr18 (offset 48)
        BinaryPrimitives.WriteUInt16LittleEndian(heb.AsSpan(48 + 2, 2), 400); // MaxLineCurr = 100 A
        // cfg26l: FollowConfig=2 (0b10), ThrottleResponse=1 (0b01 << 2 = 0x04), WeakA=2 (0b10 << 4 = 0x20), RXD=1 (0b01 << 6 = 0x40) => 0x66
        heb[48 + 4] = 0x66;

        // Addr24 (offset 72) - CustomMaxLineCurr
        BinaryPrimitives.WriteUInt16LittleEndian(heb.AsSpan(72 + 4, 2), 360); // 90 A

        // Addr2A (offset 84) - MaxPhaseCurr real (BUG-04)
        BinaryPrimitives.WriteUInt16LittleEndian(heb.AsSpan(84 + 6, 2), 1400); // 350 A

        var parsed = HebParser.Parse(heb);
        Assert.Equal(5, parsed.PolePairs);
        Assert.Equal(100.0, parsed.MaxLineCurrA, 2);
        Assert.Equal(350.0, parsed.MaxPhaseCurrA, 2);
        Assert.Equal(90.0, parsed.CustomMaxLineCurrA, 2);
        Assert.Equal(3, parsed.TempSensor);
        Assert.Equal(2, parsed.FollowConfig);
        Assert.Equal(1, parsed.ThrottleResponse);
        Assert.Equal(2, parsed.WeakA);

        var tempDir = Path.Combine(Path.GetTempPath(), $"fd_heb_{Guid.NewGuid():N}");
        Directory.CreateDirectory(tempDir);
        try
        {
            var templatePath = Path.Combine(tempDir, "template.heb");
            var outPath = Path.Combine(tempDir, "edited.heb");
            File.WriteAllBytes(templatePath, heb);

            var modified = parsed with
            {
                PolePairs = 8,
                MaxLineCurrA = 125.0,
                MaxPhaseCurrA = 420.0,
                ThrottleResponse = 2,
                WeakA = 3
            };
            HebParser.SaveFile(templatePath, outPath, modified);

            byte[] outBytes = File.ReadAllBytes(outPath);
            // Preserva FollowConfig (0b10) e RXD (0b01 << 6 = 0x40) => 0x42 | (2<<2) | (3<<4) = 0x7A
            Assert.Equal(0x7A, outBytes[48 + 4]);
            // Não altera CustomMaxLineCurr em 72+4
            Assert.Equal((ushort)360, BinaryPrimitives.ReadUInt16LittleEndian(outBytes.AsSpan(72 + 4, 2)));

            var reparsed = HebParser.ParseFile(outPath);
            Assert.Equal(8, reparsed.PolePairs);
            Assert.Equal(125.0, reparsed.MaxLineCurrA, 2);
            Assert.Equal(420.0, reparsed.MaxPhaseCurrA, 2);
            Assert.Equal(2, reparsed.ThrottleResponse);
            Assert.Equal(3, reparsed.WeakA);
            Assert.Equal(2, reparsed.FollowConfig);
        }
        finally
        {
            Directory.Delete(tempDir, recursive: true);
        }
    }
}
