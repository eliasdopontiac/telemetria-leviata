using System.Buffers.Binary;
using System.Collections.Immutable;
using FardriverPro.Core.Models;

namespace FardriverPro.Core.Heb;

/// <summary>
/// Lê e atualiza arquivos de backup binário (.HEB) da controladora Fardriver.
/// </summary>
public static class HebParser
{
    public const int MinimumLengthBytes = 96;

    // Offsets dos blocos de 12 bytes dentro do arquivo .HEB (conforme fardriver.hpp:105-132)
    private const int OffsetAddr06 = 12; // Bloco 1
    private const int OffsetAddr0C = 24; // Bloco 2
    private const int OffsetAddr12 = 36; // Bloco 3
    private const int OffsetAddr18 = 48; // Bloco 4
    private const int OffsetAddr1E = 60; // Bloco 5
    private const int OffsetAddr24 = 72; // Bloco 6
    private const int OffsetAddr2A = 84; // Bloco 7

    public static ControllerParameters ParseFile(string filePath)
    {
        byte[] data = File.ReadAllBytes(filePath);
        return Parse(data);
    }

    public static ControllerParameters Parse(ReadOnlySpan<byte> data)
    {
        if (data.Length < MinimumLengthBytes)
            throw new InvalidDataException($"Arquivo .HEB inválido ou muito pequeno ({data.Length} bytes; mínimo {MinimumLengthBytes}).");

        // Bloco 1 (Addr06 - offset 12)
        double throttleLow = data[OffsetAddr06 + 4] / 20.0;
        double throttleHigh = data[OffsetAddr06 + 5] / 20.0;
        byte cfg11l = data[OffsetAddr06 + 10];
        int brakeConfig = cfg11l & 0x0F;
        int tempSensor = (cfg11l >> 4) & 0x07; // BUG-06 corrigido
        int direction = (data[OffsetAddr06 + 11] >> 7) & 0x01;

        // Bloco 2 (Addr0C - offset 24)
        double phaseOffset = BinaryPrimitives.ReadInt16LittleEndian(data.Slice(OffsetAddr0C, 2)) / 10.0;
        int zeroBatt = BinaryPrimitives.ReadInt16LittleEndian(data.Slice(OffsetAddr0C + 2, 2));
        int fullBatt = BinaryPrimitives.ReadInt16LittleEndian(data.Slice(OffsetAddr0C + 4, 2));
        int startKi = data[OffsetAddr0C + 6];
        int midKi = data[OffsetAddr0C + 7];
        int maxKi = data[OffsetAddr0C + 8];
        int startKp = data[OffsetAddr0C + 9];
        int midKp = data[OffsetAddr0C + 10];
        int maxKp = data[OffsetAddr0C + 11];

        // Bloco 3 (Addr12 - offset 36)
        int polePairs = data[OffsetAddr12 + 4];
        byte unk14High = data[OffsetAddr12 + 5];
        int maxSpeed = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(OffsetAddr12 + 6, 2));
        int ratedPower = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(OffsetAddr12 + 8, 2));
        double ratedVoltage = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(OffsetAddr12 + 10, 2)) / 10.0;

        // Bloco 4 (Addr18 - offset 48)
        int ratedSpeed = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(OffsetAddr18 + 0, 2));
        double maxLineCurr = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(OffsetAddr18 + 2, 2)) / 4.0;
        byte cfg26l = data[OffsetAddr18 + 4];
        byte cfg26h = data[OffsetAddr18 + 5];
        int followConfig = cfg26l & 0x03;
        int throttleResponse = (cfg26l >> 2) & 0x03;
        int weaka = (cfg26l >> 4) & 0x03;

        // Bloco 5 (Addr1E - offset 60)
        double lowVolProtect = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(OffsetAddr1E + 2, 2)) / 10.0;

        // Bloco 6 (Addr24 - offset 72)
        double customMaxLineCurr = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(OffsetAddr24 + 4, 2)) / 4.0;
        double customMaxPhaseCurr = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(OffsetAddr24 + 6, 2)) / 4.0;
        int backSpeed = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(OffsetAddr24 + 8, 2));
        int lowSpeed = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(OffsetAddr24 + 10, 2));

        // Bloco 7 (Addr2A - offset 84) -> BUG-04 corrigido: MaxPhaseCurr real fica em Addr2A + 6
        double maxPhaseCurr = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(OffsetAddr2A + 6, 2)) / 4.0;

        // Blocos opcionais se o arquivo .HEB for completo (312+ bytes)
        int stopBackCurr = 30;
        int maxBackCurr = 38;
        if (data.Length >= 108) // Bloco 8 (Addr30 - offset 96)
        {
            stopBackCurr = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(96, 2));
            maxBackCurr = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(98, 2));
        }

        var ratioBuilder = ControllerParameters.Empty.RatioTable.ToBuilder();
        var nratioBuilder = ControllerParameters.Empty.NRatioTable.ToBuilder();
        string hw = "—";
        string sw = "—";
        int motorTempProt = 120;
        int motorTempRest = 100;
        int mosTempProt = 95;
        int mosTempRest = 80;
        int an = 0;
        int lm = 0;
        int torqueCoeff = 8192;

        // Bloco 12 (Addr82 - offset 144), Blocos 13..16 (Addr88..9A - offsets 156..204), Bloco 22 (AddrBE - offset 264)
        if (data.Length >= 156)
        {
            const int off82 = 12 * 12;
            motorTempProt = data[off82 + 4];
            motorTempRest = data[off82 + 5];
            mosTempProt = data[off82 + 6];
            mosTempRest = data[off82 + 7];
            hw = data[off82 + 9] is >= 32 and <= 126 ? ((char)data[off82 + 9]).ToString() : "?";
            sw = data[off82 + 10] is >= 32 and <= 126 ? ((char)data[off82 + 10]).ToString() : "?";
        }

        if (data.Length >= 204)
        {
            const int off88 = 13 * 12;
            const int off8E = 14 * 12;
            const int off94 = 15 * 12;
            const int off9A = 16 * 12;

            for (int i = 0; i < 12; i++)
                ratioBuilder[ControllerParameters.RpmLabels[i]] = data[off88 + i];
            for (int i = 0; i < 8; i++)
                ratioBuilder[ControllerParameters.RpmLabels[12 + i]] = data[off8E + i];

            for (int i = 0; i < 4; i++)
                nratioBuilder[$"n{i}"] = unchecked((sbyte)data[off8E + 8 + i]);
            for (int i = 0; i < 12; i++)
                nratioBuilder[$"n{4 + i}"] = unchecked((sbyte)data[off94 + i]);
            for (int i = 0; i < 4; i++)
                nratioBuilder[$"n{16 + i}"] = unchecked((sbyte)data[off9A + i]);

            an = data[off9A + 4] & 0x0F;
            lm = data[off9A + 5] & 0x1F;
        }

        if (data.Length >= 276)
        {
            const int offBE = 22 * 12;
            int tc = BinaryPrimitives.ReadUInt16LittleEndian(data.Slice(offBE + 10, 2));
            if (tc is >= 256 and <= 16384)
                torqueCoeff = tc;
        }

        return new ControllerParameters
        {
            PolePairs = polePairs,
            MaxSpeedRpm = maxSpeed,
            RatedSpeedRpm = ratedSpeed,
            RatedPowerW = ratedPower,
            RatedVoltageV = ratedVoltage,
            PhaseOffsetDeg = phaseOffset,
            Direction = direction,
            BackSpeedRpm = backSpeed,
            LowSpeedRpm = lowSpeed,
            MaxLineCurrA = maxLineCurr,
            MaxPhaseCurrA = maxPhaseCurr,
            CustomMaxLineCurrA = customMaxLineCurr,
            CustomMaxPhaseCurrA = customMaxPhaseCurr,
            StopBackCurrA = stopBackCurr,
            MaxBackCurrA = maxBackCurr,
            ThrottleLowV = throttleLow,
            ThrottleHighV = throttleHigh,
            FollowConfig = followConfig,
            ThrottleResponse = throttleResponse,
            WeakA = weaka,
            BrakeConfig = brakeConfig,
            TempSensor = tempSensor,
            LowVolProtectV = lowVolProtect,
            MotorTempProtectC = motorTempProt,
            MotorTempRestoreC = motorTempRest,
            MosTempProtectC = mosTempProt,
            MosTempRestoreC = mosTempRest,
            StartKi = startKi,
            MidKi = midKi,
            MaxKi = maxKi,
            StartKp = startKp,
            MidKp = midKp,
            MaxKp = maxKp,
            ZeroBattCoeff = zeroBatt,
            FullBattCoeff = fullBatt,
            TorqueCoeff = torqueCoeff,
            HardwareVersion = hw,
            SoftwareVersion = sw,
            An = an,
            Lm = lm,
            RatioTable = ratioBuilder.ToImmutable(),
            NRatioTable = nratioBuilder.ToImmutable(),
            RawCfg26Low = cfg26l,
            RawCfg26High = cfg26h,
            RawUnk14High = unk14High,
            HasAnyData = true
        };
    }

    public static void SaveFile(string templatePath, string outputPath, ControllerParameters parameters)
    {
        byte[] data = File.ReadAllBytes(templatePath);
        if (data.Length < MinimumLengthBytes)
            throw new InvalidDataException($"Template .HEB inválido ({data.Length} bytes).");

        // Bloco 1 (Addr06 - offset 12): ThrottleLow/High, TempSensor (preservando BrakeConfig), Direction (bit 7)
        data[OffsetAddr06 + 4] = (byte)Math.Clamp((int)Math.Round(parameters.ThrottleLowV * 20.0), 0, 255);
        data[OffsetAddr06 + 5] = (byte)Math.Clamp((int)Math.Round(parameters.ThrottleHighV * 20.0), 0, 255);
        data[OffsetAddr06 + 10] = (byte)((data[OffsetAddr06 + 10] & 0x8F) | ((parameters.TempSensor & 0x07) << 4));
        data[OffsetAddr06 + 11] = (byte)((data[OffsetAddr06 + 11] & 0x7F) | ((parameters.Direction & 0x01) << 7));

        // Bloco 2 (Addr0C - offset 24): PhaseOffset + PID
        BinaryPrimitives.WriteInt16LittleEndian(
            data.AsSpan(OffsetAddr0C, 2),
            (short)Math.Clamp((int)Math.Round(parameters.PhaseOffsetDeg * 10.0), short.MinValue, short.MaxValue));
        data[OffsetAddr0C + 6] = (byte)Math.Clamp(parameters.StartKi, 0, 255);
        data[OffsetAddr0C + 7] = (byte)Math.Clamp(parameters.MidKi, 0, 255);
        data[OffsetAddr0C + 8] = (byte)Math.Clamp(parameters.MaxKi, 0, 255);
        data[OffsetAddr0C + 9] = (byte)Math.Clamp(parameters.StartKp, 0, 255);
        data[OffsetAddr0C + 10] = (byte)Math.Clamp(parameters.MidKp, 0, 255);
        data[OffsetAddr0C + 11] = (byte)Math.Clamp(parameters.MaxKp, 0, 255);

        // Bloco 3 (Addr12 - offset 36): Pares de polos (preservando byte alto unk14b), velocidades e nominais
        data[OffsetAddr12 + 4] = (byte)Math.Clamp(parameters.PolePairs, 1, 255);
        BinaryPrimitives.WriteUInt16LittleEndian(data.AsSpan(OffsetAddr12 + 6, 2), (ushort)Math.Clamp(parameters.MaxSpeedRpm, 0, ushort.MaxValue));
        BinaryPrimitives.WriteUInt16LittleEndian(data.AsSpan(OffsetAddr12 + 8, 2), (ushort)Math.Clamp(parameters.RatedPowerW, 0, ushort.MaxValue));
        BinaryPrimitives.WriteUInt16LittleEndian(data.AsSpan(OffsetAddr12 + 10, 2), (ushort)Math.Clamp((int)Math.Round(parameters.RatedVoltageV * 10.0), 0, ushort.MaxValue));

        // Bloco 4 (Addr18 - offset 48): RatedSpeed, MaxLineCurr e cfg26l (RMW preservando FollowConfig e RXD)
        BinaryPrimitives.WriteUInt16LittleEndian(data.AsSpan(OffsetAddr18 + 0, 2), (ushort)Math.Clamp(parameters.RatedSpeedRpm, 0, ushort.MaxValue));
        ushort rawLine = (ushort)Math.Clamp((int)Math.Round(parameters.MaxLineCurrA * 4.0), 0, ushort.MaxValue);
        BinaryPrimitives.WriteUInt16LittleEndian(data.AsSpan(OffsetAddr18 + 2, 2), rawLine);

        byte oldCfg26l = data[OffsetAddr18 + 4];
        byte preserved = (byte)(oldCfg26l & 0xC3);
        byte tBits = (byte)((parameters.ThrottleResponse & 0x03) << 2);
        byte wBits = (byte)((parameters.WeakA & 0x03) << 4);
        data[OffsetAddr18 + 4] = (byte)(preserved | tBits | wBits);

        // Bloco 5 (Addr1E - offset 60): Subtensão
        BinaryPrimitives.WriteUInt16LittleEndian(data.AsSpan(OffsetAddr1E + 2, 2), (ushort)Math.Clamp((int)Math.Round(parameters.LowVolProtectV * 10.0), 0, ushort.MaxValue));

        // Bloco 7 (Addr2A - offset 84): Corrente de fase real (BUG-04 corrigido)
        ushort rawPhase = (ushort)Math.Clamp((int)Math.Round(parameters.MaxPhaseCurrA * 4.0), 0, ushort.MaxValue);
        BinaryPrimitives.WriteUInt16LittleEndian(data.AsSpan(OffsetAddr2A + 6, 2), rawPhase);

        // Bloco 8 opcional (Addr30 - offset 96): Regen Stop/Max
        if (data.Length >= 108)
        {
            BinaryPrimitives.WriteUInt16LittleEndian(data.AsSpan(96, 2), (ushort)Math.Clamp(parameters.StopBackCurrA, 0, ushort.MaxValue));
            BinaryPrimitives.WriteUInt16LittleEndian(data.AsSpan(98, 2), (ushort)Math.Clamp(parameters.MaxBackCurrA, 0, ushort.MaxValue));
        }

        // Bloco 12 opcional (Addr82 - offset 144): Proteções térmicas
        if (data.Length >= 156)
        {
            const int off82 = 12 * 12;
            data[off82 + 4] = (byte)Math.Clamp(parameters.MotorTempProtectC, 0, 255);
            data[off82 + 6] = (byte)Math.Clamp(parameters.MosTempProtectC, 0, 255);
        }

        // Blocos 13..16 opcionais (Addr88..9A): Tabelas Ratio e nRatio completas de 20 pontos
        if (data.Length >= 204)
        {
            const int off88 = 13 * 12;
            const int off8E = 14 * 12;
            const int off94 = 15 * 12;
            const int off9A = 16 * 12;

            for (int i = 0; i < 12; i++)
                if (parameters.RatioTable.TryGetValue(ControllerParameters.RpmLabels[i], out int v))
                    data[off88 + i] = (byte)Math.Clamp(v, 0, 255);
            for (int i = 0; i < 8; i++)
                if (parameters.RatioTable.TryGetValue(ControllerParameters.RpmLabels[12 + i], out int v))
                    data[off8E + i] = (byte)Math.Clamp(v, 0, 255);

            for (int i = 0; i < 4; i++)
                if (parameters.NRatioTable.TryGetValue($"n{i}", out int v))
                    data[off8E + 8 + i] = unchecked((byte)(sbyte)Math.Clamp(v, sbyte.MinValue, sbyte.MaxValue));
            for (int i = 0; i < 12; i++)
                if (parameters.NRatioTable.TryGetValue($"n{4 + i}", out int v))
                    data[off94 + i] = unchecked((byte)(sbyte)Math.Clamp(v, sbyte.MinValue, sbyte.MaxValue));
            for (int i = 0; i < 4; i++)
                if (parameters.NRatioTable.TryGetValue($"n{16 + i}", out int v))
                    data[off9A + i] = unchecked((byte)(sbyte)Math.Clamp(v, sbyte.MinValue, sbyte.MaxValue));
        }

        File.WriteAllBytes(outputPath, data);
    }
}
