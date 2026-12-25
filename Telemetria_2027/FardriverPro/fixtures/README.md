# Fixtures Binárias — Fardriver Pro (Fase 0)

Esta pasta é reservada para as capturas reais da controladora **Fardriver ND72450** que servirão de referência para validar a decodificação e a geração de frames. As capturas de bancada ainda estão pendentes.

## Arquivos esperados na Fase 0

1. `telemetry_session_60s.bin` — Dump serial bruto (~60 s @ 19200 bps 8N1) cobrindo:
   - Motor parado (0% acelerador)
   - Aceleração progressiva (0% -> 100%)
   - Acionamento de freio / regeneração
2. `sample_backup_a.heb` e `sample_backup_b.heb` — 2 ou 3 arquivos `.HEB` reais exportados da controladora (preferencialmente dois com alteração conhecida de `MaxLineCurr` e `MaxPhaseCurr` para confirmar `BUG-04`).
3. `tx_frames_reference.json` — Registro hexadecimal dos pacotes TX capturados em bancada para confirmar:
   - **BUG-02:** `byte1` aceito na escrita de parâmetro (`0x46` vs `0xC6`)
   - **BUG-05:** Registrador que reflete o acelerador (`Addr82` bytes `0..1` vs `AddrE8`)
   - **BUG-06:** Valor real de `TempSensor` em `Addr06` byte `10`
   - **BUG-07:** Confirmação de que o keep-alive (`AA 13 EC 07 01 F1 F8 07`) já cicla os 55 blocos de flash sem `SysCmd 0x06`
   - **BUG-12:** Valores reais de `ThrottleLow`/`ThrottleHigh` em `Addr06` bytes `4..5`

## Captura somente leitura

Execute em `Telemetria_2027/FardriverPro/`, com Python e PySerial no mesmo ambiente. Use a porta indicada por `--list` no lugar de `COMx`.

```powershell
python -m pip install pyserial
python .\tools\capture_fardriver.py --list
python .\tools\capture_fardriver.py --port COMx --duration 60 --out .\fixtures\telemetry_session_60s.bin
```

Para inspecionar os blocos de um backup `.HEB` real:

```powershell
python .\tools\capture_fardriver.py --inspect-heb .\fixtures\sample_backup_a.heb
```
