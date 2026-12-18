#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"

INPUT_CSV="${1:-${REPO_ROOT}/templates/sample_skus.csv}"
FORMAT="${2:-table}"
TARGET_MARGIN="${3:-0.15}"

if command -v python3 >/dev/null 2>&1; then
  PYTHON_BIN="python3"
elif command -v python >/dev/null 2>&1; then
  PYTHON_BIN="python"
else
  echo "Error: python3 or python is required." >&2
  exit 1
fi

echo "=== 1. Batch Profit, Fee & Tax Calculation (${FORMAT}) ==="
"${PYTHON_BIN}" "${SCRIPT_DIR}/profit_calculator.py" \
  --input "${INPUT_CSV}" \
  --format "${FORMAT}" \
  --target-margin "${TARGET_MARGIN}"

if command -v node >/dev/null 2>&1; then
  echo ""
  echo "=== 2. SKU Loss & Return-Risk Audit ==="
  node "${SCRIPT_DIR}/sku_auditor.js" --input "${INPUT_CSV}"
else
  echo "Warning: node not found; skipping sku_auditor.js" >&2
fi
