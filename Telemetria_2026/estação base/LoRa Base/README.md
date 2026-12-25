# 📡 Estação Base LoRa (Receptor)

O [firmware receptor](Firmware_Base_LoRa.ino) roda em uma **TTGO ou Heltec V2 com ESP32 e rádio SX1276**. A placa fica em terra e se conecta ao computador por USB.

## 🛠️ O que este firmware faz?

1. Recebe em **915 MHz, SF12 e largura de banda de 125 kHz**. O hub embarcado envia um pacote aproximadamente a cada 5 segundos.
2. Confere se o tamanho recebido corresponde a `struct_telemetry` e se o primeiro byte é `0xAA`.
3. Converte os dados em uma linha JSON com os grupos `solar`, `bateria`, `prop`, `nav` e `sinal`. O grupo `sinal` inclui o contador de pacotes e o RSSI.

## Integração com a estação web

Abra a [estação base web](../estação%20base%20web/README.md), selecione **Serial Server** e conecte à porta COM da placa em **115200 bps**. O backend Node.js recebe o JSON e o painel exibe os dados. Durante uma sessão, a telemetria é registrada no SQLite.

O monitor serial também mostra o tamanho da estrutura na inicialização e os primeiros bytes dos pacotes recebidos.
