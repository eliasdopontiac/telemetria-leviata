param(
    [string]$Version = "1.0.0-offline",
    [switch]$PackVelopack
)

$ErrorActionPreference = "Stop"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$rootDir = Split-Path -Parent $scriptDir
$uiProj = Join-Path $rootDir "src\FardriverPro.Ui\FardriverPro.Ui.csproj"
$publishDir = Join-Path $rootDir "artifacts\publish\win-x64"
$releasesDir = Join-Path $rootDir "artifacts\releases"

$dotnet = $null
$localDotnet = Join-Path $env:LOCALAPPDATA "Microsoft\dotnet\dotnet.exe"
$pathDotnet = Get-Command dotnet -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source

foreach ($candidate in @($localDotnet, $pathDotnet)) {
    if ($candidate -and (Test-Path $candidate)) {
        $sdks = & $candidate --list-sdks 2>$null
        if ($sdks -and $sdks.Count -gt 0) {
            $dotnet = $candidate
            break
        }
    }
}
if (-not $dotnet) { throw "Nenhum .NET SDK encontrado (verificado em %LocalAppData%\Microsoft\dotnet e PATH)." }

Write-Host "[1/3] Rodando suíte de testes unitários..." -ForegroundColor Cyan
& $dotnet test (Join-Path $rootDir "FardriverPro.sln") -c Release
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "[2/3] Publicando executável único win-x64 autocontido..." -ForegroundColor Cyan
if (Test-Path $publishDir) { Remove-Item $publishDir -Recurse -Force }
& $dotnet publish $uiProj -c Release -r win-x64 --self-contained true `
    /p:PublishSingleFile=true `
    /p:EnableCompressionInSingleFile=false `
    /p:IncludeNativeLibrariesForSelfExtract=true `
    /p:DebugType=none `
    /p:DebugSymbols=false `
    /p:Version=$Version `
    -o $publishDir
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "Publicado em: $publishDir" -ForegroundColor Green

if ($PackVelopack) {
    $vpk = Get-Command vpk -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source
    if (-not $vpk) {
        Write-Warning "CLI 'vpk' (Velopack) não encontrada. Instale com: dotnet tool install -g vpk"
        exit 0
    }

    Write-Host "[3/3] Gerando instalador sem-admin (Velopack)..." -ForegroundColor Cyan
    New-Item -ItemType Directory -Force -Path $releasesDir | Out-Null
    & $vpk pack --packId LeviataFardriverPro --packVersion $Version --packDir $publishDir --mainExe FardriverPro.exe --outputDir $releasesDir
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    Write-Host "Instalador Velopack gerado em: $releasesDir" -ForegroundColor Green
}
