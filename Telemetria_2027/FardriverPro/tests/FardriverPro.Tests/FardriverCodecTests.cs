using System.Buffers.Binary;
using FardriverPro.Core.Models;
using FardriverPro.Protocol;

namespace FardriverPro.Tests;

public sealed class FardriverCodecTests
{
    [Fact]
    public void Decode0xE8_ComputesVoltageCurrentAndPower_IncludingRegen()
    {
        var data = new byte[12];
        BinaryPrimitives.WriteInt16LittleEndian(data.AsSpan(0, 2), 524);  // 52.4 V
        BinaryPrimitives.WriteInt16LittleEndian(data.AsSpan(4, 2), -100); // -25.0 A regen

        var (t, _) = FardriverCodec.DecodeBlock(0xE8, data, TelemetrySnapshot.Empty, ControllerParameters.Empty);

        Assert.Equal(52.4, t.VoltageV, 2);
        Assert.Equal(-25.0, t.CurrentA, 2);
        Assert.Equal(-1310.0, t.PowerW, 1);
    }

    [Fact]
    public void Decode0xE2_PreservesThrottleAndReadsFlagsErrorAndAlarmProtectBit()
    {
        var initialT = TelemetrySnapshot.Empty with { ThrottleV = 2.45 };
        var data = new byte[12];
        data[0] = 0x21; // forward (0x01) + motion (0x20)
        data[1] = 0x05; // Hall A (0x01) + Hall C (0x04)
        data[2] = 0x20; // alarm_protect (BUG-10 -> código 6)
        data[3] = 0x80; // brake
        BinaryPrimitives.WriteInt16LittleEndian(data.AsSpan(6, 2), 2500);

        var (t, _) = FardriverCodec.DecodeBlock(0xE2, data, initialT, ControllerParameters.Empty);

        Assert.Equal(2500, t.Rpm);
        Assert.True(t.Forward);
        Assert.False(t.Reverse);
        Assert.True(t.Motion);
        Assert.True(t.HallA);
        Assert.False(t.HallB);
        Assert.True(t.HallC);
        Assert.True(t.Brake);
        Assert.Equal(6, t.ErrorCode);
        // BUG-05: bitflags de data[0..1] (0x0521 = 1313) NÃO devem sobrescrever ThrottleV
        Assert.Equal(2.45, t.ThrottleV, 2);
    }

    [Fact]
    public void Decode0x06_FixesThrottleThresholdsAndTempSensorBits()
    {
        var data = new byte[12];
        data[4] = 17;   // ThrottleLow = 0.85 V (BUG-12)
        data[5] = 84;   // ThrottleHigh = 4.20 V (BUG-12)
        data[6] = 0xFF; // FAIF (era lido errado pelo Python)
        data[7] = 0x7F;
        // cfg11l: BrakeConfig=4 (bits 0..3) | TempSensor=3 KTY84-130 (bits 4..6 -> 0x30)
        data[10] = 0x34;
        data[11] = 0x80; // Direction = 1

        var (_, p) = FardriverCodec.DecodeBlock(0x06, data, TelemetrySnapshot.Empty, ControllerParameters.Empty);

        Assert.Equal(0.85, p.ThrottleLowV, 2);
        Assert.Equal(4.20, p.ThrottleHighV, 2);
        Assert.Equal(4, p.BrakeConfig);
        Assert.Equal(3, p.TempSensor);
        Assert.Equal(1, p.Direction);
    }

    [Fact]
    public void Decode0x24And0x2A_SeparatesCustomMaxLineFromRealMaxPhase()
    {
        var d24 = new byte[12];
        BinaryPrimitives.WriteUInt16LittleEndian(d24.AsSpan(4, 2), 400); // CustomMaxLineCurr = 100 A
        var d2A = new byte[12];
        BinaryPrimitives.WriteUInt16LittleEndian(d2A.AsSpan(6, 2), 1200); // MaxPhaseCurr = 300 A (BUG-04)

        var (_, p1) = FardriverCodec.DecodeBlock(0x24, d24, TelemetrySnapshot.Empty, ControllerParameters.Empty);
        var (_, p2) = FardriverCodec.DecodeBlock(0x2A, d2A, TelemetrySnapshot.Empty, p1);

        Assert.Equal(100.0, p2.CustomMaxLineCurrA, 2);
        Assert.Equal(300.0, p2.MaxPhaseCurrA, 2);
    }

    [Fact]
    public void DecodeRatioTables_PopulatesAll20Entries()
    {
        var d88 = Enumerable.Range(10, 12).Select(x => (byte)x).ToArray();
        var d8E = new byte[] { 80, 81, 82, 83, 84, 85, 86, 87, unchecked((byte)(sbyte)-10), unchecked((byte)(sbyte)-11), unchecked((byte)(sbyte)-12), unchecked((byte)(sbyte)-13) };
        var d94 = Enumerable.Range(1, 12).Select(x => unchecked((byte)(sbyte)(-20 - x))).ToArray();
        var d9A = new byte[] { unchecked((byte)(sbyte)-40), unchecked((byte)(sbyte)-41), unchecked((byte)(sbyte)-42), unchecked((byte)(sbyte)-43), 0x03, 0x05, 0, 0, 0, 0, 0, 0 };

        var p = ControllerParameters.Empty;
        (_, p) = FardriverCodec.DecodeBlock(0x88, d88, TelemetrySnapshot.Empty, p);
        (_, p) = FardriverCodec.DecodeBlock(0x8E, d8E, TelemetrySnapshot.Empty, p);
        (_, p) = FardriverCodec.DecodeBlock(0x94, d94, TelemetrySnapshot.Empty, p);
        (_, p) = FardriverCodec.DecodeBlock(0x9A, d9A, TelemetrySnapshot.Empty, p);

        Assert.Equal(20, p.RatioTable.Count);
        Assert.Equal(20, p.NRatioTable.Count);
        Assert.Equal(85, p.RatioTable["8500"]);
        Assert.Equal(86, p.RatioTable["9000"]);
        Assert.Equal(87, p.RatioTable["max"]);
        Assert.Equal(-42, p.NRatioTable["n18"]);
        Assert.Equal(-43, p.NRatioTable["n19"]);
        Assert.Equal(3, p.An);
        Assert.Equal(5, p.Lm);
    }
}
