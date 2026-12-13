# Оформляет бота через Telegram Bot API: название, описания, аватарка, кнопка приложения.
# Запуск: powershell -NoProfile -ExecutionPolicy Bypass -File tools\bot\setup-bot.ps1
# Токен вводится здесь же, никуда не сохраняется и на экран не выводится.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$dir = $PSScriptRoot
$t = Get-Content (Join-Path $dir 'texts.json') -Raw -Encoding UTF8 | ConvertFrom-Json

$sec = Read-Host 'Вставьте токен бота от @BotFather (символы не видны) и нажмите Enter' -AsSecureString
$token = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)).Trim()
if (-not $token) { throw 'Токен пустой' }
$api = "https://api.telegram.org/bot$token"

function Call($method, $body) {
  $json = $body | ConvertTo-Json -Depth 6 -Compress
  $bytes = [Text.Encoding]::UTF8.GetBytes($json)
  try {
    $r = Invoke-RestMethod -Uri "$api/$method" -Method Post -ContentType 'application/json; charset=utf-8' -Body $bytes
  } catch { $r = $null; Write-Host "  ✗ $method : $($_.ErrorDetails.Message)" -ForegroundColor Red; return }
  if ($r.ok) { Write-Host "  ✓ $method" -ForegroundColor Green } else { Write-Host "  ✗ $method : $($r.description)" -ForegroundColor Red }
  $r
}

$me = Call 'getMe' @{}
if (-not $me) { throw 'Токен не подошёл' }
Write-Host ("Бот: @" + $me.result.username)

Call 'setMyName' @{ name = $t.name } | Out-Null
Call 'setMyShortDescription' @{ short_description = $t.short_description } | Out-Null
Call 'setMyDescription' @{ description = $t.description } | Out-Null
Call 'setMyCommands' @{ commands = @(@{command='themes'; description='Выбрать тему колоды'}, @{command='start'; description='Открыть колоду'}) } | Out-Null
Call 'setChatMenuButton' @{ menu_button = @{ type = 'commands' } } | Out-Null

# аватарка: загрузка файла через multipart
$logo = Join-Path $dir 'logo.jpg'
$pj = Join-Path $env:TEMP 'koloda-photo.json'
[IO.File]::WriteAllText($pj, '{"type":"static","photo":"attach://pic"}')
$out = & curl.exe -s -X POST "$api/setMyProfilePhoto" -F "photo=<$pj" -F "pic=@$logo;type=image/jpeg"
Remove-Item $pj
if ($out -match '"ok":true') { Write-Host '  ✓ setMyProfilePhoto' -ForegroundColor Green } else { Write-Host "  ✗ setMyProfilePhoto : $out" -ForegroundColor Red }

$token = $null
Write-Host ''
Write-Host ("Готово. Откройте https://t.me/" + $me.result.username) -ForegroundColor Green
