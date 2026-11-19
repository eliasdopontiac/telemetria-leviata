# Fardriver Pro — .NET 10 LTS + WPF (`Telemetria_2027`)

Aplicação desktop em **C# / .NET 10 LTS + WPF** para diagnóstico e telemetria da controladora **Fardriver ND72450**, substituindo gradualmente a versão Python/PyQt5 (`Telemetria_2026/Fardriver_pro/`) conforme o [PLANO_MIGRACAO_WPF.md](../../Telemetria_2026/Fardriver_pro/PLANO_MIGRACAO_WPF.md).

## Estado Atual

- **Fase 0:** SDK `.NET 10.0.404` instalado em `%LocalAppData%\Microsoft\dotnet` + script de captura somente-leitura pronto em `tools/capture_fardriver.py`. *(Aguardando capturas físicas da ND72450 em `fixtures/`.)*
- **Fase 1:** `FardriverPro.Core`, `FardriverPro.Protocol` (somente leitura) e `FardriverPro.Tests` implementados.
- **Fase 2:** `FardriverPro.Ui` (WPF + `ScottPlot.WPF` + tema Claro/Escuro/Sistema + `--demo` + relatório HTML 100% offline) implementado em **modo estritamente somente leitura**.
- **Fases 3–5:** `FardriverWriter` (escrita), empacotamento Velopack e coleta 2048 amostras ficam para as próximas etapas após o fechamento da Fase 0 na bancada.

## Como Executar

```powershell
# Compilar e rodar testes unitários
& "$env:LOCALAPPDATA\Microsoft\dotnet\dotnet.exe" test FardriverPro.sln -c Release

# Abrir a interface WPF em modo demonstração offline (--demo)
& "$env:LOCALAPPDATA\Microsoft\dotnet\dotnet.exe" run --project src\FardriverPro.Ui\FardriverPro.Ui.csproj -c Release -- --demo
```

## Captura de Referência em Bancada (Fase 0)

```powershell
cd tools
..\..\..\..\Telemetria_2026\Fardriver_pro\.venv\Scripts\python.exe capture_fardriver.py --list
..\..\..\..\Telemetria_2026\Fardriver_pro\.venv\Scripts\python.exe capture_fardriver.py --port COMx --duration 60 --out ..\fixtures\telemetry_session_60s.bin
```
