[CmdletBinding()]
param()

$root = Split-Path -Parent $PSScriptRoot
$issues = [System.Collections.Generic.List[string]]::new()
$required = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
$allowed = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'allowed-links.txt') -Encoding UTF8 |
    ForEach-Object { $_.Trim() } | Where-Object { $_ -and -not $_.StartsWith('#') }
$git = Get-Command git -ErrorAction SilentlyContinue
$privateNames = @()
if ($git) {
    $privateNames = @(& $git.Source -C $root log --all --format='%an%n%cn' 2>$null |
        Where-Object { $_ -match '^\p{L}+\s+\p{L}+' } | Sort-Object -Unique)
}

function Check-Asset([string]$reference, [string]$source, [bool]$cacheRequired = $false) {
    if ($reference -match '^(#|data:|https?://)') { return }
    $path = ($reference -split '[?#]', 2)[0] -replace '^\./', ''
    if ($path -notmatch '^[A-Za-z0-9._/-]+$' -or $path -match '(^/|(^|/)\.\.(/|$))') {
        $issues.Add("$source : путь должен быть относительным ($reference)")
        return
    }
    if (-not (Test-Path -LiteralPath (Join-Path $root $path) -PathType Leaf)) {
        $issues.Add("$source : файл отсутствует ($path)")
    }
    if ($cacheRequired) { [void]$required.Add($path) }
}

$files = @(Get-ChildItem -LiteralPath @((Join-Path $root 'js'), (Join-Path $root 'data'), (Join-Path $root 'css')) -File -Recurse)
$files += Get-Item -LiteralPath @((Join-Path $root 'index.html'), (Join-Path $root 'tests.html'), (Join-Path $root 'sw.js'), (Join-Path $root 'manifest.webmanifest'))
$node = Get-Command node -ErrorAction SilentlyContinue
foreach ($file in $files) {
    $relative = $file.FullName.Substring($root.Length + 1).Replace('\', '/')
    $content = Get-Content -Raw -LiteralPath $file.FullName -Encoding UTF8
    $lines = $content -split '\r?\n'
    for ($index = 0; $index -lt $lines.Length; $index++) {
        $line = $lines[$index]
        $location = "${relative}:$($index + 1)"
        if ($line -match '^\s*(import\b|export\b)' -or $line -match '\bimport\s*\(' -or
            $line -match 'type\s*=\s*["'']module["'']' -or $line -match '\bXMLHttpRequest\b' -or
            ($relative -ne 'sw.js' -and $line -match '\b(?:fetch|importScripts)\s*\(')) {
            $issues.Add("$location : запрещённая конструкция")
        }
        foreach ($link in [regex]::Matches($line, 'https?://[A-Za-z0-9.-]+(?::\d+)?', 'IgnoreCase')) {
            if (([uri]$link.Value).Host -notin $allowed) { $issues.Add("$location : домен вне списка — $($link.Value)") }
        }
        $declaredProjectAuthor = $relative -eq 'data/config.js' -and $line -match '^\s*author\s*:'
        if ($line -match '(?i)[a-z]:[\\/]+users[\\/]+|[\w.%+-]+@[\w.-]+\.[a-z]{2,}|^\s*author\s*:\s*["''][^"'']+["'']') {
            # UID в iCalendar содержит служебный локальный домен.
            $scrubbed = $line.Replace('@hockey-start.local', '')
            # Поле автора в конфигурации намеренно содержит указанное автором имя.
            if ($declaredProjectAuthor) { $scrubbed = 'author: ""' }
            if ($scrubbed -match '(?i)[a-z]:[\\/]+users[\\/]+|[\w.%+-]+@[\w.-]+\.[a-z]{2,}|^\s*author\s*:\s*["''][^"'']+["'']') {
                $issues.Add("$location : возможные личные данные (значение скрыто)")
            }
        }
        foreach ($name in $privateNames) {
            if ($declaredProjectAuthor) { break }
            if ($line -match ('(?<![\p{L}\p{N}])' + [regex]::Escape($name) + '(?![\p{L}\p{N}])')) {
                $issues.Add("$location : совпадение с именем автора Git (значение скрыто)")
                break
            }
        }
    }
    if ($relative -in @('index.html', 'tests.html')) {
        foreach ($match in [regex]::Matches($content, '\b(?:src|href)\s*=\s*["'']([^"'']+)["'']')) {
            Check-Asset $match.Groups[1].Value $relative ($relative -eq 'index.html')
        }
        foreach ($match in [regex]::Matches($content, 'property="og:image"\s+content="https://mishkaskk\.github\.io/hockey-start/([^"]+)"')) {
            Check-Asset $match.Groups[1].Value $relative $true
        }
    }
    if ($file.Extension -eq '.js' -and $node) {
        & $node.Source --check $file.FullName
        if ($LASTEXITCODE -ne 0) { $issues.Add("$relative : ошибка синтаксиса JavaScript") }
    }
}

try {
    $manifest = Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $root 'manifest.webmanifest') | ConvertFrom-Json
    foreach ($icon in $manifest.icons) { Check-Asset $icon.src 'manifest.webmanifest' $true }
} catch { $issues.Add('manifest.webmanifest : ошибка JSON') }

$worker = Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $root 'sw.js')
$imageData = Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $root 'data/images.js')
foreach ($match in [regex]::Matches($imageData, '\["[A-Za-z0-9]+",\s*"([^"#?]+)')) {
    Check-Asset $match.Groups[1].Value 'data/images.js' $true
}
$precache = [regex]::Match($worker, '(?s)\bconst\s+PRECACHE\s*=\s*\[(.*?)\]')
if (-not $precache.Success) { $issues.Add('sw.js : не найден список PRECACHE') }
$cached = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
foreach ($match in [regex]::Matches($precache.Groups[1].Value, '["'']([^"'']+)["'']')) {
    $reference = $match.Groups[1].Value
    Check-Asset $reference 'sw.js'
    if ($reference -notmatch '^\./') { $issues.Add("sw.js : путь кеша должен начинаться с ./ ($reference)") }
    if (-not $cached.Add(($reference -replace '^\./', ''))) { $issues.Add("sw.js : дубликат в кеше ($reference)") }
}
[void]$required.Add('index.html')
foreach ($path in $required) {
    if (-not $cached.Contains($path)) { $issues.Add("sw.js : ресурс не включён в кеш ($path)") }
}

Write-Host "Проверено файлов: $($files.Count). Записей в кеше: $($cached.Count)."
if (-not $node) { Write-Host 'Node.js не найден. Проверка синтаксиса JavaScript пропущена.' }
if ($issues.Count) {
    $issues | ForEach-Object { Write-Host "Ошибка: $_" }
    exit 1
}
Write-Host 'Готово: запрещённых конструкций, отсутствующих ресурсов и потенциальных личных данных не найдено.'
exit 0
