$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = 'Tls12'
Set-Location $PSScriptRoot
$base = 'https://nodejs.org/dist/latest-v22.x/'
$line = (Invoke-WebRequest -UseBasicParsing ($base + 'SHASUMS256.txt')).Content -split "`n" | Where-Object { $_ -match 'win-x64\.zip$' } | Select-Object -First 1
$name = ($line -split '\s+')[1]
Write-Host "Downloading $name"
Invoke-WebRequest -UseBasicParsing ($base + $name) -OutFile node22.zip
Expand-Archive node22.zip -DestinationPath .node_tmp -Force
Move-Item (Get-ChildItem .node_tmp | Select-Object -First 1).FullName .node
Remove-Item node22.zip
Remove-Item .node_tmp -Recurse -Force
