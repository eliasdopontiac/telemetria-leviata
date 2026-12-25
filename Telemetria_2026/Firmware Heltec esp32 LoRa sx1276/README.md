# 🧠 Hub Central Heltec V3 (Sender)

O [firmware do hub](Firmware_LoRa_Central_Hub.ino) roda na **Heltec WiFi LoRa 32 V3** e agrega os dados de propulsão, navegação e geração solar.

## 🛠️ Aquisição de Sensores (Matrizes)

O hub lê três fontes de dados por serial.

1. **Fardriver (UART2, RX41/TX42, 19200 bps).** Envia keep-alive e decodifica dados de propulsão e falhas.
2. **GPS (SoftwareSerial, RX7/TX6, 9600 bps).** Captura posição, velocidade, proa, HDOP, satélites e hora GPS.
3. **Victron MPPT (UART1, RX45/TX46, 19200 bps).** Usa VE.Direct para obter a tensão da bateria e dados de geração solar.

## 📡 Transmissão Dual-Radio

- **LoRa para terra.** O SX1262 transmite a estrutura binária em **915 MHz, SF12 e 125 kHz**, aproximadamente a cada 5 segundos.
- **ESP-NOW para a LilyGO.** Envia a mesma estrutura a cada **1 segundo**, com temporizador independente. A LilyGO converte os dados em JSON e publica via MQTT pela rede celular.

## ⚠️ Notas de Hardware (Heltec V3)

- O firmware inicializa a placa e o rádio com a biblioteca `heltec_unofficial`.
- O OLED do hub usa SDA 17, SCL 18 e reset 21.
