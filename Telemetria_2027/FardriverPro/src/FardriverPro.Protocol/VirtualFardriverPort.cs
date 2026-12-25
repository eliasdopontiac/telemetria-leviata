using System.Buffers.Binary;
using System.Threading.Channels;

namespace FardriverPro.Protocol;

/// <summary>
/// Controladora ND72450 virtual em memória (loopback completo RX/TX) para testes offline
/// de decodificação, escrita segura com RMW, confirmação de read-back e comandos de sistema.
/// </summary>
public sealed class VirtualFardriverPort : ISerialPortAdapter
{
    public const string VirtualPortName = "ND72450 Virtual (Loopback)";

    private readonly object _flashSync = new();
    private readonly Channel<byte[]> _rxChannel = Channel.CreateUnbounded<byte[]>();
    private readonly List<byte[]> _receivedTxFrames = [];
    private CancellationTokenSource? _streamCts;
    private Task? _streamTask;

    // Estado simulado de flash (compatível com FardriverCodec / fardriver.hpp)
    private ushort _maxLineRaw = 120 * 4;
    private ushort _maxPhaseRaw = 320 * 4;
    private ushort _stopBackCurr = 30;
    private ushort _maxBackCurr = 40;
    private byte _polePairs = 5;
    private byte _unk14High = 0x5A; // bits vizinhos preservados para validar RMW
    private byte _cfg26Low = 0x95;  // FollowConfig=1 (0x01), ThrottleResp=1 (0x04), WeakA=1 (0x10), RXD=2 (0x80)
    private byte _cfg26High = 0x3C; // SpeedPulse/GearConfig preservados para validar RMW
    private byte _lastSysCmd;
    private double _simPhase;
    private bool _isOpen;

    public bool IsOpen => _isOpen;
    public string PortName { get; private set; } = string.Empty;

    public IReadOnlyList<byte[]> ReceivedTxFrames
    {
        get { lock (_flashSync) return _receivedTxFrames.ToArray(); }
    }

    public byte LastSysCmd
    {
        get { lock (_flashSync) return _lastSysCmd; }
    }

    public void Open(string portName, int baudRate)
    {
        PortName = portName;
        _isOpen = true;
        _streamCts = new CancellationTokenSource();
        var token = _streamCts.Token;

        // Publica bloco inicial completo de flash imediatamente para habilitar RMW
        EnqueueFlashBurst();

        _streamTask = Task.Run(() => StreamLoopAsync(token), token);
    }

    public void PulseDtrRts() { }

    public void Close()
    {
        _isOpen = false;
        _rxChannel.Writer.TryComplete();
    }

    public async Task<int> ReadAsync(byte[] buffer, int offset, int count, CancellationToken cancellationToken)
    {
        if (!_isOpen) return 0;

        byte[] chunk = await _rxChannel.Reader.ReadAsync(cancellationToken).ConfigureAwait(false);
        int toCopy = Math.Min(count, chunk.Length);
        Buffer.BlockCopy(chunk, 0, buffer, offset, toCopy);
        return toCopy;
    }

    public Task WriteAsync(ReadOnlyMemory<byte> buffer, CancellationToken cancellationToken)
    {
        if (!_isOpen) return Task.CompletedTask;

        byte[] copy = buffer.ToArray();
        lock (_flashSync)
            _receivedTxFrames.Add(copy);

        TryProcessWriteCommand(copy);
        return Task.CompletedTask;
    }

    private void TryProcessWriteCommand(ReadOnlySpan<byte> frame)
    {
        if (frame.Length != 8 || frame[0] != FardriverRegisters.SyncByte)
            return;

        // Ignora keep-alive legado (AA 13 EC ...)
        if (frame[1] == 0x13 && frame[2] == 0xEC)
            return;

        // Valida header de escrita (0xC6 ou 0x46) e CRC16
        if ((frame[1] != 0xC6 && frame[1] != 0x46) || frame[2] != frame[3])
            return;

        var (crcA, crcB) = Crc16.ComputeCrc16(frame[..6]);
        if (frame[6] != crcA || frame[7] != crcB)
            return;

        byte addr = frame[2];
        byte d0 = frame[4];
        byte d1 = frame[5];

        lock (_flashSync)
        {
            switch (addr)
            {
                case FardriverRegisters.WriteMaxLineCurr:
                    _maxLineRaw = BinaryPrimitives.ReadUInt16LittleEndian(frame.Slice(4, 2));
                    break;
                case FardriverRegisters.WriteMaxPhaseCurr:
                    _maxPhaseRaw = BinaryPrimitives.ReadUInt16LittleEndian(frame.Slice(4, 2));
                    break;
                case FardriverRegisters.WriteStopBackCurr:
                    _stopBackCurr = BinaryPrimitives.ReadUInt16LittleEndian(frame.Slice(4, 2));
                    break;
                case FardriverRegisters.WriteMaxBackCurr:
                    _maxBackCurr = BinaryPrimitives.ReadUInt16LittleEndian(frame.Slice(4, 2));
                    break;
                case FardriverRegisters.WritePolePairs:
                    _polePairs = d0;
                    _unk14High = d1;
                    break;
                case FardriverRegisters.WriteCfg26:
                    _cfg26Low = d0;
                    _cfg26High = d1;
                    break;
                case FardriverRegisters.WriteSysCmd when d0 == 0x88:
                    _lastSysCmd = d1;
                    if (d1 == 0x08) // Factory Reset simulado
                    {
                        _maxLineRaw = 80 * 4;
                        _maxPhaseRaw = 250 * 4;
                        _stopBackCurr = 30;
                        _maxBackCurr = 38;
                        _polePairs = 4;
                    }
                    break;
            }
        }

        // Envia read-back imediato dos blocos da flash alterados
        EnqueueFlashBurst();
    }

    private async Task StreamLoopAsync(CancellationToken token)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMilliseconds(100));
        int tick = 0;
        try
        {
            while (await timer.WaitForNextTickAsync(token).ConfigureAwait(false))
            {
                EnqueueTelemetryTick();
                tick++;
                if (tick % 20 == 0)
                    EnqueueFlashBurst();
            }
        }
        catch (OperationCanceledException)
        {
            // Encerramento normal
        }
    }

    private void EnqueueTelemetryTick()
    {
        _simPhase += 0.14;
        double wave = Math.Max(0.0, Math.Sin(_simPhase));
        ushort rpm = (ushort)Math.Round(wave * 4100.0);
        short currRaw = (short)Math.Round((wave * 95.0 - 4.0) * 4.0);
        ushort voltRaw = (ushort)Math.Round((53.8 - wave * 2.6) * 10.0);
        short motorTemp = (short)Math.Round(38 + wave * 18);
        short mosTemp = (short)Math.Round(33 + wave * 14);
        byte soc = (byte)Math.Clamp(94 - (int)(wave * 10), 20, 100);
        ushort throttleRaw = (ushort)Math.Round((0.85 + wave * 3.1) * 100.0);

        byte hallBits = (byte)(((int)(_simPhase * 5) % 6) switch
        {
            0 => 0b001,
            1 => 0b011,
            2 => 0b010,
            3 => 0b110,
            4 => 0b100,
            _ => 0b101
        });
        byte flags0 = (byte)((rpm > 20 ? 0x04 : 0x00) | (rpm > 0 ? 0x10 : 0x00) | (hallBits << 5));

        // 0xE2 (pktId 0x00)
        var dE2 = new byte[12];
        dE2[0] = flags0;
        BinaryPrimitives.WriteUInt16LittleEndian(dE2.AsSpan(6, 2), rpm);
        BinaryPrimitives.WriteInt16LittleEndian(dE2.AsSpan(8, 2), (short)(currRaw * 2));

        // 0xE8 (pktId 0x01)
        var dE8 = new byte[12];
        BinaryPrimitives.WriteUInt16LittleEndian(dE8.AsSpan(0, 2), voltRaw);
        BinaryPrimitives.WriteInt16LittleEndian(dE8.AsSpan(4, 2), currRaw);

        // 0xF4 (pktId 0x35)
        var dF4 = new byte[12];
        BinaryPrimitives.WriteInt16LittleEndian(dF4.AsSpan(0, 2), motorTemp);
        dF4[4] = soc;

        // 0xD6 (pktId 0x33)
        var dD6 = new byte[12];
        BinaryPrimitives.WriteInt16LittleEndian(dD6.AsSpan(10, 2), mosTemp);

        // 0x82 (pktId 0x19) — ThrottleVoltage + versões + proteções térmicas
        var d82 = new byte[12];
        BinaryPrimitives.WriteUInt16LittleEndian(d82.AsSpan(0, 2), throttleRaw);
        d82[4] = 120; d82[5] = 100; d82[6] = 95; d82[7] = 80;
        d82[9] = (byte)'V'; d82[10] = (byte)'7';

        var batch = new byte[16 * 5];
        BuildRxFrame(0x00, dE2).CopyTo(batch, 0);
        BuildRxFrame(0x01, dE8).CopyTo(batch, 16);
        BuildRxFrame(0x35, dF4).CopyTo(batch, 32);
        BuildRxFrame(0x33, dD6).CopyTo(batch, 48);
        BuildRxFrame(0x19, d82).CopyTo(batch, 64);

        _rxChannel.Writer.TryWrite(batch);
    }

    private void EnqueueFlashBurst()
    {
        byte polePairs, unk14High, cfg26Low, cfg26High;
        ushort maxLineRaw, maxPhaseRaw, stopBack, maxBack;

        lock (_flashSync)
        {
            polePairs = _polePairs;
            unk14High = _unk14High;
            cfg26Low = _cfg26Low;
            cfg26High = _cfg26High;
            maxLineRaw = _maxLineRaw;
            maxPhaseRaw = _maxPhaseRaw;
            stopBack = _stopBackCurr;
            maxBack = _maxBackCurr;
        }

        // 0x06 (pktId 0x04)
        var d06 = new byte[12];
        d06[4] = 17; // 0.85 V
        d06[5] = 84; // 4.20 V
        d06[10] = (byte)(3 << 4); // KTY84-130

        // 0x0C (pktId 0x05)
        var d0C = new byte[12];
        BinaryPrimitives.WriteInt16LittleEndian(d0C.AsSpan(0, 2), 1200); // 120.0 deg
        d0C[6] = 6; d0C[7] = 6; d0C[8] = 9;
        d0C[9] = 60; d0C[10] = 60; d0C[11] = 90;

        // 0x12 (pktId 0x06)
        var d12 = new byte[12];
        d12[4] = polePairs;
        d12[5] = unk14High;
        BinaryPrimitives.WriteUInt16LittleEndian(d12.AsSpan(6, 2), 5500);
        BinaryPrimitives.WriteUInt16LittleEndian(d12.AsSpan(8, 2), 4000);
        BinaryPrimitives.WriteUInt16LittleEndian(d12.AsSpan(10, 2), 480);

        // 0x18 (pktId 0x0A)
        var d18 = new byte[12];
        BinaryPrimitives.WriteUInt16LittleEndian(d18.AsSpan(0, 2), 4200);
        BinaryPrimitives.WriteUInt16LittleEndian(d18.AsSpan(2, 2), maxLineRaw);
        d18[4] = cfg26Low;
        d18[5] = cfg26High;

        // 0x1E (pktId 0x0B)
        var d1E = new byte[12];
        BinaryPrimitives.WriteUInt16LittleEndian(d1E.AsSpan(2, 2), 420);

        // 0x2A (pktId 0x0D)
        var d2A = new byte[12];
        BinaryPrimitives.WriteUInt16LittleEndian(d2A.AsSpan(6, 2), maxPhaseRaw);

        // 0x30 (pktId 0x11)
        var d30 = new byte[12];
        BinaryPrimitives.WriteUInt16LittleEndian(d30.AsSpan(0, 2), stopBack);
        BinaryPrimitives.WriteUInt16LittleEndian(d30.AsSpan(2, 2), maxBack);

        // 0x88 (pktId 0x1A) e 0x8E (pktId 0x1B) — Ratio 20 pts
        var d88 = new byte[12];
        var d8E = new byte[12];
        for (int i = 0; i < 12; i++) d88[i] = (byte)(100 - i * 2);
        for (int i = 0; i < 8; i++) d8E[i] = (byte)(76 - i * 4);

        var frames = new[]
        {
            BuildRxFrame(0x04, d06),
            BuildRxFrame(0x05, d0C),
            BuildRxFrame(0x06, d12),
            BuildRxFrame(0x0A, d18),
            BuildRxFrame(0x0B, d1E),
            BuildRxFrame(0x0D, d2A),
            BuildRxFrame(0x11, d30),
            BuildRxFrame(0x1A, d88),
            BuildRxFrame(0x1B, d8E)
        };

        var batch = new byte[frames.Length * 16];
        for (int i = 0; i < frames.Length; i++)
            frames[i].CopyTo(batch, i * 16);

        _rxChannel.Writer.TryWrite(batch);
    }

    public static byte[] BuildRxFrame(byte packetId, ReadOnlySpan<byte> data12)
    {
        var frame = new byte[16];
        frame[0] = FardriverRegisters.SyncByte;
        frame[1] = (byte)(0x80 | (packetId & 0x3F));
        data12[..12].CopyTo(frame.AsSpan(2, 12));
        var (a, b) = Crc16.ComputeCrc16(frame.AsSpan(0, 14));
        frame[14] = a;
        frame[15] = b;
        return frame;
    }

    public async ValueTask DisposeAsync()
    {
        _isOpen = false;
        _rxChannel.Writer.TryComplete();
        if (_streamCts is not null)
        {
            await _streamCts.CancelAsync().ConfigureAwait(false);
            _streamCts.Dispose();
            _streamCts = null;
        }
        if (_streamTask is not null)
        {
            try { await _streamTask.WaitAsync(TimeSpan.FromSeconds(1)).ConfigureAwait(false); }
            catch { /* cancelamento normal */ }
            _streamTask = null;
        }
    }
}
