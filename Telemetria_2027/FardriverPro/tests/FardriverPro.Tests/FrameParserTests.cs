using FardriverPro.Protocol;

namespace FardriverPro.Tests;

public sealed class FrameParserTests
{
    internal static byte[] BuildTelemetryFrame(byte packetId, ReadOnlySpan<byte> data12)
    {
        var frame = new byte[16];
        frame[0] = 0xAA;
        frame[1] = (byte)(0x80 | (packetId & 0x3F));
        data12[..12].CopyTo(frame.AsSpan(2, 12));
        var (a, b) = Crc16.ComputeCrc16(frame.AsSpan(0, 14));
        frame[14] = a;
        frame[15] = b;
        return frame;
    }

    [Fact]
    public void PushBytes_ResynchronizesAfterNoiseAndChunking()
    {
        var data = new byte[12];
        data[6] = 0xB8;
        data[7] = 0x0B; // 3000 RPM
        var validFrame = BuildTelemetryFrame(0x00, data); // id=0 -> 0xE2

        // Ruído inicial incluindo um falso 0xAA seguido de frame válido fragmentado
        byte[] stream = [0x12, 0xAA, 0x99, 0x01, .. validFrame];

        var parser = new FardriverFrameParser();
        var extracted = new List<ParsedFrame>();

        foreach (byte b in stream)
            extracted.AddRange(parser.PushBytes([b]));

        var single = Assert.Single(extracted);
        Assert.Equal(0xE2, single.Address);
        Assert.Equal(data, single.Data12);
        Assert.Equal(0, parser.BufferedBytes);
    }
}
