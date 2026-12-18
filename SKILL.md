---
name: shopee-tiktok-profit-optimizer
description: Tính lợi nhuận ròng Shopee & TikTok Shop Việt Nam, phí sàn (Phí thanh toán, Phí cố định, Freeship Xtra, Voucher Xtra, PiShip, Hoa hồng, Giao dịch, Affiliate, SFP), thuế khấu trừ Việt Nam (GTGT/TNCN hộ kinh doanh và GTGT/TNDN doanh nghiệp), ROAS hòa vốn, giá bán mục tiêu và kiểm toán lợi nhuận SKU hàng loạt từ CSV. Sử dụng khi phân tích kinh tế đơn vị thương mại điện tử Việt Nam, định giá SKU, mô phỏng độ nhạy ROAS hoặc kiểm toán sản phẩm lỗ và hoàn hàng cao.
---

# Tối ưu Lợi nhuận Shopee & TikTok Shop Việt Nam

Sử dụng skill này để tính toán chính xác kinh tế đơn vị trên từng đơn hàng, phí sàn thương mại điện tử Việt Nam, nghĩa vụ thuế, ROAS hòa vốn, giá bán theo biên lợi nhuận mục tiêu và kiểm toán lợi nhuận hàng loạt theo SKU cho Shopee (Mall & Thường) và TikTok Shop Việt Nam.

## Khi nào kích hoạt

- Kiểm toán danh mục SKU Shopee hoặc TikTok Shop Việt Nam từ file CSV về lợi nhuận ròng, biên lợi nhuận và rủi ro hoàn hàng.
- Tính ROAS hòa vốn hoặc ROAS mục tiêu cho chiến dịch Shopee Ads / TikTok GMV Max.
- Mô phỏng điều chỉnh giá bán (`-10%` đến `+10%`) và các kịch bản hiệu suất quảng cáo.
- So sánh chế độ thuế hộ/cá nhân kinh doanh (`1,0% GTGT + 0,5% TNCN` hoặc `1,5% GTGT + 1,0% TNCN`) với chế độ doanh nghiệp GTGT/TNDN (`20%`).

## Tài liệu tham khảo cốt lõi

- Biểu phí và thuế: `references/shopee-tiktok-fee-schedule-vn.md`
- Mô hình toán học và công thức ROAS: `references/break-even-roas-formula.md`
- CSV mẫu và mẫu báo cáo HTML: `templates/sample_skus.csv`, `templates/profit-report-template.html`

## Quy trình thực hiện

### 1. Tính lợi nhuận, phí sàn và thuế SKU hàng loạt (Python 3.12+)

Chạy `scripts/profit_calculator.py` trên file CSV:

```bash
python scripts/profit_calculator.py --input templates/sample_skus.csv --format table --target-margin 0.15
```

Các giá trị `--format` được hỗ trợ: `table`, `json`, `csv`, `html` (dùng `--output report.html` để lưu file).

### 2. Mô phỏng giá bán và độ nhạy ROAS (Node.js v26+ TypeScript)

Chạy trực tiếp `scripts/roas_simulator.ts` bằng Node.js v26 hỗ trợ TypeScript gốc:

```bash
node scripts/roas_simulator.ts --platform shopee --shop-type non_mall --price 289000 --cogs 115000 --freeship-xtra --voucher-xtra --piship 1620
```

### 3. Kiểm toán SKU lỗ và rủi ro hoàn hàng cao (Node.js v26+)

Chạy `scripts/sku_auditor.js` để gắn cờ các mặt hàng `LOSS_MAKING`, `HIGH_RETURN_RISK`, `LOW_MARGIN` và `AD_BURN_RISK`:

```bash
node scripts/sku_auditor.js --input templates/sample_skus.csv --max-return-rate 0.10 --min-margin 5.0
```

### 4. Script chạy kết hợp theo hệ điều hành

- POSIX / macOS / Linux / Git Bash: `bash scripts/run_profit_audit.sh templates/sample_skus.csv table 0.15`
- Windows PowerShell: `.\scripts\Invoke-ProfitAudit.ps1 -InputCsv .\templates\sample_skus.csv -Format table -TargetMargin 0.15`
