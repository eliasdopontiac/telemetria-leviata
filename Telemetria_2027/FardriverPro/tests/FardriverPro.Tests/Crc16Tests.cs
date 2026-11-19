using FardriverPro.Protocol;

namespace FardriverPro.Tests;

public sealed class Crc16Tests
{
    [Fact]
    public void LegacyKeepAlivePacket_MatchesExpectedBytes()
    {
        byte[] payload = [0x13, 0xEC, 0x07, 0x01, 0xF1];
        var (cs, notCs) = Crc16.ComputeLegacyChecksum(payload);

        Assert.Equal(0xF8, cs);
        Assert.Equal(0x07, notCs);
        Assert.Equal(new byte[] { 0xAA, 0x13, 0xEC, 0x07, 0x01, 0xF1, 0xF8, 0x07 }, Crc16.KeepAlivePacket);
    }

    [Fact]
    public void VerifyTelemetryFrame_DetectsValidAndCorruptedFrames()
    {
        byte[] frame = new byte[16];
        frame[0] = 0xAA;
        frame[1] = 0x80; // flag=2, id=0 -> 0xE2
        frame[2] = 0x25;
        frame[8] = 0xDC;
        frame[9] = 0x05; // 1500 RPM

        var (crcA, crcB) = Crc16.ComputeCrc16(frame.AsSpan(0, 14));
        frame[14] = crcA;
        frame[15] = crcB;

        Assert.True(Crc16.VerifyTelemetryFrame(frame));

        frame[8] ^= 0x01; // flip 1 bit
        Assert.False(Crc16.VerifyTelemetryFrame(frame));
    }
}
