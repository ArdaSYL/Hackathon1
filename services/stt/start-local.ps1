# Starts the local faster-whisper server for Birlikte on this computer's GPU (Windows).
# Usage (from the repo root):  .\services\stt\start-local.ps1
# Optional: -Venv <path to a venv with faster-whisper + requirements.txt>, -Port 8000, -Cpu
param(
  [string]$Venv = "C:\whisper-test\venv",
  [int]$Port = 8000,
  [switch]$Cpu
)

$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$envFile = Join-Path $here "..\..\.env.local"
$python = Join-Path $Venv "Scripts\python.exe"
if (-not (Test-Path $python)) { throw "Python not found in venv: $python" }

# The server checks the same key the app sends (FASTER_WHISPER_API_KEY in .env.local).
$key = ""
if (Test-Path $envFile) {
  $line = Get-Content $envFile | Where-Object { $_ -match '^FASTER_WHISPER_API_KEY=' } | Select-Object -First 1
  if ($line) { $key = ($line -split '=', 2)[1].Trim() }
}
if (-not $key) { Write-Warning "FASTER_WHISPER_API_KEY is empty in .env.local; the server will accept any request." }

$env:API_KEY = $key
if ($Cpu) {
  $env:DEVICE = "cpu"; $env:MODEL_SIZE = "small"; $env:COMPUTE_TYPE = "int8"
} else {
  $env:DEVICE = "cuda"; $env:MODEL_SIZE = "large-v3-turbo"; $env:COMPUTE_TYPE = "float16"
}

Write-Host "Birlikte STT: http://127.0.0.1:$Port  (device: $env:DEVICE, model: $env:MODEL_SIZE)"
Set-Location $here
& $python -m uvicorn main:app --host 127.0.0.1 --port $Port
