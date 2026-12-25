# Telemetria Leviatã 2027

## Projetos do ciclo

| Projeto | Finalidade | Situação |
| --- | --- | --- |
| [Site da equipe](site-equipe/README.md) | Apresentar a Leviatã UEA, o Poraquê, os setores, as conquistas e os parceiros | Em desenvolvimento, com acervo de imagens em seleção |
| [Showcase web](showcase-web/README.md) | Apresentar a engenharia e a montagem do barco de forma interativa | Protótipo do volante em React e Three.js |
| [Protótipo do volante](prototipo-volante/) | Explorar a apresentação do conjunto do volante com modelos 3D | Protótipo web independente |
| [Fardriver Pro](FardriverPro/README.md) | Diagnóstico, calibração offline e telemetria da controladora em C# e WPF | Em desenvolvimento, com validação em bancada descrita no README do projeto |
| [Estação de base web](../Telemetria_2026/esta%C3%A7%C3%A3o%20base/esta%C3%A7%C3%A3o%20base%20web/README.md) | Receber, registrar e apresentar a telemetria em terra | Implementação do ciclo 2026 e base para as próximas integrações |

## Planejamento técnico

As seções a seguir registram o plano para duas frentes específicas do ciclo 2027, o showcase de montagem e o gêmeo digital da estação de base. O plano considera a comunicação por LoRa e pelo gateway LilyGO T-SIM7000G com LTE/MQTT e inclui propostas de implementação e validação.

---

## 1. Visão Geral: Divisão em Dois Projetos

Para manter a estação de telemetria focada na operação de corrida e, ao mesmo tempo, ter uma apresentação didática de alto impacto para bancas, patrocinadores e novos membros, a visualização é dividida em duas frentes:

| Projeto | Foco Principal | Rota Gráfica | Onde Roda |
| :--- | :--- | :--- | :--- |
| **Frente 1: Site Didático da Montagem** *(Leviatã Showcase)* | Explicar passo a passo cada subsistema da embarcação, **do volante até o barco completo** | Protótipo em React, Three.js e GLB | Site estático independente (GitHub Pages / Vercel), acessível via QR Code no celular ou PC |
| **Frente 2: Gêmeo Digital 3D na Telemetria** *(Estação Base)* | Espelhar o estado físico, térmico e energético do barco **em tempo real** durante a navegação | **Rota A: Barco 3D Completo (glTF simplificado + Three.js)** com câmera panorâmica 360° | Integrado ao dashboard React + Node.js + Socket.IO da Estação Base (Local e Nuvem) |

---

## 2. Frente 1: Site didático da montagem

O protótipo em `showcase-web/` apresenta o volante em 3D com React Three Fiber. A rolagem percorre a sequência de montagem do modelo `volante.glb`, com capítulos e anotações técnicas. A expansão para os demais conjuntos da embarcação faz parte do planejamento.

O fluxo abaixo registra a proposta inicial em SVG e Anime.js.

```mermaid
flowchart LR
    CAD["1. Peças no CAD 3D\n(Já modeladas)"] --> Export["2. Exportar Vista Isométrica\n(Linhas técnicas por peça)"]
    Export --> SVG["3. SVG com IDs Semânticos\n(#volante, #leme, #motor...)"]
    SVG --> Anime["4. Timeline Anime.js\n(Montagem passo a passo)"]
```

### Como funciona:
1. **Exportação por Peça:** Cada conjunto do CAD (volante, cubo de direção, cabos de comando, leme, motor, eixo/hélice, baterias, painéis solares e casco) é exportado na mesma perspectiva isométrica como linhas vetoriais (SVG).
2. **Estética Anime.js:**
   * `strokeDashoffset`: o contorno de cada peça é desenhado na tela antes de ela se encaixar.
   * `anime.timeline()`: permite dar *Play*, *Pause*, avançar/voltar etapa por etapa ou acionar a *Vista Explodida*, sincronizado com cards explicativos sobre o componente.

---

## 3. Frente 2: Gêmeo Digital 3D na Telemetria (Rota A — glTF + Three.js)

A proposta prevê uma aba na Estação Base Web com o modelo do barco conectado à telemetria em tempo real.

### 3.1. Regras de Otimização para Notebook sem GPU Dedicada (Vídeo Integrado)
Para rodar liso e sem drenar bateria no notebook da equipe:
1. **Malha Simplificada (*Low-Poly* Técnico):** Exportar a montagem do CAD para `.glb/.gltf` removendo roscas, parafusos internos e detalhes invisíveis, mantendo o modelo total abaixo de **50 mil a 100 mil triângulos**.
2. **Visual Técnico / Wireframe Flat:** Não usar sombras complexas, reflexos de água ou pós-processamento pesado. Usar materiais *flat/wireframe* sobre fundo escuro (mantendo a identidade visual do site didático com custo mínimo de GPU).
3. **Limitação de DPR e Render sob Demanda:** Travar a densidade de pixels em `1–1.5` e atualizar quadros apenas quando a câmera se mover ou chegar pacote novo da telemetria.

### 3.2. Convenção Única de Nomes (CAD $\rightarrow$ SVG $\rightarrow$ 3D)
Usar os mesmos identificadores nos nós do arquivo `.glb` e nos grupos do `.svg`:
* `part_volante` / `part_cubo_direcao`
* `part_leme`
* `part_motor` / `part_helice`
* `part_baterias` / `part_mppt` / `part_paineis`
* `part_casco`

---

## 4. Arquitetura de Comunicação Dupla (LoRa + LilyGO SIM7000G)

A embarcação já conta com dois módulos trabalhando em conjunto (`Firmware Heltec esp32 LoRa sx1276` + `Firmware lilygo esp32 sim7000g`), formando uma arquitetura de **telemetria híbrida redundante**:

```mermaid
flowchart TD
    subgraph Embarcacao [Embarcação Leviatã]
        Sensores["Fardriver + Victron MPPT + GPS + IMU/Leme"] --> Hub["Hub Central: Heltec ESP32-S3"]
        Hub -->|1. Rádio 915 MHz P2P| LoRaTX["Transmissor SX1262"]
        Hub -->|2. ESP-NOW Local (Alta Velocidade)| LilyGO["Gateway LTE: LilyGO T-SIM7000G"]
    end

    subgraph Canais [Transmissão Simultânea]
        LoRaTX -->|Sinal Direto s/ Internet| BaseSerial["Receptor SX1276 via USB na tenda"]
        LilyGO -->|LTE / GPRS — MQTT JSON| Broker["Broker MQTT na Nuvem\n(leviata/telemetria/race)"]
    end

    subgraph Estacoes [Consumo pelo Gêmeo Digital 3D]
        BaseSerial --> NodeBackend["Backend Node.js + Socket.IO"]
        Broker --> NodeBackend
        Broker --> AcessoRemoto["Acesso Remoto (Boxes / Telão / Celulares)"]
        NodeBackend --> Gemeo3D["Gêmeo Digital 3D (React + Three.js)"]
    end
```

### Papel estratégico do SIM7000G junto ao LoRa em 2027:
1. **Ponte para a Nuvem (`LilyGO T-SIM7000G`):**
   * Recebe a `struct_telemetry` do Hub Heltec via **ESP-NOW** instantaneamente dentro do barco, converte para JSON estruturado (`solar`, `bateria`, `prop`, `nav`, `sinal`, `v_sist`) e publica via **MQTT** (`leviata/telemetria/race`).
   * Permite que o Gêmeo Digital 3D seja alimentado via internet de qualquer lugar, além de monitorar a tensão de bateria do próprio sistema (`BAT_ADC`).
2. **Temporizadores independentes no firmware.** O hub envia ao SIM7000G por ESP-NOW a cada **1 segundo** e transmite em LoRa **SF12** aproximadamente a cada **5 segundos**. O uso de SF7 ou SF8 é uma proposta para testes de alcance e latência.
3. **Fusão no Backend Node.js:**
   * A estação web já recebe pacotes da serial LoRa e do MQTT da LilyGO. O backend permite configurar a conexão MQTT com `MQTT_BROKER` e `MQTT_TOPIC`.

---

## 5. Diagnóstico de Sensores: O que já temos vs. O que entra em 2027

### ✅ O que já existe em 2026 (no Heltec + LilyGO SIM7000G) e alimentará o Barco 3D:
* **Controlador Fardriver (`serialFar`):**
  * `motor_rpm` $\rightarrow$ Rotação proporcional da hélice 3D.
  * `motor_corrente_a` e `motor_v` $\rightarrow$ Indicador de potência elétrica consumida.
  * `motor_temp_c` e `ctrl_temp_c` $\rightarrow$ Mudança de cor térmica direto no bloco do motor/controlador 3D.
  * `far_falha` $\rightarrow$ Destaque piscante em vermelho na peça com código de erro.
* **Controlador Solar Victron MPPT (`serialMPPT` — VE.Direct) & BMV:**
  * `solar_p_w`, `solar_v_v`, `solar_i_a` $\rightarrow$ Indicador visual de geração nos painéis solares 3D.
  * `bateria_v` / `soc` / `corrente_liq` $\rightarrow$ Estado de carga e cor do banco de baterias interno.
* **GPS (`serialGPS` — TinyGPS++):**
  * `lat`, `lng`, `vel_kmh`, `gps_course` (`proa`) $\rightarrow$ Orientação de proa do barco 3D e mapa.

### 🚀 Novas adições para fechar o Gêmeo Digital 2027:

| Subsistema | O que adicionar / ajustar | Resultado no Gêmeo Digital 3D |
| :--- | :--- | :--- |
| **1. Cadência do LoRa** | Medir alcance e latência com SF12 e avaliar SF7/SF8 no transmissor e no receptor | Definir uma cadência adequada à cobertura da raia. |
| **2. Integração com a estação web** | Validar em bancada a recepção simultânea via MQTT e serial LoRa | Usar os dados dos dois canais no gêmeo digital. |
| **3. Sensor de Ângulo de Direção/Leme** | Potenciômetro linear no leme ou encoder no eixo do volante | Volante e pá do leme giram no modelo 3D no mesmo ângulo físico do piloto. |
| **4. IMU (MPU6050 / BNO055 via I2C)** | Leitura de *Roll* (balanço lateral) e *Pitch* (arfagem) | O casco 3D inclina em tempo real acompanhando as ondas. |
| **5. Sensor de Porão (Boia)** | Pino digital no ESP32 detectando água no fundo do casco | Alarme visual piscando no fundo do casco 3D. |

---

## 6. Roteiro Prático de Execução

1. **Etapa 1 — Firmware & Comunicação (Heltec + SIM7000G):**
   * Validar alcance e cadência do LoRa em pista e medir a recepção simultânea pela serial e pelo MQTT.
2. **Etapa 2 — Protótipo Gráfico de Validação (3 peças):**
   * Preparar modelos GLB simplificados do volante, do leme e da hélice e medir a fluidez no notebook de pista.
3. **Etapa 3 — Site didático da montagem**
   * Ampliar a sequência do volante para os demais subsistemas e incluir as respectivas anotações técnicas.
4. **Etapa 4 — Barco 3D Completo na Telemetria (Rota A) + Novos Sensores:**
   * Integrar o modelo 3D leve na Estação Base e incluir os campos de ângulo de leme, IMU (*roll/pitch*) e boia de porão na `struct_telemetry` (Heltec e LilyGO SIM7000G).
