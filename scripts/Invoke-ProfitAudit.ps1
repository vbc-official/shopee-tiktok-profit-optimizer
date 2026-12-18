<#
.SYNOPSIS
Runs the Shopee & TikTok Shop Vietnam profit calculation and SKU risk audit.

.DESCRIPTION
Executes profit_calculator.py and sku_auditor.js against an input SKU CSV file
(defaulting to templates/sample_skus.csv) with zero external dependencies.

.PARAMETER InputCsv
Path to the input SKU CSV file.

.PARAMETER Format
Output format for profit_calculator.py (table, json, csv, html).

.PARAMETER TargetMargin
Target net profit margin ratio for Target ROAS calculation (default: 0.15).

.PARAMETER OutputFile
Optional output file path for the generated report.
#>
[CmdletBinding()]
param(
    [Parameter(Position = 0)]
    [string]$InputCsv,

    [Parameter()]
    [ValidateSet("table", "json", "csv", "html")]
    [string]$Format = "table",

    [Parameter()]
    [double]$TargetMargin = 0.15,

    [Parameter()]
    [string]$OutputFile
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RepoRoot = Split-Path -Parent $ScriptDir

if ([string]::IsNullOrWhiteSpace($InputCsv)) {
    $InputCsv = Join-Path $RepoRoot "templates\sample_skus.csv"
}

if (-not (Test-Path -LiteralPath $InputCsv)) {
    throw "Input CSV not found: $InputCsv"
}

$PythonCmd = Get-Command python -ErrorAction SilentlyContinue
if (-not $PythonCmd) {
    $PythonCmd = Get-Command python3 -ErrorAction SilentlyContinue
}
if (-not $PythonCmd) {
    throw "Python 3.12+ is required on PATH."
}

$PyArgs = @(
    (Join-Path $ScriptDir "profit_calculator.py"),
    "--input", $InputCsv,
    "--format", $Format,
    "--target-margin", $TargetMargin.ToString([System.Globalization.CultureInfo]::InvariantCulture)
)

if (-not [string]::IsNullOrWhiteSpace($OutputFile)) {
    $PyArgs += @("--output", $OutputFile)
}

Write-Host "=== 1. Batch Profit, Fee & Tax Calculation ($Format) ===" -ForegroundColor Cyan
& $PythonCmd.Source @PyArgs
if ($LASTEXITCODE -ne 0) {
    exit $LASTEXITCODE
}

$NodeCmd = Get-Command node -ErrorAction SilentlyContinue
if ($NodeCmd) {
    Write-Host ""
    Write-Host "=== 2. SKU Loss & Return-Risk Audit ===" -ForegroundColor Cyan
    & $NodeCmd.Source (Join-Path $ScriptDir "sku_auditor.js") --input $InputCsv
    if ($LASTEXITCODE -ne 0) {
        exit $LASTEXITCODE
    }
}
else {
    Write-Warning "Node.js not found on PATH; skipping sku_auditor.js."
}
