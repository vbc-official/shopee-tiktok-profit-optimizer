---
name: shopee-tiktok-profit-optimizer
description: Calculates Shopee & TikTok Shop Vietnam net profit, marketplace fees (Payment, Fixed, Freeship Xtra, Voucher Xtra, PiShip, Commission, Transaction, Affiliate, SFP), Vietnam tax withholding (VAT/PIT for household sellers and VAT/CIT for corporate), break-even ROAS, target margin pricing, and batch SKU profitability audits from CSV. Use when analyzing Vietnam e-commerce unit economics, pricing SKUs, simulating ROAS sensitivity, or auditing loss-making and high-return-risk products.
---

# Shopee & TikTok Shop Vietnam Profit Optimizer

Use this skill to compute accurate per-order unit economics, Vietnam marketplace fees, tax obligations, break-even ROAS (`ROAS hoa von`), target margin pricing, and batch SKU profitability audits for Shopee (Mall & Non-Mall) and TikTok Shop Vietnam.

## When to Activate

- Auditing a catalog of Shopee or TikTok Shop Vietnam SKUs from CSV for net profit, margin, and return risk.
- Calculating break-even ROAS (`ROAS hoa von`) or target ROAS for Shopee Ads / TikTok GMV Max.
- Simulating selling price adjustments (`-10%` to `+10%`) and ad efficiency scenarios.
- Comparing household/individual seller tax withholding (`1.0% VAT + 0.5% PIT` or `1.5% VAT + 1.0% PIT`) against corporate VAT/CIT (`20%`).

## Core References

- Fee and tax schedule: `references/shopee-tiktok-fee-schedule-vn.md`
- Mathematical model and ROAS formulas: `references/break-even-roas-formula.md`
- Sample SKU CSV and HTML report template: `templates/sample_skus.csv`, `templates/profit-report-template.html`

## Workflows

### 1. Batch SKU Profit, Fee & Tax Calculation (Python 3.12+)

Run `scripts/profit_calculator.py` on a CSV file:

```bash
python scripts/profit_calculator.py --input templates/sample_skus.csv --format table --target-margin 0.15
```

Supported `--format` values: `table`, `json`, `csv`, `html` (use `--output report.html` to save).

### 2. Pricing & ROAS Sensitivity Simulation (Node.js v26+ TypeScript)

Run `scripts/roas_simulator.ts` directly with Node.js v26 native TypeScript execution:

```bash
node scripts/roas_simulator.ts --platform shopee --shop-type non_mall --price 289000 --cogs 115000 --freeship-xtra --voucher-xtra --piship 1620
```

### 3. Loss-Making & High-Return-Risk SKU Audit (Node.js v26+)

Run `scripts/sku_auditor.js` to flag `LOSS_MAKING`, `HIGH_RETURN_RISK`, `LOW_MARGIN`, and `AD_BURN_RISK` items:

```bash
node scripts/sku_auditor.js --input templates/sample_skus.csv --max-return-rate 0.10 --min-margin 5.0
```

### 4. Combined Shell Runners

- POSIX / macOS / Linux / Git Bash: `bash scripts/run_profit_audit.sh templates/sample_skus.csv table 0.15`
- Windows PowerShell: `.\scripts\Invoke-ProfitAudit.ps1 -InputCsv .\templates\sample_skus.csv -Format table -TargetMargin 0.15`
