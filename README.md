# Shopee & TikTok Shop Vietnam Profit Optimizer

Zero-dependency unit-economics, marketplace fee, Vietnam tax withholding, break-even ROAS (`ROAS hoa von`), and batch SKU profitability toolkit for Shopee (Mall & Non-Mall) and TikTok Shop Vietnam (2025/2026 rules).

## Key Capabilities

- **Shopee Vietnam Fee Engine**: Payment fee (`Phi thanh toan`), Fixed platform fee (`Phi co dinh`, Mall vs Non-Mall), `Freeship Xtra`, `Voucher Xtra`, and `PiShip` per-order fees.
- **TikTok Shop Vietnam Fee Engine**: Platform commission (`Phi hoa hong nen tang`), Transaction fee (`Phi giao dich`), Affiliate commission (`Phi tiep thi lien ket`), and Shipping Fee Program (`SFP`).
- **Vietnam Tax Modes**:
  - `household_goods`: `1.0%` VAT + `0.5%` PIT (`1.5%` total withholding on realized revenue)
  - `household_service`: `1.5%` VAT + `1.0%` PIT (`2.5%` total withholding on realized revenue)
  - `corporate`: Configurable VAT + `20%` CIT on positive pre-tax profit
- **Return & Ad Economics**: Accounts for return/refund rate (`Ty le hoan hang`), packaging cost, COGS, and Shopee Ads / TikTok GMV Max ad spend.
- **Break-Even & Target ROAS**: Computes exact `Break-Even ROAS`, `Target ROAS` for a desired net margin, and price-sensitivity sweeps.
- **Zero External Dependencies**: Pure Python 3.12 stdlib, pure Node.js v26 (native ESM & TypeScript type-stripping), POSIX Bash, and Windows PowerShell.

## Repository Layout

- `scripts/profit_calculator.py`: Batch CSV profit, fee, tax, and break-even ROAS engine (`table`, `json`, `csv`, `html` outputs).
- `scripts/roas_simulator.ts`: Node.js v26 TypeScript CLI for price sensitivity and ROAS tier simulation.
- `scripts/sku_auditor.js`: Node.js CLI flagging `LOSS_MAKING`, `HIGH_RETURN_RISK`, `LOW_MARGIN`, and `AD_BURN_RISK` SKUs.
- `scripts/run_profit_audit.sh`: POSIX Bash runner combining batch calculation and SKU audit.
- `scripts/Invoke-ProfitAudit.ps1`: Windows PowerShell runner combining batch calculation and SKU audit.
- `references/shopee-tiktok-fee-schedule-vn.md`: 2025/2026 Shopee & TikTok Shop Vietnam fee and tax schedule.
- `references/break-even-roas-formula.md`: Mathematical formulas for realized revenue, contribution margin, and break-even ROAS.
- `templates/sample_skus.csv`: Synthetic sample catalog (`SKU-001` through `SKU-006`).
- `templates/profit-report-template.html`: HTML report template for batch audit output.

## Quick Start

### Batch SKU Profit Calculator (Python 3.12+)

```bash
python scripts/profit_calculator.py --input templates/sample_skus.csv --format table
```

Generate an HTML report:

```bash
python scripts/profit_calculator.py --input templates/sample_skus.csv --format html --output profit-report.html
```

### Pricing & ROAS Sensitivity Simulator (Node.js v26+)

```bash
node scripts/roas_simulator.ts
```

With custom SKU parameters:

```bash
node scripts/roas_simulator.ts --platform tiktok --shop-type non_mall --price 350000 --voucher 15000 --cogs 110000 --affiliate 0.10 --sfp
```

### SKU Loss & Return-Risk Auditor (Node.js v26+)

```bash
node scripts/sku_auditor.js --input templates/sample_skus.csv
```

### Shell Runners

```bash
bash scripts/run_profit_audit.sh
```

```powershell
.\scripts\Invoke-ProfitAudit.ps1
```

## License

MIT License - Copyright (c) 2026 VBC. See [LICENSE](LICENSE).
