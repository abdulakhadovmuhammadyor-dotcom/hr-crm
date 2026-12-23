# Запуск временного публичного URL через Cloudflare Quick Tunnel.
# Требуется запущенный dev-сервер на http://localhost:3000.
# Внимание: при каждом запуске генерируется новый адрес *.trycloudflare.com.

$ErrorActionPreference = "Stop"
$cloudflared = Join-Path $env:TEMP "hr-crm-cloudflared.exe"

if (-not (Test-Path $cloudflared)) {
  Write-Host "Скачивание cloudflared..."
  Invoke-WebRequest `
    -Uri "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe" `
    -OutFile $cloudflared `
    -UseBasicParsing
}

Write-Host "Запуск туннеля к http://localhost:3000 ..."
& $cloudflared tunnel --url http://localhost:3000 --no-autoupdate
