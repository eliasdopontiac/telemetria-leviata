# 📡 Estação Base — Sistema de Telemetria Leviatã 2026

Este diretório contém **duas gerações** do sistema de telemetria da estação base em terra.

---

## 🌐 Versão Web — Node.js + React (PRODUÇÃO ATUAL)

Localização: [`estação base web/`](estação%20base%20web/)

O sistema de produção atual para uso em pista. Interface web acessível de qualquer dispositivo na rede local.

### Como usar
1. Prepare as dependências e o build conforme o [guia da estação web](estação%20base%20web/README.md#ambiente-de-desenvolvimento) ou use um pacote portátil já preparado.
2. Abra a pasta `estação base web/` e execute `START_TELEMETRIA.bat`.
3. O painel abrirá em `http://localhost:3001`.

### Portabilidade
O pacote portátil para Windows reúne o Node.js, as dependências do backend e o build do painel. Quando tiver esse pacote, extraia a pasta inteira antes de executar o `.bat`.

### Arquitetura
```
[Rádio LoRa ESP32] ──USB── [backend-node/server.js]
                                    │
                             SQLite (telemetria.db)
                                    │
                             Socket.IO (WebSocket)
                                    │
                         [frontend-react/ Dashboard]
```

### Conexão com o barco
- **Serial Server** (recomendado para pista): Backend lê a USB e salva no banco de dados.
- **USB Direto / Web Serial**: Browser lê a USB diretamente, sem salvar no banco.

---

## Versão Python com Flet (legado)

O painel anterior usa Flet e grava telemetria em `telemetria_solar.csv`. Para executá-lo, instale as dependências no ambiente Python e rode `python main.py` a partir desta pasta.

```powershell
python -m pip install flet flet-charts flet-map paho-mqtt pyserial
python main.py
```

Para gerar `dist/Telemetria_Leviata_2026.exe`, instale o PyInstaller no mesmo ambiente e execute `pyinstaller Telemetria_Leviata_2026.spec`.

---

## 📟 Firmware da Estação Base LoRa

Localização: [`LoRa Base/Firmware_Base_LoRa.ino`](LoRa%20Base/Firmware_Base_LoRa.ino)

Código C++ para o ESP32 que fica na tenda da equipe recebendo os pacotes LoRa do barco e retransmitindo via USB Serial para o backend Node.js.

---

## 🔧 Simulador (Desenvolvimento)

Localização: [`estação base web/simulador_esp32_serial.ino`](estação%20base%20web/simulador_esp32_serial.ino)

Carregue este código em qualquer ESP32 para simular os pacotes LoRa do barco durante testes de mesa. Gera dados de telemetria realistas a 1Hz.

**Comandos de teste via Serial Monitor:**
- `FAULT:4` → Simula superaquecimento do motor (>85°C)
- `FAULT:1` → Simula sobretensão na bateria
- `CLEAR` → Limpa todas as falhas simuladas
