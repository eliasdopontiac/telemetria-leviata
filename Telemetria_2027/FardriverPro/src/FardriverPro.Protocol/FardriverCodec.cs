using System.Buffers.Binary;
using FardriverPro.Core.Models;

namespace FardriverPro.Protocol;

/// <summary>
/// Decodificador puro de blocos de 12 bytes da controladora ND72450.
/// Aplica as correções documentadas de leitura: BUG-04, BUG-05, BUG-06, BUG-10 e BUG-12.
/// </summary>
public static class FardriverCodec
{
    public static int DecodeError(ReadOnlySpan<byte> data)
    {
        foreach (var (byteIndex, mask, code) in FardriverRegisters.ErrorBitRules)
        {
            if (data.Length > byteIndex && (data[byteIndex] & mask) != 0)
                return code;
        }
        return 0;
    }

    public static (TelemetrySnapshot Telemetry, ControllerParameters Parameters) DecodeBlock(
        byte address,
        ReadOnlySpan<byte> data,
        TelemetrySnapshot currentTelemetry,
        ControllerParameters currentParameters,
        DateTimeOffset? timestampUtc = null)
    {
        if (data.Length < 12)
            return (currentTelemetry, currentParameters);

        var ts = timestampUtc ?? DateTimeOffset.UtcNow;
        var t = currentTelemetry;
        var p = currentParameters;

        switch (address)
        {
            case 0xE8:
            {
                double volt = BinaryPrimitives.ReadInt16LittleEndian(data.Slice(0, 2)) / 10.0;
                double curr = BinaryPrimitives.ReadInt16LittleEndian(data.Slice(4, 2)) / 4.0;
                t = t with
                {
                    TimestampUtc = ts,
                    VoltageV = volt,
                    CurrentA = curr,
                    PowerW = Math.Round(volt * curr, 1)
                };
                break;
            }

            case 0xE2:
            {
                int rawRpm = Math.Abs((int)BinaryPrimitives.ReadInt16LittleEndian(data.Slice(6, 2)));
                int rpm = rawRpm < 20 ? 0 : rawRpm;
                int err = DecodeError(data);

                long unkE6 = BinaryPrimitives.ReadInt16LittleEndian(data.Slice(8, 2));
                long unkE7 = BinaryPrimitives.ReadInt16LittleEndian(data.Slice(10, 2));
                long coeff = p.TorqueCoeff > 0 ? p.TorqueCoeff : 8192;
                long torqueRaw = ((unkE6 * unkE6 + unkE7 * unkE7) << 9) / coeff;

                // BUG-05: data[0..1] são bitflags de movimento e Hall; não ler Throttle daqui.
                t = t with
                {
                    TimestampUtc = ts,
                    Rpm = rpm,
                    Forward = (data[0] & 0x01) != 0,
                    Reverse = (data[0] & 0x02) != 0,
                    Motion = (data[0] & 0x20) != 0,
                    HallA = (data[1] & 0x01) != 0,
                    HallB = (data[1] & 0x02) != 0,
                    HallC = (data[1] & 0x04) != 0,
                    Brake = (data[3] & 0x80) != 0,
                    ErrorCode = err,
                    ErrorDescription = FardriverErrorCatalog.GetDescription(err),
                    TorqueNm = Math.Round(torqueRaw / 10.0, 1)
                };
                break;
            }

            case 0xF4:
            {
                int motorTemp = BinaryPrimitives.ReadInt16LittleEndian(data.Slice(0, 2));
                int soc = data[3];
                t = t with
                {
                    TimestampUtc = ts,
                    MotorTempC = motorTemp is > -20 and < 200 ? motorTemp : t.MotorTempC,
                    BatterySocPct = soc <= 100 ? soc : t.BatterySocPct
                };
                break;
            }

            case 0xD6:
            {
                int mosTemp = BinaryPrimitives.ReadInt16LittleEndian(data.Slice(10, 2));
                if (mosTemp is > -20 and < 150)
                {
                    t = t with { TimestampUtc = ts, MosfetTempC = mosTemp };
                }
                break;
            }

            case 0xBE:
            {
                ushort coeff = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(10, 2));
                if (coeff is >= 256 and <= 16384)
                {
                    p = p with { TorqueCoeff = coeff, HasAnyData = true };
                }
                break;
            }

            case 0x0C:
            {
                double phaseOff = BinaryPrimitives.ReadInt16LittleEndian(data.Slice(0, 2)) / 10.0;
                if (phaseOff is >= -360.0 and <= 360.0)
                    t = t with { TimestampUtc = ts, PhaseOffsetDeg = phaseOff };

                p = p with
                {
                    PhaseOffsetDeg = phaseOff is >= -360.0 and <= 360.0 ? phaseOff : p.PhaseOffsetDeg,
                    ZeroBattCoeff = BinaryPrimitives.ReadInt16LittleEndian(data.Slice(2, 2)),
                    FullBattCoeff = BinaryPrimitives.ReadInt16LittleEndian(data.Slice(4, 2)),
                    StartKi = data[6],
                    MidKi = data[7],
                    MaxKi = data[8],
                    StartKp = data[9],
                    MidKp = data[10],
                    MaxKp = data[11],
                    HasAnyData = true
                };
                break;
            }

            case 0x12:
            {
                p = p with
                {
                    PolePairs = data[4],
                    RawUnk14High = data[5],
                    MaxSpeedRpm = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(6, 2)),
                    RatedPowerW = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(8, 2)),
                    RatedVoltageV = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(10, 2)) / 10.0,
                    HasAnyData = true
                };
                break;
            }

            case 0x18:
            {
                byte cfg26l = data[4];
                p = p with
                {
                    RatedSpeedRpm = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(0, 2)),
                    MaxLineCurrA = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(2, 2)) / 4.0,
                    FollowConfig = cfg26l & 0x03,
                    ThrottleResponse = (cfg26l >> 2) & 0x03,
                    WeakA = (cfg26l >> 4) & 0x03,
                    RawCfg26Low = cfg26l,
                    RawCfg26High = data[5],
                    HasAnyData = true
                };
                break;
            }

            case 0x06:
            {
                byte cfg11l = data[10];
                p = p with
                {
                    // BUG-12 corrigido: ThrottleLow/High estão nos bytes 4 e 5 (6 e 7 são FAIF)
                    ThrottleLowV = data[4] / 20.0,
                    ThrottleHighV = data[5] / 20.0,
                    BrakeConfig = cfg11l & 0x0F,
                    // BUG-06 corrigido: TempSensor ocupa bits 4..6 de cfg11l
                    TempSensor = (cfg11l >> 4) & 0x07,
                    Direction = (data[11] >> 7) & 0x01,
                    HasAnyData = true
                };
                break;
            }

            case 0x1E:
            {
                p = p with
                {
                    LowVolProtectV = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(2, 2)) / 10.0,
                    HasAnyData = true
                };
                break;
            }

            case 0x24:
            {
                // BUG-04 corrigido: Addr24+4 é CustomMaxLineCurr; MaxPhaseCurr real vem de Addr2A+6
                p = p with
                {
                    CustomMaxLineCurrA = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(4, 2)) / 4.0,
                    CustomMaxPhaseCurrA = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(6, 2)) / 4.0,
                    BackSpeedRpm = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(8, 2)),
                    LowSpeedRpm = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(10, 2)),
                    HasAnyData = true
                };
                break;
            }

            case 0x2A:
            {
                p = p with
                {
                    MaxPhaseCurrA = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(6, 2)) / 4.0,
                    HasAnyData = true
                };
                break;
            }

            case 0x30:
            {
                p = p with
                {
                    StopBackCurrA = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(0, 2)),
                    MaxBackCurrA = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(2, 2)),
                    HasAnyData = true
                };
                break;
            }

            case 0x82:
            {
                // BUG-05: ThrottleVoltage (* 0.01) conforme fardriver.hpp:572 (a confirmar na Fase 0)
                double thrV = Math.Round(BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(0, 2)) * 0.01, 2);
                if (thrV <= 6.0)
                    t = t with { TimestampUtc = ts, ThrottleV = thrV };

                p = p with
                {
                    MotorTempProtectC = data[4],
                    MotorTempRestoreC = data[5],
                    MosTempProtectC = data[6],
                    MosTempRestoreC = data[7],
                    HardwareVersion = data[9] is >= 32 and <= 126 ? ((char)data[9]).ToString() : "?",
                    SoftwareVersion = data[10] is >= 32 and <= 126 ? ((char)data[10]).ToString() : "?",
                    HasAnyData = true
                };
                break;
            }

            case 0x88:
            {
                var rt = p.RatioTable.ToBuilder();
                for (int i = 0; i < 12; i++)
                    rt[ControllerParameters.RpmLabels[i]] = data[i];
                p = p with { RatioTable = rt.ToImmutable(), HasAnyData = true };
                break;
            }

            case 0x8E:
            {
                var rt = p.RatioTable.ToBuilder();
                var nrt = p.NRatioTable.ToBuilder();
                for (int i = 0; i < 8; i++)
                    rt[ControllerParameters.RpmLabels[12 + i]] = data[i];
                for (int i = 0; i < 4; i++)
                    nrt[$"n{i}"] = unchecked((sbyte)data[8 + i]);
                p = p with { RatioTable = rt.ToImmutable(), NRatioTable = nrt.ToImmutable(), HasAnyData = true };
                break;
            }

            case 0x94:
            {
                var nrt = p.NRatioTable.ToBuilder();
                for (int i = 0; i < 12; i++)
                    nrt[$"n{4 + i}"] = unchecked((sbyte)data[i]);
                p = p with { NRatioTable = nrt.ToImmutable(), HasAnyData = true };
                break;
            }

            case 0x9A:
            {
                var nrt = p.NRatioTable.ToBuilder();
                for (int i = 0; i < 4; i++)
                    nrt[$"n{16 + i}"] = unchecked((sbyte)data[i]);
                p = p with
                {
                    NRatioTable = nrt.ToImmutable(),
                    An = data[4] & 0x0F,
                    Lm = data[5] & 0x1F,
                    HasAnyData = true
                };
                break;
            }
        }

        return (t, p);
    }
}
