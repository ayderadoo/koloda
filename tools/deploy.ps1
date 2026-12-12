# Публикация на GitHub Pages. Запуск: .\tools\deploy.ps1
$ErrorActionPreference = 'Continue'
$gh = 'C:\Program Files\GitHub CLI\gh.exe'
Set-Location (Join-Path $PSScriptRoot '..')

& $gh auth status
if ($LASTEXITCODE -ne 0) { throw 'Сначала войдите: gh auth login --web' }
& $gh auth setup-git

$login = & $gh api user --jq .login
$id = & $gh api user --jq .id
$repo = 'koloda'

# автор коммитов — анонимный адрес GitHub, без личной почты
git config user.name $login
git config user.email "$id+$login@users.noreply.github.com"

git add -A
git diff --cached --quiet
if ($LASTEXITCODE -ne 0) { git commit -q -m 'Публикация приложения' }

& $gh repo view "$login/$repo" *> $null
if ($LASTEXITCODE -ne 0) {
  & $gh repo create $repo --public --source . --remote origin --push --description 'Переписка из Telegram в коллекционной колоде карт'
} else {
  if (-not (git remote)) { git remote add origin "https://github.com/$login/$repo.git" }
  git push -u origin main
}

& $gh api "repos/$login/$repo/pages" *> $null
if ($LASTEXITCODE -ne 0) {
  & $gh api -X POST "repos/$login/$repo/pages" -f 'source[branch]=main' -f 'source[path]=/' | Out-Null
}
Write-Host ''
Write-Host "ГОТОВО: https://$login.github.io/$repo/" -ForegroundColor Green
Write-Host 'Первая сборка занимает 1-2 минуты.'
