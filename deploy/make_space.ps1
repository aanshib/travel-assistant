# Builds a clean folder (..\tripledger-space) that you push to a Hugging Face Space.
# Run from the travel-assistant folder:   .\deploy\make_space.ps1
# Safe to run again: it updates the files and keeps the git history inside tripledger-space.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$out  = Join-Path (Split-Path -Parent $root) "tripledger-space"
$py   = Join-Path $root "backend\venv\Scripts\python.exe"

if (-not (Test-Path $py)) { throw "Cannot find backend\venv. Create the virtual environment first." }
New-Item -ItemType Directory -Force -Path $out | Out-Null

function Sync($from, $to, [string[]]$skipDirs, [string[]]$skipFiles) {
    & robocopy $from $to /MIR /XD @skipDirs /XF @skipFiles /NFL /NDL /NJH /NJS /NP | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "Copy failed for $from" }
}

Write-Host "Copying backend..."
Sync "$root\backend" "$out\backend" @("venv", ".venv", "__pycache__", ".pytest_cache", "evaluation", "tests") @(".env", ".auth_secret", "*.db", "*.pyc")
Write-Host "Building the website (npm)..."
Push-Location "$root\frontend"
& npm ci
if ($LASTEXITCODE -ne 0) { Pop-Location; throw "npm ci failed" }
& npm run build
if ($LASTEXITCODE -ne 0) { Pop-Location; throw "npm run build failed" }
Pop-Location
Write-Host "Copying the built website..."
Sync "$root\frontend\dist" "$out\frontend\dist" @() @()
Copy-Item "$PSScriptRoot\app.py" "$out\app.py" -Force

# Use exactly the package versions that work on your computer.
Write-Host "Pinning package versions from your virtual environment..."
$wanted = @("crewai","fastapi","uvicorn","pydantic","python-dotenv","httpx","ddgs","google-genai","litellm","sqlalchemy")
$pins = @()
foreach ($line in (& $py -m pip freeze)) {
    $name = ($line -split "==")[0].ToLower()
    if ($wanted -contains $name) {
        if ($name -eq "uvicorn") { $pins += ($line -replace "^uvicorn", "uvicorn[standard]") } else { $pins += $line }
    }
}
if (-not ($pins | Where-Object { $_ -like "google-genai*" })) { $pins += "google-genai" }
if (-not ($pins | Where-Object { $_ -like "crewai*" })) { throw "crewai is not installed in backend\venv" }
Set-Content -Path "$out\backend\requirements.txt" -Value $pins -Encoding ASCII

$readme = @"
---
title: Tripledger
colorFrom: blue
colorTo: green
sdk: gradio
sdk_version: 5.9.1
python_version: "3.10"
app_file: app.py
pinned: false
---

# Tripledger

AI travel planning and budget assistant (CrewAI agents, FastAPI, React).
Every price in a plan is marked as sourced or estimated.
"@
Set-Content -Path "$out\README.md" -Value $readme -Encoding ASCII

Write-Host ""
Write-Host "Done. Pinned packages:"; $pins | ForEach-Object { Write-Host "  $_" }
Write-Host ""
Write-Host "Folder ready: $out"
Write-Host "Next: see deploy\DEPLOY.md (step 4 onward)."
