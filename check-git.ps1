# Скрипт проверки установки Git
Write-Host "Проверка установки Git..." -ForegroundColor Cyan
Write-Host ""

# Проверка команды git
$gitCheck = Get-Command git -ErrorAction SilentlyContinue
if ($gitCheck) {
    try {
        $gitVersion = git --version 2>&1
        Write-Host "[OK] Git установлен!" -ForegroundColor Green
        Write-Host "Версия: $gitVersion" -ForegroundColor Green
        Write-Host ""
        Write-Host "Теперь вы можете выполнить:" -ForegroundColor Yellow
        Write-Host "  git init" -ForegroundColor White
    } catch {
        Write-Host "[ERROR] Ошибка при проверке версии Git" -ForegroundColor Red
    }
} else {
    Write-Host "[FAIL] Git НЕ установлен!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Для установки Git:" -ForegroundColor Yellow
    Write-Host "1. Перейдите на https://git-scm.com/download/win" -ForegroundColor White
    Write-Host "2. Скачайте и установите Git" -ForegroundColor White
    Write-Host "3. При установке выберите 'Git from the command line'" -ForegroundColor White
    Write-Host "4. Перезапустите PowerShell" -ForegroundColor White
}

Write-Host ""
Write-Host "Проверка PATH..." -ForegroundColor Cyan
$pathArray = $env:Path -split ';'
$gitPaths = $pathArray | Where-Object { $_.ToLower().Contains('git') }
if ($gitPaths) {
    Write-Host "[OK] Найдены пути Git в PATH:" -ForegroundColor Green
    $gitPaths | ForEach-Object { Write-Host "  $_" -ForegroundColor Gray }
} else {
    Write-Host "[INFO] Git не найден в PATH" -ForegroundColor Yellow
    Write-Host "   (Это нормально, если Git еще не установлен)" -ForegroundColor Gray
}
