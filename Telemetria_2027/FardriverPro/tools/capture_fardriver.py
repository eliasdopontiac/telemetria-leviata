"""
Ferramenta de captura e inspeção somente-leitura para a Fase 0 do Fardriver Pro.

- Conecta na porta COM @ 19200 bps 8N1.
- Envia APENAS o keep-alive legado (AA 13 EC 07 01 F1 F8 07) a cada 1 s.
- NUNCA envia SysCmd 0x06 ou qualquer comando de escrita na flash.
- Salva o stream bruto (.bin) e gera um resumo de diagnóstico (.summary.txt)
  para validar BUG-04, BUG-05, BUG-06, BUG-07 e BUG-12.
"""

from __future__ import annotations

import argparse
import os
import struct
import sys
import time
from collections import Counter

import serial
import serial.tools.list_ports

KEEP_ALIVE = bytes([0xAA, 0x13, 0xEC, 0x07, 0x01, 0xF1, 0xF8, 0x07])

CRC_TABLE_LO = [
    0, 192, 193, 1, 195, 3, 2, 194, 198, 6, 7, 199, 5, 197, 196, 4,
    204, 12, 13, 205, 15, 207, 206, 14, 10, 202, 203, 11, 201, 9, 8, 200,
    216, 24, 25, 217, 27, 219, 218, 26, 30, 222, 223, 31, 221, 29, 28, 220,
    20, 212, 213, 21, 215, 23, 22, 214, 210, 18, 19, 211, 17, 209, 208, 16,
    240, 48, 49, 241, 51, 243, 242, 50, 54, 246, 247, 55, 245, 53, 52, 244,
    60, 252, 253, 61, 255, 63, 62, 254, 250, 58, 59, 251, 57, 249, 248, 56,
    40, 232, 233, 41, 235, 43, 42, 234, 238, 46, 47, 239, 45, 237, 236, 44,
    228, 36, 37, 229, 39, 231, 230, 38, 34, 226, 227, 35, 225, 33, 32, 224,
    160, 96, 97, 161, 99, 163, 162, 98, 102, 166, 167, 103, 165, 101, 100, 164,
    108, 172, 173, 109, 175, 111, 110, 174, 170, 106, 107, 171, 105, 169, 168, 104,
    120, 184, 185, 121, 187, 123, 122, 186, 190, 126, 127, 191, 125, 189, 188, 124,
    180, 116, 117, 181, 119, 183, 182, 118, 114, 178, 179, 115, 177, 113, 112, 176,
    80, 144, 145, 81, 147, 83, 82, 146, 150, 86, 87, 151, 85, 149, 148, 84,
    156, 92, 93, 157, 95, 159, 158, 94, 90, 154, 155, 91, 153, 89, 88, 152,
    136, 72, 73, 137, 75, 139, 138, 74, 78, 142, 143, 79, 141, 77, 76, 140,
    68, 132, 133, 69, 135, 71, 70, 134, 130, 66, 67, 131, 65, 129, 128, 64,
]

CRC_TABLE_HI = [
    0, 193, 129, 64, 1, 192, 128, 65, 1, 192, 128, 65, 0, 193, 129, 64,
    1, 192, 128, 65, 0, 193, 129, 64, 0, 193, 129, 64, 1, 192, 128, 65,
    1, 192, 128, 65, 0, 193, 129, 64, 0, 193, 129, 64, 1, 192, 128, 65,
    0, 193, 129, 64, 1, 192, 128, 65, 1, 192, 128, 65, 0, 193, 129, 64,
    1, 192, 128, 65, 0, 193, 129, 64, 0, 193, 129, 64, 1, 192, 128, 65,
    0, 193, 129, 64, 1, 192, 128, 65, 1, 192, 128, 65, 0, 193, 129, 64,
    0, 193, 129, 64, 1, 192, 128, 65, 1, 192, 128, 65, 0, 193, 129, 64,
    1, 192, 128, 65, 0, 193, 129, 64, 0, 193, 129, 64, 1, 192, 128, 65,
    1, 192, 128, 65, 0, 193, 129, 64, 0, 193, 129, 64, 1, 192, 128, 65,
    0, 193, 129, 64, 1, 192, 128, 65, 1, 192, 128, 65, 0, 193, 129, 64,
    0, 193, 129, 64, 1, 192, 128, 65, 1, 192, 128, 65, 0, 193, 129, 64,
    1, 192, 128, 65, 0, 193, 129, 64, 0, 193, 129, 64, 1, 192, 128, 65,
    0, 193, 129, 64, 1, 192, 128, 65, 1, 192, 128, 65, 0, 193, 129, 64,
    1, 192, 128, 65, 0, 193, 129, 64, 0, 193, 129, 64, 1, 192, 128, 65,
    1, 192, 128, 65, 0, 193, 129, 64, 0, 193, 129, 64, 1, 192, 128, 65,
    0, 193, 129, 64, 1, 192, 128, 65, 1, 192, 128, 65, 0, 193, 129, 64,
]

FLASH_READ_ADDR = [
    0xE2, 0xE8, 0xEE, 0x00, 0x06, 0x0C, 0x12,
    0xE2, 0xE8, 0xEE, 0x18, 0x1E, 0x24, 0x2A,
    0xE2, 0xE8, 0xEE, 0x30, 0x5D, 0x63, 0x69,
    0xE2, 0xE8, 0xEE, 0x7C, 0x82, 0x88, 0x8E,
    0xE2, 0xE8, 0xEE, 0x94, 0x9A, 0xA0, 0xA6,
    0xE2, 0xE8, 0xEE, 0xAC, 0xB2, 0xB8, 0xBE,
    0xE2, 0xE8, 0xEE, 0xC4, 0xCA, 0xD0,
    0xE2, 0xE8, 0xEE, 0xD6, 0xDC, 0xF4, 0xFA,
]


def check_crc(pkt: bytes) -> bool:
    a, b = 0x3C, 0x7F
    for byte in pkt[:14]:
        crc_i = a ^ byte
        a, b = b ^ CRC_TABLE_HI[crc_i], CRC_TABLE_LO[crc_i]
    return pkt[14] == a and pkt[15] == b


def analyze_bin(raw: bytes) -> str:
    counts: Counter[int] = Counter()
    samples: dict[int, list[bytes]] = {}
    idx = 0
    valid = 0
    while idx + 16 <= len(raw):
        if raw[idx] != 0xAA:
            idx += 1
            continue
        pkt = raw[idx : idx + 16]
        if check_crc(pkt):
            pkt_id = pkt[1] & 0x3F
            if pkt_id < len(FLASH_READ_ADDR):
                addr = FLASH_READ_ADDR[pkt_id]
                counts[addr] += 1
                if addr in (0x06, 0x18, 0x24, 0x2A, 0x82, 0xE2, 0xE8):
                    samples.setdefault(addr, [])
                    if len(samples[addr]) < 5:
                        samples[addr].append(pkt[2:14])
                valid += 1
            idx += 16
        else:
            idx += 1

    lines = [
        f"Total bytes: {len(raw)}",
        f"Valid CRC frames: {valid}",
        f"Unique flash addresses seen: {len(counts)} ({sorted(f'0x{a:02X}' for a in counts)})",
        "",
        "Frame counts by address:",
    ]
    for addr in sorted(counts):
        lines.append(f"  0x{addr:02X}: {counts[addr]}")

    lines.append("\nDiagnostic excerpts (up to 5 samples per key address):")
    for addr in sorted(samples):
        lines.append(f"  Addr 0x{addr:02X}:")
        for s in samples[addr]:
            lines.append(f"    {s.hex(' ').upper()}")
            if addr == 0x06:
                lines.append(
                    f"      ThrottleLow@4={s[4]/20:.2f}V  ThrottleHigh@5={s[5]/20:.2f}V  "
                    f"(Python antigo @6/7={s[6]/20:.2f}V/{s[7]/20:.2f}V)  "
                    f"cfg11l=0x{s[10]:02X} (bits4..6={(s[10]>>4)&7}, bits1..3={(s[10]>>1)&7})"
                )
            elif addr == 0x24:
                c_line = struct.unpack_from("<H", s, 4)[0] / 4.0
                lines.append(f"      Addr24+4 (CustomMaxLineCurr / Python antigo MaxPhaseCurr) = {c_line:.2f} A")
            elif addr == 0x2A:
                m_phase = struct.unpack_from("<H", s, 6)[0] / 4.0
                lines.append(f"      Addr2A+6 (fardriver.hpp MaxPhaseCurr) = {m_phase:.2f} A")
            elif addr == 0x82:
                thr_v = struct.unpack_from("<H", s, 0)[0] * 0.01
                lines.append(f"      Addr82+0 (ThrottleVoltage*0.01) = {thr_v:.2f} V")
            elif addr == 0xE8:
                volt = struct.unpack_from("<h", s, 0)[0] / 10.0
                per_mille = struct.unpack_from("<h", s, 2)[0]
                curr = struct.unpack_from("<h", s, 4)[0] / 4.0
                thr_depth = struct.unpack_from("<h", s, 10)[0]
                lines.append(f"      Volt={volt:.1f}V Curr={curr:.2f}A per_mille={per_mille} ThrottleDepth={thr_depth}")
            elif addr == 0xE2:
                rpm = abs(struct.unpack_from("<h", s, 6)[0])
                lines.append(f"      RPM={rpm} data[0]=0x{s[0]:02X} data[1]=0x{s[1]:02X} err=[0x{s[2]:02X},0x{s[3]:02X}]")
    return "\n".join(lines) + "\n"


def inspect_heb(path: str) -> None:
    with open(path, "rb") as f:
        data = f.read()
    print(f"File: {path} ({len(data)} bytes)")
    if len(data) < 96:
        print("ERRO: arquivo .heb muito pequeno.")
        return

    pole_pairs = data[36 + 4]
    max_line = struct.unpack_from("<H", data, 48 + 2)[0] / 4.0
    cfg26l = data[48 + 4]
    cfg26h = data[48 + 5]
    low_vol = struct.unpack_from("<H", data, 60 + 2)[0] / 10.0
    addr24_4 = struct.unpack_from("<H", data, 72 + 4)[0] / 4.0
    addr2a_6 = struct.unpack_from("<H", data, 84 + 6)[0] / 4.0

    print(f"  Addr12 PolePairs       : {pole_pairs}")
    print(f"  Addr18 MaxLineCurr     : {max_line:.2f} A")
    print(f"  Addr18 cfg26l / cfg26h : 0x{cfg26l:02X} / 0x{cfg26h:02X}")
    print(f"  Addr1E LowVolProtect   : {low_vol:.1f} V")
    print(f"  Addr24+4 (offset 76)   : {addr24_4:.2f} A  [Python antigo chamava de MaxPhaseCurr]")
    print(f"  Addr2A+6 (offset 90)   : {addr2a_6:.2f} A  [fardriver.hpp MaxPhaseCurr]")


def main() -> int:
    parser = argparse.ArgumentParser(description="Captura somente-leitura Fardriver (Fase 0)")
    parser.add_argument("--list", action="store_true", help="Lista portas COM disponíveis")
    parser.add_argument("--port", help="Porta serial (ex: COM3)")
    parser.add_argument("--duration", type=int, default=60, help="Duração em segundos (padrão: 60)")
    parser.add_argument("--out", default="../fixtures/telemetry_session_60s.bin", help="Arquivo .bin de saída")
    parser.add_argument("--inspect-heb", help="Inspeciona um arquivo .HEB existente")
    parser.add_argument("--analyze-bin", help="Analisa um arquivo .bin já capturado")
    args = parser.parse_args()

    if args.list:
        ports = list(serial.tools.list_ports.comports())
        if not ports:
            print("Nenhuma porta COM detectada.")
        for p in ports:
            print(f"{p.device} - {p.description}")
        return 0

    if args.inspect_heb:
        inspect_heb(args.inspect_heb)
        return 0

    if args.analyze_bin:
        with open(args.analyze_bin, "rb") as f:
            print(analyze_bin(f.read()))
        return 0

    if not args.port:
        parser.error("Informe --port COMx, --list, --inspect-heb ou --analyze-bin.")

    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    captured = bytearray()
    print(f"Conectando em {args.port} @ 19200 bps por {args.duration}s (somente leitura)...")
    with serial.Serial(args.port, 19200, timeout=0.1) as ser:
        ser.write(KEEP_ALIVE)
        start = time.monotonic()
        last_ka = start
        while time.monotonic() - start < args.duration:
            now = time.monotonic()
            if now - last_ka >= 1.0:
                ser.write(KEEP_ALIVE)
                last_ka = now
            waiting = ser.in_waiting
            if waiting > 0:
                captured.extend(ser.read(waiting))
            time.sleep(0.01)

    with open(args.out, "wb") as f:
        f.write(captured)

    summary = analyze_bin(bytes(captured))
    summary_path = os.path.splitext(args.out)[0] + ".summary.txt"
    with open(summary_path, "w", encoding="utf-8") as f:
        f.write(summary)

    print(f"Captura concluída: {args.out} ({len(captured)} bytes)")
    print(f"Resumo salvo em: {summary_path}")
    print(summary)
    return 0


if __name__ == "__main__":
    sys.exit(main())
