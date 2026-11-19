namespace FardriverPro.Protocol;

public readonly record struct ParsedFrame(byte Header, byte Address, byte[] Data12);

/// <summary>
/// Extrai e ressincroniza frames de 16 bytes (0xAA + header + 12 bytes + CRC16) a partir de um fluxo contínuo.
/// </summary>
public sealed class FardriverFrameParser
{
    private readonly List<byte> _buffer = new(512);

    public int BufferedBytes => _buffer.Count;

    public void Reset() => _buffer.Clear();

    public IReadOnlyList<ParsedFrame> PushBytes(ReadOnlySpan<byte> incoming)
    {
        if (incoming.IsEmpty)
            return [];

        foreach (byte b in incoming)
            _buffer.Add(b);

        var frames = new List<ParsedFrame>();
        int cursor = 0;

        while (cursor + FardriverRegisters.FrameSizeBytes <= _buffer.Count)
        {
            if (_buffer[cursor] != FardriverRegisters.SyncByte)
            {
                cursor++;
                continue;
            }

            Span<byte> candidate = stackalloc byte[FardriverRegisters.FrameSizeBytes];
            for (int i = 0; i < FardriverRegisters.FrameSizeBytes; i++)
                candidate[i] = _buffer[cursor + i];

            if (!Crc16.VerifyTelemetryFrame(candidate))
            {
                cursor++;
                continue;
            }

            byte header = candidate[1];
            int pktId = header & 0x3F;
            if (pktId < FardriverRegisters.FlashReadAddr.Length)
            {
                byte addr = FardriverRegisters.FlashReadAddr[pktId];
                byte[] data12 = candidate.Slice(2, 12).ToArray();
                frames.Add(new ParsedFrame(header, addr, data12));
            }

            cursor += FardriverRegisters.FrameSizeBytes;
        }

        if (cursor > 0)
            _buffer.RemoveRange(0, cursor);

        // Proteção contra crescimento ilimitado caso chegue apenas lixo sem sync
        if (_buffer.Count > 4096)
            _buffer.RemoveRange(0, _buffer.Count - 15);

        return frames;
    }
}
