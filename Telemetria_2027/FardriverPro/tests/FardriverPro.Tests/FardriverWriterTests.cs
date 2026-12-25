using FardriverPro.Core.Models;
using FardriverPro.Core.Storage;
using FardriverPro.Protocol;

namespace FardriverPro.Tests;

public sealed class FardriverWriterTests
{
    [Fact]
    public void BuildWriteWordFrame_And_BuildSysCmdFrame_MatchCppReferenceWithValidCrc16()
    {
        // fardriver_controller.hpp:21-80 -> AA (0xC0 + 6 = 0xC6) addr addr d0 d1 crcA crcB
        byte[] sysLearn = FardriverWriter.BuildSysCmdFrame(0x02);
        Assert.Equal(8, sysLearn.Length);
        Assert.Equal(0xAA, sysLearn[0]);
        Assert.Equal(0xC6, sysLearn[1]);
        Assert.Equal(0xA0, sysLearn[2]);
        Assert.Equal(0xA0, sysLearn[3]);
        Assert.Equal(0x88, sysLearn[4]);
        Assert.Equal(0x02, sysLearn[5]);
        var (a, b) = Crc16.ComputeCrc16(sysLearn.AsSpan(0, 6));
        Assert.Equal(a, sysLearn[6]);
        Assert.Equal(b, sysLearn[7]);

        // Modo legado Python (BUG-02) usa 0x46 (0x40 + 6)
        byte[] legacyLine = FardriverWriter.BuildWriteWordFrame(0x19, 0xE0, 0x01, TxWriteHeaderMode.LegacyPython0x40);
        Assert.Equal(0x46, legacyLine[1]);
        Assert.Equal(0x19, legacyLine[2]);
        Assert.Equal(0x19, legacyLine[3]);
    }

    [Fact]
    public async Task Writer_BlocksWhenLocked_OutOfRange_PhysicalHardwareGuard_OrMissingConfirmation()
    {
        var tempLog = Path.Combine(Path.GetTempPath(), $"fd_audit_{Guid.NewGuid():N}.log");
        try
        {
            var audit = new WriteAuditLogger(tempLog);
            await using var transport = new SerialTransport(
                () => new VirtualFardriverPort(),
                staleTimeout: TimeSpan.FromSeconds(5),
                keepAliveInterval: TimeSpan.FromSeconds(5));

            await transport.ConnectWithAdapterAsync(
                VirtualFardriverPort.VirtualPortName,
                () => new VirtualFardriverPort(),
                isVirtual: true);
            await Task.Delay(150);

            using var writer = new FardriverWriter(transport, audit, interCommandDelay: TimeSpan.Zero);

            var validReq = new BasicControllerWriteRequest(110, 300, 25, 35, 5, 1, 2);

            // Regra 2: bloqueado enquanto travado
            var lockedRes = await writer.WriteBasicParametersAsync(validReq);
            Assert.False(lockedRes.Succeeded);
            Assert.Contains("bloqueada", lockedRes.Message, StringComparison.OrdinalIgnoreCase);

            // Desbloqueia para testar faixa física (Regra 3)
            writer.IsWriteUnlocked = true;
            var badRange = await writer.WriteBasicParametersAsync(validReq with { MaxPhaseCurrA = 950 });
            Assert.False(badRange.Succeeded);
            Assert.Contains("faixa segura", badRange.Message, StringComparison.OrdinalIgnoreCase);

            var badRegen = await writer.WriteBasicParametersAsync(validReq with { StopBackCurrA = 50, MaxBackCurrA = 30 });
            Assert.False(badRegen.Succeeded);

            // Regra 6: comando crítico exige confirmação dupla explícita
            var noConf = await writer.FactoryResetAsync(new CriticalCommandConfirmation("FactoryReset", false, ""));
            Assert.False(noConf.Succeeded);
            Assert.Contains("confirmação dupla", noConf.Message, StringComparison.OrdinalIgnoreCase);

            // Guarda de hardware físico (pré-Fase 0): porta não-virtual bloqueada por padrão
            await transport.ConnectAsync("COM_FISICA_SIMULADA");
            await Task.Delay(120);
            var hwGuard = await writer.WriteBasicParametersAsync(validReq);
            Assert.False(hwGuard.Succeeded);
            Assert.Contains("Proteção Fase 0", hwGuard.Message, StringComparison.OrdinalIgnoreCase);

            // Regra 7: auditoria persistida em disco
            Assert.True(File.Exists(tempLog));
            string logText = await File.ReadAllTextAsync(tempLog);
            Assert.Contains("BLOCKED_LOCKED", logText);
            Assert.Contains("REJECTED_RANGE", logText);
            Assert.Contains("BLOCKED_NO_CONFIRMATION", logText);
            Assert.Contains("BLOCKED_PHASE0_HARDWARE_GUARD", logText);
        }
        finally
        {
            if (File.Exists(tempLog)) File.Delete(tempLog);
        }
    }

    [Fact]
    public async Task Writer_VirtualLoopback_PreservesRmwNeighborBits_AndReadsBackUpdatedValues()
    {
        var tempLog = Path.Combine(Path.GetTempPath(), $"fd_rmw_{Guid.NewGuid():N}.log");
        try
        {
            var audit = new WriteAuditLogger(tempLog);
            var virtualPort = new VirtualFardriverPort();
            await using var transport = new SerialTransport(
                staleTimeout: TimeSpan.FromSeconds(5),
                keepAliveInterval: TimeSpan.FromSeconds(5));

            await transport.ConnectWithAdapterAsync(
                VirtualFardriverPort.VirtualPortName,
                () => virtualPort,
                isVirtual: true);

            // Aguarda burst inicial da flash virtual
            await Task.Delay(200);
            var before = transport.CurrentParameters;
            Assert.True(before.HasAnyData);
            Assert.Equal((byte?)0x5A, before.RawUnk14High);
            Assert.Equal((byte?)0x3C, before.RawCfg26High);
            Assert.Equal(0x01, before.RawCfg26Low!.Value & 0x03); // FollowConfig original
            Assert.Equal(0x80, before.RawCfg26Low!.Value & 0xC0); // RXD original

            using var writer = new FardriverWriter(transport, audit, interCommandDelay: TimeSpan.FromMilliseconds(10))
            {
                IsWriteUnlocked = true
            };

            var req = new BasicControllerWriteRequest(
                MaxLineCurrA: 145.5,
                MaxPhaseCurrA: 360.0,
                StopBackCurrA: 28,
                MaxBackCurrA: 42,
                PolePairs: 6,
                ThrottleResponse: 2,
                WeakA: 3);

            var res = await writer.WriteBasicParametersAsync(req);
            Assert.True(res.Succeeded, res.Message);
            Assert.Equal(6, res.SentHexFrames.Count);

            // Aguarda read-back emitido pela VirtualFardriverPort
            await Task.Delay(200);
            var after = transport.CurrentParameters;

            Assert.Equal(145.5, after.MaxLineCurrA, 2);
            Assert.Equal(360.0, after.MaxPhaseCurrA, 2);
            Assert.Equal(28, after.StopBackCurrA);
            Assert.Equal(42, after.MaxBackCurrA);
            Assert.Equal(6, after.PolePairs);
            Assert.Equal(2, after.ThrottleResponse);
            Assert.Equal(3, after.WeakA);

            // RMW: bits vizinhos em 0x14 (unk14h) e 0x1A (FollowConfig, RXD, cfg26h) 100% preservados
            Assert.Equal((byte?)0x5A, after.RawUnk14High);
            Assert.Equal((byte?)0x3C, after.RawCfg26High);
            Assert.Equal(0x01, after.RawCfg26Low!.Value & 0x03);
            Assert.Equal(0x80, after.RawCfg26Low!.Value & 0xC0);

            // Testa comando crítico com dupla confirmação
            var learnRes = await writer.StartAutoLearnAsync(
                new CriticalCommandConfirmation("StartAutoLearn", true, "Eixo livre no teste loopback"));
            Assert.True(learnRes.Succeeded);
            Assert.Equal(0x02, virtualPort.LastSysCmd);

            string logText = await File.ReadAllTextAsync(tempLog);
            Assert.Contains("Cfg26_RMW", logText);
            Assert.Contains("StartAutoLearn", logText);
        }
        finally
        {
            if (File.Exists(tempLog)) File.Delete(tempLog);
        }
    }
}
