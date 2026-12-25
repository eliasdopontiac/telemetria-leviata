# Fardriver Pro — .NET 10 LTS + WPF (`Telemetria_2027`)

Aplicação desktop em **C# / .NET 10 LTS + WPF** para diagnóstico, calibração offline e telemetria da controladora **Fardriver ND72450**, substituindo gradualmente a versão Python/PyQt5 (`Telemetria_2026/Fardriver_pro/`) conforme o [PLANO_MIGRACAO_WPF.md](../../Telemetria_2026/Fardriver_pro/PLANO_MIGRACAO_WPF.md).

## Estado Atual

- **Fase 0:** Script de captura somente-leitura disponível em `tools/capture_fardriver.py`. Capturas físicas da ND72450 pendentes em `fixtures/`.
- **Fase 1:** `FardriverPro.Core`, `FardriverPro.Protocol` e `FardriverPro.Tests` implementados (CRC16, ressincronização de frames, codec corrigido, `.HEB` leitura/escrita + diff, CSV contínuo e replay `.CSV`/`.BIN`).
- **Fase 2 & 2.5:** `FardriverPro.Ui` (WPF + `ScottPlot.WPF` + componentes inspirados no Joule + paleta do **site Leviatã e da estação de telemetria** nos modos Claro/Escuro/Sistema + `--demo` + replay offline com *scrubbing* + curva visual 20 pts `Ratio/Regen` + relatório HTML 100% offline com 5 gráficos e métricas de energia `Wh/Ah`).
- **Fase 3 (Infraestrutura pronta offline):** `FardriverWriter` implementado com as **7 regras de segurança** (trava de sessão, `ConnectedLive`, limites físicos, RMW em `0x1A`/`0x14`, `SemaphoreSlim`, confirmação dupla para `Auto-Learn`/`Factory Reset` e `WriteAuditLogger`) + **`ND72450 Virtual (Loopback)`** selecionável direto na lista de portas para testes ponta a ponta. Escrita em porta **COM física permanece bloqueada** (`AllowPhysicalHardwareWrites = false`) até o fechamento da Fase 0 na bancada.
- **Fase 4 (Empacotamento pronto offline):** perfil `WinX64SingleFile.pubxml` + script `scripts/publish_win_x64.ps1` para publicação `win-x64` autocontida e empacotamento Velopack (`-PackVelopack`). Falta apenas o burn-in de 1 h no hardware real.

## Como Executar

Execute os comandos no Windows, a partir de `Telemetria_2027/FardriverPro/`, com o SDK .NET 10 disponível no PATH.

```powershell
# Compilar e rodar testes unitários
dotnet test FardriverPro.sln -c Release

# Abrir a interface WPF em modo demonstração offline (--demo)
dotnet run --project src\FardriverPro.Ui\FardriverPro.Ui.csproj -c Release -- --demo

# Publicar executável único win-x64 (e opcionalmente gerar instalador Velopack com -PackVelopack)
.\scripts\publish_win_x64.ps1 -Version "1.0.0"
```

## Captura de Referência em Bancada (Fase 0)

Use o [plano de bancada da ND72450](PLANO_BANCADA_ND72450.md) para preparar a conexão, testar falhas e registrar os resultados.

Veja as [instruções de captura](fixtures/README.md#captura-somente-leitura) para listar as portas COM, registrar uma sessão serial e inspecionar um backup `.HEB`.
