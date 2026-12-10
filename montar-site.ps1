# Monta a pasta _site igual ao workflow de deploy (para wrangler dev e wrangler deploy).
$raiz = $PSScriptRoot
$site = Join-Path $raiz '_site'
if (Test-Path $site) { Remove-Item -Recurse -Force $site }
New-Item -ItemType Directory $site | Out-Null
Copy-Item (Join-Path $raiz 'index.html'), (Join-Path $raiz 'main.js'), (Join-Path $raiz 'styles.css'), (Join-Path $raiz 'scenes.css') $site
Copy-Item -Recurse (Join-Path $raiz 'assets') $site
$html = [IO.File]::ReadAllText((Join-Path $site 'index.html'))
$html = $html.Replace('https://umorgan.github.io/portfolio-umorgan/assets/avatar.jpg', 'https://umorgan.com.br/assets/avatar.jpg')
[IO.File]::WriteAllText((Join-Path $site 'index.html'), $html, (New-Object Text.UTF8Encoding $false))
Write-Output "_site pronto: $((Get-ChildItem $site -Recurse -File).Count) arquivos"
