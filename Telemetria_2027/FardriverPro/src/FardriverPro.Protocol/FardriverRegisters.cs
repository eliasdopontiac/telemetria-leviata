namespace FardriverPro.Protocol;

public static class FardriverRegisters
{
    public const byte SyncByte = 0xAA;
    public const int FrameSizeBytes = 16;

    /// <summary>
    /// Mapeamento packet_id (0x00..0x36) -> endereço base da flash (55 entradas).
    /// </summary>
    public static ReadOnlySpan<byte> FlashReadAddr =>
    [
        0xE2, 0xE8, 0xEE, 0x00, 0x06, 0x0C, 0x12,
        0xE2, 0xE8, 0xEE, 0x18, 0x1E, 0x24, 0x2A,
        0xE2, 0xE8, 0xEE, 0x30, 0x5D, 0x63, 0x69,
        0xE2, 0xE8, 0xEE, 0x7C, 0x82, 0x88, 0x8E,
        0xE2, 0xE8, 0xEE, 0x94, 0x9A, 0xA0, 0xA6,
        0xE2, 0xE8, 0xEE, 0xAC, 0xB2, 0xB8, 0xBE,
        0xE2, 0xE8, 0xEE, 0xC4, 0xCA, 0xD0,
        0xE2, 0xE8, 0xEE, 0xD6, 0xDC, 0xF4, 0xFA
    ];

    // Word addresses para escrita direta (fardriver.hpp)
    public const byte WriteMaxLineCurr = 0x19;
    public const byte WriteMaxPhaseCurr = 0x2D;
    public const byte WriteStopBackCurr = 0x30;
    public const byte WriteMaxBackCurr = 0x31;
    public const byte WritePolePairs = 0x14;
    public const byte WriteCfg26 = 0x1A;
    public const byte WriteSysCmd = 0xA0;

    public static readonly (int ByteIndex, byte Mask, int ErrorCode)[] ErrorBitRules =
    [
        (2, 0x01, 1),   // motor_hall_error
        (2, 0x02, 2),   // throttle_error
        (2, 0x08, 3),   // phase_current_surge_protect
        (2, 0x04, 4),   // current_protect_restart
        (2, 0x10, 5),   // voltage_protect
        (2, 0x20, 6),   // alarm_protect (BUG-10 corrigido)
        (2, 0x40, 7),   // motor_temp_protect
        (2, 0x80, 8),   // controller_temp_protect
        (3, 0x01, 9),   // phase_current_overflow
        (3, 0x02, 10),  // phase_zero_error
        (3, 0x04, 11),  // phase_short_circuit
        (3, 0x08, 12),  // line_current_zero_error
        (3, 0x10, 13),  // mosfet_high_side_error
        (3, 0x20, 14),  // mosfet_low_side_error
        (3, 0x40, 15)   // moe_current_protect
    ];
}
