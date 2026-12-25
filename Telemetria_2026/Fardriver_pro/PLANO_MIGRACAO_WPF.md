# Plano de Migração — Fardriver Pro para C# / .NET 10 LTS (WPF)

Este documento define o planejamento técnico completo para migrar o **Fardriver Pro** (controladora **Fardriver ND72450**) da aplicação atual em Python/PyQt5 (`Telemetria_2026/Fardriver_pro/`) para uma nova aplicação em **C# / .NET 10 LTS + WPF + Velopack** localizada em `Telemetria_2027/FardriverPro/`, inspirada na arquitetura e no padrão visual do projeto **Joule**.

> [!IMPORTANT]
> **Regra fundamental da transição:** `Telemetria_2026/Fardriver_pro/` permanece intacto e congelado como ferramenta oficial de bancada até que todas as fases até a **Fase 4** sejam concluídas e validadas fora de janela de competição.

---

## 1. Resumo Executivo e Decisões Arquiteturais

| Decisão | Definição Aprovada | Justificativa |
|---|---|---|
| **Plataforma / SDK** | **.NET 10 LTS** (`net10.0` / `net10.0-windows`, `win-x64`) | Versão LTS com suporte até nov/2028; runtime `10.0.15` já presente no ambiente (falta instalar apenas o SDK na Fase 0) |
| **Localização no Repo** | **`Telemetria_2027/FardriverPro/`** | Mantém o sistema 2026 operacional sem risco de regressão durante testes de bancada/pista |
| **UI e Gráficos** | **WPF + `CommunityToolkit.Mvvm` + `ScottPlot.WPF` (5.x)** | Renderização fluida a 10 Hz+ em GPU integrada (Ryzen 7), sem acoplamento de código-fonte com estilo QSS fixo |
| **Comunicação Serial** | **`System.IO.Ports`** + fila única de TX + **`FardriverWriter`** | Elimina escrita concorrente entre keep-alive e UI e concentra qualquer escrita na controladora em um único ponto auditável |
| **Qualidade e Testes** | **`xUnit`** + `fixtures/` binárias reais da controladora | Garante equivalência bit-a-bit de CRC, decode de telemetria, arquivos `.HEB` e frames TX antes de tocar o hardware |
| **Distribuição** | Executável único `win-x64` + **Velopack** | Instalador sem privilégios de administrador e atualização automática via GitHub Releases |
| **Tratamento de Bugs** | Corrigir bugs críticos nas **Fases 1–3** (validando na Fase 0); **Fase 5 (v2)** para escrita completa e Coleta 2048 | Corrige falhas perigosas de protocolo cedo sem travar a entrega da versão operacional de bancada |

### 1.1 Por que migrar (Atual vs. Alvo)

| Aspecto | Atual (`Telemetria_2026/Fardriver_pro`) | Alvo (`Telemetria_2027/FardriverPro`) |
|---|---|---|
| **Organização** | `ui_dashboard.py` (1.482 linhas) e `fardriver_serial.py` (1.256 linhas) misturam layout, estado, gráficos, CSV, perfis e I/O serial | Separação estrita em `Core/`, `Protocol/`, `Ui/` e `Tests/` (padrão inspirado no **Joule**) |
| **Segurança de escrita** | Escrita concorrente sem lock entre keep-alive e UI; bitfields de `0x1A` sobrescritos com zeros; `byte1` divergente da referência C++ | **Porta única de escrita** (`FardriverWriter`), fila serializada, Read-Modify-Write, validação de faixa, confirmação dupla e log de auditoria |
| **Integridade de protocolo** | Bugs comprovados na leitura de `MaxPhaseCurr`, `Throttle`, `TempSensor` e omissão de pontos das tabelas `Ratio`/`nRatio` | Protocolo validado contra `fardriver.hpp` e captura real da Fase 0, coberto por testes unitários determinísticos |
| **Persistência dos dados** | Histórico apenas em listas na RAM; fechar ou travar o app descarta toda a sessão | **Gravação contínua em CSV** por amostra em disco, além de exportação de perfil JSON e relatório HTML |
| **Sem dado vs. Zero** | Ao perder comunicação ou desconectar, exibe `0 RPM` / `0 V` e sofre com bug de flag no watchdog | Estado explícito (`Disconnected`, `Connecting`, `ConnectedLive`, `Stale`, `Faulted`) com banner e idade do último pacote válido |
| **Relatório HTML** | Depende de CDN externo (`cdn.jsdelivr.net`) para Chart.js e exibe status `"OK (Sem falhas críticas)"` fixo | **100% offline** (Chart.js inline + logo em Base64) com diagnóstico real e tabela de falhas da sessão |
| **Visual e operação em campo** | Stylesheet QSS escuro fixo difícil de ler sob sol direto | **Design tokens** (`Theme.cs`): tema **Claro** (sol/pista), **Escuro** (bancada) e **Sistema**, além de modo `--demo` offline |
| **Distribuição** | `dist/main.exe` (~53,3 MB via PyInstaller) sem versionamento nem auto-update | Publicação `win-x64` com **Velopack** (`Setup.exe` sem admin + auto-update) |

---

## 2. Inventário do Sistema Atual e Diagnóstico do Ambiente

### 2.1 Arquivos Auditados no Repositório

| Arquivo | Tamanho | Papel Atual / Referência |
|---|---|---|
| `Telemetria_2026/Fardriver_pro/main.py` | 28 linhas | Ponto de entrada PyQt5; instancia `FardriverApp` |
| `Telemetria_2026/Fardriver_pro/fardriver_serial.py` | 1.256 linhas | Tabelas CRC16, `FLASH_READ_ADDR` (55 entradas), loop serial, parser de pacotes, keep-alive e escrita direta |
| `Telemetria_2026/Fardriver_pro/heb_parser.py` | 112 linhas | Leitura e modificação parcial de backups `.HEB` por offsets de blocos de 12 bytes |
| `Telemetria_2026/Fardriver_pro/report_generator.py` | 210 linhas | Geração de relatório HTML com Chart.js via CDN e impressão para PDF |
| `Telemetria_2026/Fardriver_pro/ui_dashboard.py` | 1.482 linhas | Toda a interface PyQt5, estilos QSS, gráficos `PyQtGraph`, perfis JSON, CSV e chamadas ao backend |
| `Telemetria_2026/Fardriver_pro/main.spec` / `FardriverPro.spec` | 38 linhas cada | Scripts de empacotamento PyInstaller (gera `dist/main.exe` de 53.285.172 bytes) |
| `TELEMETRIA 2025/telemetria com lora/lora-sender/fardriver.hpp` | 1.421 linhas | **Referência canônica da memória da controladora** (`FardriverData`, 512 bytes verificados por `static_assert`) |
| `TELEMETRIA 2025/telemetria com lora/lora-sender/fardriver_controller.hpp` | 233 linhas | **Referência de comandos TX/RX** (`WriteAddr`, `UpdateWord`, `SendRS323Data`, `WriteSysCmd`, `SaveParameters`) |
| `TELEMETRIA 2025/telemetria com lora/lora-sender/fardriver_message.hpp` | 52 linhas | Estrutura do frame RX de 16 bytes (`0xAA`, `Header`, `data[12]`, `crc[2]`) e `VerifyCRC()` |
| `Telemetria_2026/Firmware Heltec esp32 LoRa sx1276/Firmware_LoRa_Central_Hub.ino` | 213 linhas | Firmware de produção na embarcação; confirma keep-alive `AA 13 EC 07 01 F1 F8 07` e decodificação de `0xE8`, `0xE2`, `0xF4`, `0xD6` |

### 2.2 Diagnóstico do Ambiente Local (verificado em 18/11/2026)

1. **Runtimes .NET instalados (`dotnet --info`):** `Microsoft.NETCore.App 10.0.15` e `Microsoft.WindowsDesktop.App 10.0.15` (`win-x64`).
2. **SDK .NET:** **Nenhum SDK instalado** (`No SDKs were found`) — instalar o **.NET 10 SDK (x64)** é pré-requisito obrigatório da **Fase 0**.
3. **Massa de testes (`.heb` / dumps seriais):** Não existem arquivos `.heb` nem logs hexadecimais seriais salvos no repositório atual; a captura de referência na **Fase 0** é indispensável antes de escrever testes unitários e código de escrita.

---

## 3. Auditoria Técnica — Bugs e Lacunas Encontrados no Código Atual

A inspeção cruzada entre `Telemetria_2026/Fardriver_pro/*.py`, `fardriver.hpp`, `fardriver_controller.hpp` e `Firmware_LoRa_Central_Hub.ino` identificou **12 discrepâncias e lacunas reais** que devem ser tratadas de forma controlada durante a migração:

| ID | Severidade | Onde está no código atual | Discrepância / Problema Técnico | Tratamento Planejado |
|---|---|---|---|---|
| **BUG-01** | **Crítico** | `fardriver_serial.py:824` e `1129` | **Escrita serial concorrente sem mutex:** a thread de leitura escreve o keep-alive a cada 1 s enquanto a thread da UI chama `_write_address()` diretamente na mesma `serial_obj`, podendo intercalar bytes no meio de um comando de gravação | **Fase 1/3:** `SerialTransport` usa uma única fila `Channel<TxFrame>` consumida exclusivamente pelo worker de I/O |
| **BUG-02** | **Crítico** | `fardriver_serial.py:1105-1126` vs. `fardriver_controller.hpp:38` | **Divergência no cabeçalho de escrita `byte1`:** o Python usa `flags=1` (`0x40 + len`) para parâmetros e `flags=3` (`0xC0 + len`) para `SysCmd`; já `fardriver_controller.hpp:38` usa `0xC0 + length` (`flags=3`) para todas as escritas (`WriteAddr`/`UpdateWord`) | **Fase 0 + Fase 3:** capturar frame de escrita real aceito pela ND72450 na Fase 0 e padronizar `FardriverWriter` antes de qualquer gravação |
| **BUG-03** | **Crítico** | `fardriver_serial.py:1202-1206` vs. `fardriver.hpp:294-324` | **Escrita destrutiva no word `0x1A` (`cfg26l`/`cfg26h`):** envia `bytes([cfg26l, 0x00])`, zerando `FollowConfig` (bits `0..1`), `RXD` (bits `6..7`) e todo o byte alto `cfg26h` (`SpeedPulse` e `GearConfig`, que define marcha inicial/anti-furto) | **Fase 3:** **Read-Modify-Write (RMW)** obrigatório sobre snapshot atualizado da flash; `FardriverWriter` recusa escrever bitfield se o bloco `0x18` ainda não tiver sido lido |
| **BUG-04** | **Alto** | `fardriver_serial.py:1001` e `heb_parser.py:40-41, 88-91` vs. `fardriver.hpp:396-422` | **Offset errado de `MaxPhaseCurr`:** Python lê telemetria em `Addr24 + 4` e lê/grava `.heb` em `72 + 4`, mas em `fardriver.hpp` esse offset é `CustomMaxLineCurr`; o `MaxPhaseCurr` real está em `Addr2A + 6` (word `0x2D`, bloco 7 offset `84 + 6` no `.heb`). A escrita serial já aponta para `0x2D` | **Fase 0 + Fase 1:** validar com `.heb` real na Fase 0 e corrigir `FardriverCodec` + `HebParser` na Fase 1 |
| **BUG-05** | **Alto** | `fardriver_serial.py:891-903` vs. `fardriver.hpp:1093-1117, 572, 1164, 1172` | **Colisão de bytes na leitura de `Throttle`:** `AddrE2` bytes `0..1` são bitflags de direção/marcha/Hall, mas o código lê `uint16` dos mesmos 2 bytes como milivolts de acelerador. Candidatos reais em `fardriver.hpp`: `Addr82` bytes `0..1` (`ThrottleVoltage * 0.01`), `AddrE8` bytes `2..3` (`per_mille`) e `10..11` (`ThrottleDepth`) | **Fase 0 + Fase 1:** registrar captura variando o acelerador de 0% a 100% na Fase 0 e corrigir `FardriverCodec` na Fase 1 |
| **BUG-06** | **Médio** | `fardriver_serial.py:991` e `ui_dashboard.py:505-507` vs. `fardriver.hpp:213-229` | **Máscara/shift errado de `TempSensor`:** Python lê `(cfg11l >> 1) & 0x07`, invadindo `BrakeConfig` (bits `0..3`); em `fardriver.hpp`, `TempSensor` ocupa os bits `4..6` (`(cfg11l >> 4) & 0x07`, enum `0=NoTempSensor..7=NTC100K`, distinto do combo da UI). Além disso, `cb_sensor_temp` nunca é gravado | **Fase 1 (leitura):** corrigir deslocamento e tabela de enum. Escrita fica para a **Fase 5** |
| **BUG-07** | **Médio** | `fardriver_serial.py:720-723, 787` vs. `Firmware_LoRa_Central_Hub.ino:83-89` e `fardriver_controller.hpp:62-91` | **Handshake envia `SysCmd 0x06` (`gather_data`) ao conectar** e há divergência documental no cálculo do checksum legado (`sum(p[1..5])` no Python/Heltec — `AA 13 EC 07 01 F1 F8 07` — vs. `sum(data[0..5])` no `fardriver_controller.hpp:70`) | **Fase 0 + Fase 1:** remover `SysCmd 0x06` do `ConnectAsync()` (a ND72450 já transmite os 55 blocos com o keep-alive) e confirmar pacote de keep-alive no dump da Fase 0 |
| **BUG-08** | **Médio** | `fardriver_serial.py:700, 786, 808, 861, 913, 1090` e `ui_dashboard.py:1016, 1258, 1268` | **Race conditions e bloqueio de UI:** `_params_lock` só é usado em `desconectar()`, `error_history` é mutado/lido sem lock, `conectar()` bloqueia a thread da UI com `time.sleep(0.1)` + `time.sleep(0.3)` (linhas 772 e 786) e `_handle_watchdog_disconnect()` falha silenciosamente porque `_read_loop` já setou `self.conectado = False` | **Fase 1:** `async/await`, snapshots imutáveis (`record`) publicados atomicamente e máquina de estados `ConnectionState` |
| **BUG-09** | **Médio** | `report_generator.py:35, 69, 77` | **Relatório dependente de internet e estático:** carrega Chart.js de CDN externo, busca `logo.png` por path relativo ao HTML salvo e imprime `"Status do Sistema: OK (Sem falhas críticas)"` mesmo com falhas registradas | **Fase 2:** embutir Chart.js minificado inline + `logo.png` em Base64 + status e histórico real de falhas |
| **BUG-10** | **Médio** | `fardriver_serial.py:614-629, 1044-1075` vs. `ui_dashboard.py:143-162, 820-842` | **Tabelas incompletas e bit de erro faltante:** `ratio_table` e `nratio_table` têm 20 entradas (`min..9000, max` e `n0..n19`), mas `RPM_LABELS` e as tabelas da UI têm apenas 18 linhas; o bit `0x20` de `AddrE2[2]` (`alarm_protect`) não está mapeado em `_ERROR_BITS` | **Fase 1/2:** mapear as 20 posições completas e incluir `alarm_protect` no codec de erros |
| **BUG-12** | **Alto** | `fardriver_serial.py:988-989` vs. `fardriver.hpp:172-207` | **Offsets errados de `ThrottleLow`/`ThrottleHigh`:** Python lê `data[6]` e `data[7]` de `Addr06`, que são os bytes de `FAIF` (int16). Em `fardriver.hpp` os campos estão em `data[4]` e `data[5]` (os comentários `// 6, 0x08` do header contam +2 bytes de cabeçalho do frame). Os limiares de acelerador exibidos na aba Parâmetros estão incorretos | **Fase 0 + Fase 1:** confirmar com captura de `0x06` e corrigir `FardriverCodec` |
| **BUG-11** | **Escopo v2** | `ui_dashboard.py:867-903, 1089-1121, 1240-1252` | **Funcionalidades incompletas no Python:** `gravar_parametros_completos()` envia chaves (`pole_pairs`, `start_ki`, etc.) que `enviar_configuracoes()` não reconhece (sempre retorna `False` e a UI exibe "Falha ao enviar os parâmetros", nada é gravado), e a aba de coleta dispara `SysCmd 0x06` mas não possui receptor para popular o gráfico de 2048 amostras | **Fase 2–3:** deixar claro na UI como somente leitura / v2; **Fase 5:** engenharia do stream 2048 e escrita completa da aba Parâmetros |

---

## 4. Arquitetura Alvo (`Telemetria_2027/FardriverPro/`)

### 4.1 Estrutura da Solução

```text
Telemetria_2027/FardriverPro/
├── FardriverPro.sln
├── Directory.Build.props                    # net10.0, Nullable=enable, ImplicitUsings, LangVersion=latest
├── fixtures/                                # Massas binárias reais capturadas na Fase 0 (versionadas p/ testes)
│   ├── telemetry_session_60s.bin
│   ├── tx_frames_reference.json
│   └── sample_backup.heb
│
├── src/
│   ├── FardriverPro.Core/                   # Zero dependência de WPF e de System.IO.Ports
│   │   ├── Models/
│   │   │   ├── ConnectionState.cs           # Disconnected, Connecting, ConnectedLive, Stale, Faulted
│   │   │   ├── TelemetrySnapshot.cs         # Record imutável + TimestampUtc + indicadores/erros
│   │   │   ├── ControllerParameters.cs      # Parâmetros completos (20 pontos Ratio/nRatio + raw words p/ RMW)
│   │   │   ├── ControllerProfile.cs         # Schema JSON versionado de perfis
│   │   │   └── ErrorEntry.cs                # Código, descrição, severidade e timestamp
│   │   ├── Heb/
│   │   │   └── HebParser.cs                 # Leitura e geração de backups .HEB (BinaryPrimitives LE)
│   │   ├── Storage/
│   │   │   ├── SessionCsvRecorder.cs        # Gravação contínua em disco por amostra
│   │   │   ├── ProfileStore.cs              # Salvar/Carregar perfis JSON
│   │   │   ├── AppSettingsStore.cs          # Tema (Claro/Escuro/Sistema), última porta, preferências
│   │   │   └── WriteAuditLogger.cs          # Log persistente de auditoria de comandos TX
│   │   ├── Reports/
│   │   │   ├── HtmlReportGenerator.cs       # HTML 100% offline (Chart.js inline + logo Base64 + falhas reais)
│   │   │   └── Assets/chart.umd.min.js      # Recurso embarcado (EmbeddedResource)
│   │   └── Simulator/
│   │       └── SyntheticTelemetrySource.cs  # Gerador determinístico/senoidal para modo --demo
│   │
│   ├── FardriverPro.Protocol/               # Camada serial e protocolo binário (equivalente ao Interop/ do Joule)
│   │   ├── Crc16.cs                         # CRC_TABLE_LO/HI, ComputeCrc16, VerifyTelemetryFrame, LegacyChecksum
│   │   ├── FardriverRegisters.cs            # FlashReadAddr[55], endereços de escrita, SysCmds, bitmasks
│   │   ├── FardriverFrameParser.cs          # Ressincronização 0xAA + 16 bytes em stream contínuo
│   │   ├── FardriverCodec.cs                # Decodificação pura ReadOnlySpan<byte> -> Telemetry/Params
│   │   ├── ISerialPortAdapter.cs            # Abstração testável (RealSerialPortAdapter / Loopback / Replay)
│   │   ├── SerialTransport.cs               # Loop RX, fila única TX (keep-alive + comandos), watchdog/Stale
│   │   └── FardriverWriter.cs               # PORTA ÚNICA DE ESCRITA (trava, limites, RMW, confirmação dupla, log)
│   │
│   └── FardriverPro.Ui/                     # WPF (.NET 10, net10.0-windows, win-x64)
│       ├── Fonts/
│       │   └── Geist-SemiBold.ttf           # Fonte da marca (OFL, portada do Joule)
│       ├── Theme.cs                         # Tokens Leviatã Naval & Solar (Ardósia #0B111E/#111A2E, Slate Claro, Ciano/Cobalto, Âmbar Solar)
│       ├── Motion.cs                        # Motor físico (Hover, Press, Switch, Stagger, EnterView)
│       ├── Icons.cs                         # Geometrias vetoriais Silhueta (20x20)
│       ├── Styles/
│       │   └── Controls.xaml                # ScrollBar fina, Switch, SegmentTrack/Segment, TextBox, ComboBox, DataGrid
│       ├── Controls/
│       │   ├── RingArc.cs                   # Anel animado com gradiente na volta e faísca Brand.Dot
│       │   ├── MetricCard.xaml(.cs)         # Card Joule (TileBox/RingArc + valor tabular + barra Brasa)
│       │   ├── HallSensorsControl.xaml(.cs) # LEDs Hall A/B/C
│       │   ├── StatusPill.xaml(.cs)         # Indicadores MARCHA / RÉ / FREIO / MOVER
│       │   └── StaleBanner.xaml(.cs)        # Aviso de perda de pacotes ("Sem dado há X s")
│       ├── ViewModels/
│       │   ├── MainViewModel.cs
│       │   ├── DashboardViewModel.cs
│       │   ├── ParamsViewModel.cs
│       │   ├── DataCollectionViewModel.cs
│       │   └── ErrorLogViewModel.cs
│       ├── Views/
│       │   ├── MainWindow.xaml(.cs)         # Sidebar + navegação em 4 abas
│       │   ├── DashboardView.xaml(.cs)      # 10 KPIs + 3 gráficos ScottPlot.WPF (10 s)
│       │   ├── ParamsView.xaml(.cs)         # Parâmetros completos, sliders rápidos, PID presets, trava
│       │   ├── DataCollectionView.xaml(.cs) # Coleta 2048 amostras (placeholder v2 na Fase 2–4)
│       │   └── ErrorLogView.xaml(.cs)       # Histórico de falhas da sessão
│       └── App.xaml(.cs)                    # Instância única (Mutex), --demo, crash handler, Velopack
│
└── tests/
    └── FardriverPro.Tests/                  # xUnit: CRC, parser, codec, .HEB, invariantes de FardriverWriter
```

### 4.2 Fluxo de Dados e Isolamento de Escrita

```mermaid
flowchart LR
    CTRL["Controladora Fardriver ND72450<br/>UART 19200 bps"] <-->|"RX 16B / TX"| PORT["SerialTransport<br/>ISerialPortAdapter + Fila TX"]
    PORT -->|"Frames 0xAA"| PARSER["FardriverFrameParser + FardriverCodec"]
    PARSER -->|"TelemetrySnapshot / Params"| STATE["SessionState + Watchdog"]
    STATE -->|"Amostra contínua"| CSV["SessionCsvRecorder (Disco)"]
    STATE -->|"DataBinding"| UI["WPF Views (Dashboard / Params / Errors)"]
    UI -->|"Ações de configuração"| WRITER["FardriverWriter<br/>(Porta Única de Escrita)"]
    WRITER -->|"1. Link Live + Trava<br/>2. Limites + RMW<br/>3. Auditoria"| PORT
    WRITER --> AUDIT["WriteAuditLogger (.log)"]
    DEMO["SyntheticTelemetrySource (--demo)"] -.->|"Modo Offline"| UI
```

### 4.3 Regras Obrigatórias da Porta Única de Escrita (`FardriverWriter`)

Nenhuma outra classe na solução terá acesso de escrita à porta serial para comandos de configuração ou sistema (o keep-alive periódico vive exclusivamente na fila interna do `SerialTransport`):

1. **Estado do link:** recusar qualquer escrita se `ConnectionState != ConnectionState.ConnectedLive` (nunca escrever em estado `Stale`, `Connecting` ou `Faulted`).
2. **Trava de sessão:** exigir desbloqueio explícito ativo na sessão (`IsWriteUnlocked == true`).
3. **Validação de faixa física:** validar limites mínimos e máximos antes de montar o pacote:
   - Corrente de linha: `0` a `300 A`
   - Corrente de fase: `0` a `800 A`
   - Frenagem regenerativa: `0` a `150 A`
   - Pares de polos: `1` a `40`
   - Resposta do acelerador (`0..2`) e Weak Field (`0..3`)
4. **Read-Modify-Write (RMW) obrigatório em words compartilhados:** antes de enviar `0x1A` (`ThrottleResponse`/`WeakA`) ou `0x14` (`PolePairs`), verificar se o bloco correspondente da flash já foi recebido na sessão e preservar todos os bits vizinhos (`FollowConfig`, `RXD`, `cfg26h`, `unk14b`).
5. **Execução serializada (`SemaphoreSlim`):** enviar **um comando por vez**, com espaçamento mínimo controlado e timeout explícito; quando aplicável, confirmar alteração via read-back no próximo ciclo de leitura da flash.
6. **Confirmação dupla explícita:** exigir ação de confirmação reforçada (diálogo com descrição do risco/procedimento) para comandos críticos ou destrutivos (`StartAutoLearn`, `CancelAutoLearn`, `FactoryReset`).
7. **Auditoria persistente:** registrar em disco (`WriteAuditLogger`) timestamp UTC, nome do parâmetro/comando, valor antigo (se conhecido), valor novo, bytes exatos em hexadecimal e resultado do envio.

### 4.4 Dependências e Stack NuGet Recomendada

| Pacote / Tecnologia | Projeto | Finalidade |
|---|---|---|
| `.NET 10 SDK` (`net10.0` / `net10.0-windows`) | Todos | Plataforma alvo LTS até nov/2028 |
| `System.IO.Ports` | `FardriverPro.Protocol` | Comunicação UART USB-TTL (`19200 8N1`) |
| `CommunityToolkit.Mvvm` | `FardriverPro.Ui` | `ObservableObject`, `[ObservableProperty]`, `[RelayCommand]` sem boilerplate |
| `ScottPlot.WPF` (5.x) | `FardriverPro.Ui` | Gráficos em tempo real (10 Hz+, 3 painéis com janela de 10 s) leves em vídeo integrado |
| `Velopack` | `FardriverPro.Ui` | Instalador sem admin + auto-update via GitHub Releases |
| `xunit`, `xunit.runner.visualstudio`, `Microsoft.NET.Test.Sdk` | `FardriverPro.Tests` | Testes unitários, regressão de fixtures binárias e invariantes de segurança |

---

## 5. Mapeamento Direto (Python -> C# / .NET 10) e Referência de Registradores

### 5.1 Mapeamento de Módulos

| Origem Python (`Telemetria_2026/Fardriver_pro/`) | Destino C# (`Telemetria_2027/FardriverPro/`) | Observações de Migração |
|---|---|---|
| `fardriver_serial.py` (CRC e tabelas) | `Protocol/Crc16.cs` | Uso de `ReadOnlySpan<byte>` sem alocações |
| `fardriver_serial.py` (`_parse_packet`, `_decode_error`, `FLASH_READ_ADDR`) | `Protocol/FardriverFrameParser.cs` + `Protocol/FardriverCodec.cs` + `Protocol/FardriverRegisters.cs` | Funções puras com correção dos bugs `BUG-04`, `BUG-05`, `BUG-06` e `BUG-10` |
| `fardriver_serial.py` (`conectar`, `desconectar`, `_read_loop`, watchdog) | `Protocol/SerialTransport.cs` | `async/await`, fila única TX, sem `SysCmd 0x06` no connect (`BUG-07`), watchdog com estado `Stale` (`BUG-08`) |
| `fardriver_serial.py` (`_write_address`, `enviar_configuracoes`, `iniciar_*`, `restaurar_fabrica`) | `Protocol/FardriverWriter.cs` | Porta única com RMW (`BUG-03`), header validado (`BUG-02`), locks e auditoria |
| `heb_parser.py` | `Core/Heb/HebParser.cs` | `BinaryPrimitives` LE; corrigir offset de `MaxPhaseCurr` (`BUG-04`) |
| `report_generator.py` | `Core/Reports/HtmlReportGenerator.cs` | Chart.js inline + logo Base64 + histórico real de falhas (`BUG-09`) |
| `ui_dashboard.py` (`MetricCard`, `HallSensorsWidget`, `StatusIndicator`) | `Ui/Controls/*` | `UserControl`s XAML desacoplados e temáticos (`Theme.cs`) |
| `ui_dashboard.py` (abertura das 4 abas, perfis JSON, export CSV) | `Ui/Views/*`, `Ui/ViewModels/*`, `Core/Storage/*` | Separação MVVM + gravação contínua automática em CSV |
| `main.py` | `Ui/App.xaml.cs` | Instância única, `--demo`, tema inicial e Velopack |

### 5.2 Mapa Crítico de Endereços (Telemetria, Parâmetros e Escrita)

| Endereço | Tipo | Campos Principais | Pontos de Atenção na Migração |
|---|---|---|---|
| **`0xE2`** | Telemetria | `MeasureSpeed` (RPM), flags direção/marcha/freio/Hall A-B-C, bits de erro (`bytes 2..3`), `unkE6`/`unkE7` (torque) | Incluir bit `0x20` (`alarm_protect`); **não** ler `Throttle` dos bytes `0..1` (`BUG-05`) |
| **`0xE8`** | Telemetria | `deci_volts` (`/ 10.0`), `per_mille`, `lineCurrent` (`/ 4.0`), `ThrottleDepth` | Confirmar fonte exata de `Throttle` na Fase 0 (`0xE8` vs. `0x82`) |
| **`0xF4`** | Telemetria | `motor_temp` (`int16`), `batt_cap` (SOC `0..100`) | Mantido conforme `fardriver.hpp:1212-1222` e `Firmware_LoRa_Central_Hub.ino` |
| **`0xD6`** | Telemetria | `MosTemp` (`bytes 10..11`) | Mantido |
| **`0xBE`** | Config/Diag | `TorqueCoeff` (`bytes 10..11`, faixa `256..16384`) | Usado no cálculo de torque de `0xE2` |
| **`0x06`** | Config | `ThrottleLow` (`byte 4`, `/20`), `ThrottleHigh` (`byte 5`, `/20`), `BrakeConfig` + `TempSensor` (`byte 10`), `Direction` (`byte 11 bit 7`) | Corrigir `TempSensor` para `(cfg11l >> 4) & 0x07` (`BUG-06`) e offsets de acelerador `6/7` -> `4/5` (`BUG-12`) |
| **`0x0C`** | Config/Diag | `PhaseOffset` (`/10.0`), `ZeroBattCoeff`, `FullBattCoeff`, PID (`StartKI..MaxKP`) | Leitura na Fase 1; escrita PID na **Fase 5** |
| **`0x12`** | Config | `PolePairs` (`byte 4`, word escrita `0x14`), `MaxSpeed`, `RatedPower`, `RatedVoltage` (`/10.0`) | Preservar byte alto `unk14b` ao gravar `0x14` |
| **`0x18`** | Config | `RatedSpeed`, `MaxLineCurr` (`/4.0`, word escrita `0x19`), `cfg26l`/`cfg26h` (word escrita `0x1A`) | **Crítico (`BUG-03`):** usar RMW no word `0x1A` para preservar `FollowConfig`, `RXD`, `SpeedPulse` e `GearConfig` |
| **`0x1E`** | Config | `LowVolProtect` (`bytes 2..3`, `/10.0`) | Leitura na Fase 1; escrita na **Fase 5** |
| **`0x24` / `0x2A`** | Config | `0x24`: `CustomMaxLineCurr`, `BackSpeed`, `LowSpeed` · `0x2A`: `MaxPhaseCurr` (`bytes 6..7`, `/4.0`, word escrita `0x2D`) | **Crítico (`BUG-04`):** corrigir leitura de `MaxPhaseCurr` de `0x24+4` para `0x2A+6` (e bloco 7 no `.HEB`) |
| **`0x30`** | Config | `StopBackCurr` (word `0x30`), `MaxBackCurr` (word `0x31`) | Mantido |
| **`0x82`** | Config/Info | `ThrottleVoltage` (`* 0.01`), limites de temperatura motor/MOSFET, versões HW/SW | Verificar `ThrottleVoltage` na Fase 0 (`BUG-05`) |
| **`0x88`..`0x9A`** | Tabelas | `Ratio` (20 pontos: `min`, `500..9000`, `max`) e `nRatio` (`n0..n19`) + `AN`/`LM` | Exibir todos os 20 pontos (`BUG-10`); escrita na **Fase 5** |
| **`0xA0`** | SysCmd | Word `0xA0`: `0x88` + comando (`0x02` AutoLearn, `0x03` Cancel, `0x06` GatherData, `0x08` FactoryReset) | Validar `byte1` (`flags=3` -> `0xC6`) na Fase 0 (`BUG-02`); exigir confirmação dupla na Fase 3 |

---

## 6. Plano de Execução por Fases

### Fase 0 — Ambiente (`.NET 10 SDK`) e Captura de Referência

**Objetivo:** Preparar o SDK de build/testes e capturar evidências binárias reais da controladora **ND72450** para eliminar todas as incertezas de protocolo antes de escrever código C#.

**Pré-requisitos:** Acesso físico ao adaptador USB-TTL e à controladora ND72450 da equipe em bancada, mais o software Python atual (`Telemetria_2026/Fardriver_pro/`) e/ou software oficial Fardriver para captura de escrita.

**Checklist de Tarefas:**
- [x] Instalar o **.NET 10 SDK (x64)** na máquina de desenvolvimento (`dotnet-sdk 10.0.404` instalado em `%LocalAppData%\Microsoft\dotnet` via script oficial `dotnet-install.ps1` após erro 50 de elevação no `winget`).
- [x] Preparar ferramenta de captura somente-leitura e pasta de evidências em `Telemetria_2027/FardriverPro/tools/capture_fardriver.py` e `fixtures/README.md`.
- [ ] Capturar um dump hexadecimal bruto contínuo (~60 s a 19200 bps 8N1) em 3 estados: motor parado, aceleração progressiva (0% -> 100%) e acionamento de freio.
- [ ] Exportar **2 ou 3 arquivos `.HEB` reais** da controladora da equipe (incluindo um com alteração conhecida de `MaxPhaseCurr` e `MaxLineCurr`).
- [ ] Capturar os bytes TX reais enviados durante alteração benigna de parâmetro e comparar o `byte1` (`flags=1` vs. `flags=3` — **BUG-02**) e o keep-alive (**BUG-07**).
- [ ] Confirmar nos bytes capturados qual registrador reflete o acelerador (`Addr82` vs. `AddrE8` — **BUG-05**) e confirmar os offsets reais no `.HEB` (**BUG-04**, **BUG-06** e **BUG-12**).
- [ ] Armazenar as capturas anonimizadas em `Telemetria_2027/FardriverPro/fixtures/`.

**Critérios de Aceite (Gate 0 -> 1):**
- `dotnet --info` exibe `.NET SDK 10.x` funcional.
- Existem em `fixtures/` ao menos 1 dump serial multi-estado e 2 arquivos `.HEB` reais, com os 5 pontos de protocolo (`BUG-02`, `BUG-04`, `BUG-05`, `BUG-06`, `BUG-07`) documentados como confirmados.

**Verificação:** Executar `dotnet --info` no terminal e inspecionar o log de captura com script de conferência somente-leitura.

---

### Fase 1 — Fundação: `Core`, `Protocol` e `Tests` (Somente Leitura + Persistência CSV)

**Objetivo:** Implementar toda a camada de domínio, parser `.HEB`, gravador contínuo em disco e transporte serial **somente leitura**, garantindo fidelidade absoluta frente aos dados reais da Fase 0.

**Pré-requisitos:** Gate da Fase 0 aprovado.

**Checklist de Tarefas:**
- [x] Criar `Telemetria_2027/FardriverPro/FardriverPro.sln`, `Directory.Build.props` (`Nullable=enable`, `ImplicitUsings=enable`, `LangVersion=latest`) e os projetos `FardriverPro.Core`, `FardriverPro.Protocol` e `FardriverPro.Tests`.
- [x] Portar `Crc16.cs`, `FardriverRegisters.cs`, `FardriverFrameParser.cs` e `FardriverCodec.cs` aplicando as correções de leitura (`BUG-04`, `BUG-05`, `BUG-06`, `BUG-10`, `BUG-12`).
- [x] Portar `HebParser.cs` com `BinaryPrimitives` *(testado com massa sintética; pendente validação cruzada com arquivos `.HEB` reais da Fase 0)*.
- [x] Implementar `SessionCsvRecorder` (gravação contínua em disco por amostra + flush seguro), `ProfileStore`, `AppSettingsStore`, `WriteAuditLogger` e `SyntheticTelemetrySource`.
- [x] Implementar `ISerialPortAdapter` e `SerialTransport` (19200 8N1, fila única TX apenas com keep-alive 1 Hz, **sem `SysCmd 0x06` no connect** (`BUG-07`), watchdog de 3 s emitindo estado `Stale` sem bloquear threads (`BUG-08`)).
- [x] Escrever suíte `xUnit` cobrindo CRC16, ressincronização com ruído/fragmentação, decode dos blocos corrigidos, parsing/geração de `.HEB`, estado `Stale` do watchdog e persistência CSV (11/11 testes aprovados; falta incluir fixtures reais da Fase 0).

**Critérios de Aceite (Gate 1 -> 2):**
- `dotnet test` passa com **100% de sucesso**, validando igualdade exata nos valores decodificados das fixtures da Fase 0.
- Teste em bancada via console/CLI de diagnóstico lendo a ND72450 por **15 minutos contínuos** sem perda de sincronismo, sem exceções de thread e gerando CSV contínuo íntegro em disco.

**Verificação:** `dotnet build` e `dotnet test` na raiz de `Telemetria_2027/FardriverPro/` + captura de log de 15 minutos na bancada.

---

### Fase 2 — Interface WPF (`FardriverPro.Ui`) em Modo Somente Leitura + `--demo` + Relatório Offline

**Objetivo:** Entregar a interface gráfica completa em WPF em modo **estritamente somente leitura**, com tema claro/escuro, gráficos fluidos, modo `--demo` e geração de relatório 100% offline.

**Pré-requisitos:** Gate da Fase 1 aprovado.

**Checklist de Tarefas:**
- [x] Criar `FardriverPro.Ui` (`net10.0-windows`, `UseWPF=true`) com `Theme.cs` (tokens Claro/Escuro/Sistema), `Motion.cs` (respeitando animações do Windows) e `App.xaml.cs` (instância única via `Mutex`, parser `--demo`, tratador global de exceções).
- [x] Implementar os controles reutilizáveis: `MetricCard`, `HallSensorsControl`, `StatusPill` e `StaleBanner` ("Sem pacotes válidos há X,X s" diferenciando claramente `0 RPM` real de perda de link).
- [x] Montar `MainWindow` (sidebar + 4 abas) e os ViewModels/Views:
  - `DashboardView`: 10 KPIs + 3 gráficos em tempo real via `ScottPlot.WPF` (Tensão, Corrente Linha, RPM) com janela deslizante de 10 s a 10 Hz+.
  - `ParamsView`: leitura completa dos parâmetros da controladora, tabela `Ratio` e `nRatio` com **20 linhas completas** (`BUG-10`), presets de PID para visualização, importação `.HEB` e salvar/carregar perfil `.JSON` (escrita na controladora bloqueada até a Fase 3).
  - `ErrorLogView`: histórico thread-safe de falhas da sessão com filtro/limpeza.
  - `DataCollectionView`: casca informativa indicando que o recurso entra na **Fase 5 (v2)**.
- [x] Implementar `HtmlReportGenerator` **100% offline** (`BUG-09`: Chart.js `4.4.7` embarcado inline, `logo.png` em Base64, sumário de falhas reais da sessão) e exportação CSV sob demanda (complementar à gravação contínua).

**Critérios de Aceite (Gate 2 -> 3):**
- `FardriverPro.Ui.exe --demo` executa estável nos temas **Claro** e **Escuro**, sem queda de frame nem vazamento de memória em janela de 30 minutos.
- Relatório HTML exportado abre e renderiza todos os gráficos e o logotipo **com Wi-Fi/rede desligados**.
- Validação em bancada rodando **lado a lado** com o app Python atual confirmando consistência de RPM, tensão, corrente, temperaturas e sensores Hall (com as correções já documentadas de `Throttle` e `MaxPhaseCurr`).

**Verificação:** Execução em `--demo` + inspeção visual nos dois temas + teste offline do HTML gerado + sessão comparativa de bancada contra `Telemetria_2026/Fardriver_pro/`.

---

### Fase 2.5 — Design System e Acabamento Visual Profissional (Nível Joule)

**Objetivo:** Elevar a UI WPF do MVP funcional da Fase 2 para um **design system coeso de instrumentação de bancada/pista** (mesmo nível visual e ergonômico do **Joule**), eliminando estilos padrão do Windows (`Aero/Luna`) que quebram contraste no tema escuro ou geram ruído visual em alta taxa de atualização.

**Pré-requisitos:** Estrutura de views e ViewModels da Fase 2 compilando e funcional em `--demo`.

**Checklist de Tarefas:**
- [x] **Marca, Tipografia e Window Chrome (`MainWindow`, `Fonts/Geist-SemiBold.ttf`):** barra de título `42 px` com `WindowChrome`, nome em `Geist-SemiBold` + ponto âmbar solar `Brand.Dot`, pílula ao vivo brilhante e rodapé estilo Joule (`Divider` + `"atualiza sozinho · 10 Hz"`).
- [x] **Paleta Leviatã Naval & Solar sobre base Joule (`Theme.cs`):** tokens estruturais de alto contraste para **Escuro (Ardósia Abissal/Naval `#0B111E`/`#111A2E`)**, **Claro (Branco Técnico `#F1F5F9`/`#FFFFFF`)** e **Sistema**, com Ciano/Cobalto de propulsão (`#38BDF8` / `#0284C7`), Âmbar Solar (`#FBBF24` / `#D97706`), Esmeralda náutico (`#34D399` / `#059669`) e Coral-Rubi (`#FB7185` / `#E11D48`).
- [x] **Motor de Micro-interações (`Motion.cs`):** curvas `QuinticEase` Out / `CubicEase` In e attached properties `Motion.Hover`, `Motion.Press`, `Motion.Switch` (`40×20` deslizante), `Motion.EnterView` e `Motion.Stagger` respeitando `SystemParameters.ClientAreaAnimation`.
- [x] **Ícones Silhueta e Controles (`Icons.cs`, `RingArc.cs`, `Styles/Controls.xaml`):** ícones vetoriais `20×20` dentro de `TileBox`, anéis `RingArc` animados nos cards principais (RPM e SOC), controles segmentados (`SegmentTrack` + `Segment`) na navegação e seletor de tema, `ScrollBar` fina (`4 px -> 6 px`), `TextBox`, `ComboBox`, `GroupBox` e `DataGrid`.
- [x] **Cards e Gráficos (`MetricCard`, `ScottPlot.WPF`):** valores em `Segoe UI Variable Display` (`Typography.NumeralAlignment="Tabular"`), barra de nível `Ember` ciano/cobalto (`+ DropShadowEffect`) em todos os 10 KPIs e gráficos `ScottPlot.WPF` harmonizados com a paleta solar/rubi/propulsão.

**Critérios de Aceite (Gate 2.5 -> 3):**
- Zero controles com aparência padrão branca/cinza do Windows vazando no tema Escuro (`TextBox`, `ComboBox`, `TabControl`, `DataGrid`, `ScrollBar` e `WindowChrome` 100% integrados).
- Números dos 10 `MetricCard`s permanecem horizontalmente imóveis durante variações contínuas a 10 Hz em `--demo`.
- Alternância em tempo real entre **Escuro**, **Claro** e **Sistema** sem artefatos visuais nem perda de legibilidade nos gráficos `ScottPlot.WPF`.

**Verificação:** Inspeção visual em `--demo` nos temas **Escuro** e **Claro** cobrindo todas as 4 abas (`Dashboard`, `Parâmetros`, `Coleta de Dados`, `Erros`) e verificação de contraste/foco de teclado (`Tab`).

---

### Fase 3 — Porta Única de Escrita (`FardriverWriter`) — Parâmetros Básicos e Manutenção

**Objetivo:** Habilitar a escrita segura dos parâmetros básicos (`MaxLineCurr`, `MaxPhaseCurr`, `StopBackCurr`/`MaxBackCurr`, `PolePairs`, `ThrottleResponse`/`WeakA`) e comandos de sistema básicos (`Auto-Learn`, `Cancelar Learn`, `Factory Reset`) exclusivamente através do `FardriverWriter`.

**Pré-requisitos:** Gate da Fase 2 aprovado e `BUG-02` / `BUG-03` verificados na Fase 0.

**Checklist de Tarefas:**
- [x] Implementar `FardriverWriter` cumprindo integralmente as **7 regras de segurança** da Seção 4.3 (link `ConnectedLive`, trava de sessão, limites físicos, RMW obrigatório em `0x1A`/`0x14`, `SemaphoreSlim`, confirmação dupla para `Auto-Learn`/`Factory Reset`, auditoria em `WriteAuditLogger`) — com trava adicional `AllowPhysicalHardwareWrites = false` protegendo portas COM físicas até o fechamento da Fase 0.
- [x] Habilitar na UI (`MainWindow` / `ParamsView`): painel do `FardriverWriter` com trava de desbloqueio, `"Gravar Básicos na Controladora"`, diálogos de confirmação dupla para `Auto-Learn` / `Cancelar Learn` / `Factory Reset`, editor de curva `Ratio/Regen` 20 pts, exportação/comparação `.HEB` (Diff) e `ND72450 Virtual (Loopback)` na seleção de portas.
- [x] Escrever testes unitários exaustivos (`FardriverWriterTests`) para o `FardriverWriter`: bloqueio quando travado, bloqueio pela guarda Fase 0 em COM física, rejeição fora de faixa, preservação bit-a-bit no RMW de `0x1A` e `0x14`, validação de frames TX/CRC16 frente ao `fardriver_controller.hpp` e exigência de confirmação dupla.
- [x] Executar teste em **loopback serial virtual** (`VirtualFardriverPort`) validando frames TX, RMW e read-back em memória antes de conectar na controladora real.
- [ ] Executar validação controlada na bancada: fechar Fase 0 (`BUG-02`), gerar backup `.HEB` prévio -> alterar parâmetro benigno (ex.: `MaxLineCurr` em ±5 A) -> verificar log em `WriteAuditLogger` -> desconectar/reconectar e confirmar leitura persistida.

**Critérios de Aceite (Gate 3 -> 4):**
- 100% dos testes unitários de segurança e RMW passam (`dotnet test`).
- Inspeção em loopback confirma igualdade byte-a-byte de todos os frames TX gerados.
- Teste controlado na ND72450 confirma gravação e leitura de retorno sem corromper `FollowConfig`, `SpeedPulse`, `GearConfig` ou demais registradores adjacentes.

**Verificação:** `dotnet test`, auditoria do arquivo de log gerado pelo `WriteAuditLogger` e conferência da leitura pós-gravação na ND72450.

---

### Fase 4 — Empacotamento, Auto-Update (Velopack) e Transição de Bancada

**Objetivo:** Empacotar o aplicativo `win-x64` com instalador sem administrador e atualização automática, validar estabilidade prolongada e concluir a substituição do executável PyInstaller.

**Pré-requisitos:** Gate da Fase 3 aprovado e janela de testes fora de véspera de competição.

**Checklist de Tarefas:**
- [x] Configurar perfil de publicação `win-x64` (`WinX64SingleFile.pubxml` + `scripts/publish_win_x64.ps1`):
  - `PublishSingleFile=true`
  - `SelfContained=true`
  - `EnableCompressionInSingleFile=false` (menor consumo de RAM e inicialização mais rápida)
- [ ] Integrar **Velopack** no `App.xaml.cs` e validar release (`vpk pack`) gerando `Setup.exe` sem privilégios de administrador e pacotes delta/completos para GitHub Releases *(script `publish_win_x64.ps1 -PackVelopack` já preparado)*.
- [ ] Executar teste de **burn-in contínuo de 1 hora** em bancada conectado à ND72450: monitorar uso de memória, CPU em notebook Ryzen 7, integridade do CSV contínuo em disco, desconexão/reconexão intencional do cabo USB e geração de relatório HTML offline ao final da sessão.
- [ ] Testar o fluxo completo de instalação em máquina limpa (ou usuário padrão sem admin) e upgrade automático de versão `v1.0.0 -> v1.0.1` via Velopack.
- [ ] Documentar no `readme.md` a transição oficial para `Telemetria_2027/FardriverPro/` e arquivar o executável PyInstaller apenas após aprovação da equipe em ciclo completo de bancada.

**Critérios de Aceite (Gate 4 — Pronto para Produção):**
- Burn-in de 1 h concluído sem crashes, sem perda de amostras no CSV contínuo e com consumo estável de memória.
- Instalação limpa sem UAC/admin e atualização automática via Velopack testadas com sucesso.

**Verificação:** Relatório de burn-in + teste de instalação/upgrade + tag de release validada.

---

### Fase 5 (v2 — Pós-Migração) — Escrita Completa da Aba Parâmetros e Coleta de 2048 Amostras

**Objetivo:** Completar os dois recursos que hoje estão inacabados no próprio sistema Python (`BUG-11`), sem bloquear a entrada em produção das Fases 1–4.

**Pré-requisitos:** App em produção aprovado na Fase 4 + nova sessão dedicada de engenharia reversa na bancada.

**Checklist de Tarefas:**
- [ ] Capturar e validar na bancada o fluxo de escrita em lote da flash (`SaveParameters` com `byte1 = 0xFE` e bloco `0x138` visto em `fardriver_controller.hpp:146-159`, ou escrita palavra-a-palavra) para PID, proteções térmicas/tensão, `TempSensor` e tabelas `Ratio`/`nRatio` de 20 pontos.
- [ ] Capturar e decodificar o protocolo completo de resposta da controladora após `SysCmd 0x06` (`gather_data`) para recuperar as **2048 amostras** de aceleração.
- [ ] Habilitar `"Gravar Tudo na Controladora"` na `ParamsView` (sob as mesmas travas, RMW e auditoria do `FardriverWriter`) e implementar o gráfico interativo + exportação CSV na `DataCollectionView`.
- [ ] Avaliar integração opcional com SQLite ou ponte para o ecossistema `Telemetria_2027` (Gêmeo Digital / Estação Base).

**Critérios de Aceite (Gate 5):**
- Captura de 2048 amostras exibida e exportável em CSV com validação em teste real de aceleração na bancada.
- Gravação completa de perfil (PID + tabelas 20 pontos + proteções) validada com backup `.HEB` antes/depois mostrando apenas os bytes esperados alterados.

---

## 7. Matriz de Riscos, Plano de Rollback e Regra de Ouro

### 7.1 Riscos e Mitigações

| Risco | Impacto | Probabilidade | Mitigação |
|---|---|---|---|
| **Sobrescrever bits críticos na flash (`0x1A` / `0x14`)** | Alto (controladora pode mudar marcha padrão, pulso ou comportamento de segurança) | Baixa (com RMW) | RMW obrigatório no `FardriverWriter`, proibição de gravar sem flash lida, backup `.HEB` antes de testes |
| **Divergência no frame TX (`flags=1` vs. `flags=3`)** | Médio (comando ignorado ou interpretado errado pela ND72450) | Média (até Fase 0) | Captura TX real na Fase 0 e comparação byte-a-byte antes da Fase 3 |
| **Desconexão ou ruído USB-TTL em alta carga** | Médio (perda de telemetria em teste) | Média | Watchdog com estado `Stale` explícito, ressincronização por CRC16 e gravação contínua em disco por amostra |
| **Regressão próxima a testes/competição** | Alto | Baixa | Manter `Telemetria_2026/Fardriver_pro/` congelado e preparar `dist/main.exe` com `pyinstaller main.spec` antes da prova. Também é possível executar `python main.py` no ambiente Python 2026. |

### 7.2 Regra de Ouro para Segurança

> [!CAUTION]
> **Nunca migrar ou habilitar comandos de escrita antes de validar 100% a leitura, a igualdade exata dos frames TX contra capturas reais da Fase 0 e o Read-Modify-Write dos registradores compartilhados.** Enquanto a equipe estiver em preparação imediata de pista ou competição, manter a versão Python/PyQt5 em `Telemetria_2026/Fardriver_pro/` como ferramenta oficial de bancada.

### 7.3 Checklist Obrigatório Antes de Qualquer Escrita em Bancada (Fase 3+)

- [ ] Backup `.HEB` atual da controladora salvo e validado fora do notebook de desenvolvimento.
- [ ] Motor sem carga mecânica ou roda devidamente suspensa e isolada (especialmente para `Auto-Learn`).
- [ ] Sessão em estado `ConnectedLive` há pelo menos 5 s com leitura de flash completa populada.
- [ ] Testes `dotnet test` da suíte `FardriverPro.Tests` 100% verdes no commit em teste.
- [ ] Log `WriteAuditLogger` ativo e verificado após o primeiro comando benigno.
