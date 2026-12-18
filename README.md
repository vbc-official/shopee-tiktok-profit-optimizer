# Tối ưu Lợi nhuận Shopee & TikTok Shop Việt Nam

Bộ công cụ không phụ thuộc thư viện ngoài để tính toán kinh tế đơn vị (unit economics), phí sàn thương mại điện tử, thuế khấu trừ tại Việt Nam, ROAS hòa vốn và kiểm toán lợi nhuận hàng loạt theo SKU cho Shopee (Mall & Thường) và TikTok Shop Việt Nam (quy định 2025/2026).

## Tính năng chính

- **Động cơ tính phí Shopee Việt Nam**: Phí thanh toán, Phí cố định (Mall và Non-Mall), `Freeship Xtra`, `Voucher Xtra` và phí `PiShip` trên mỗi đơn hàng.
- **Động cơ tính phí TikTok Shop Việt Nam**: Phí hoa hồng nền tảng, Phí giao dịch, Phí tiếp thị liên kết (Affiliate) và Chương trình phí vận chuyển (`SFP`).
- **Chế độ thuế Việt Nam**:
  - `household_goods` (Hộ kinh doanh hàng hóa): `1,0%` GTGT + `0,5%` TNCN (tổng `1,5%` trên doanh thu thực nhận).
  - `household_service` (Hộ kinh doanh dịch vụ): `1,5%` GTGT + `1,0%` TNCN (tổng `2,5%` trên doanh thu thực nhận).
  - `corporate` (Doanh nghiệp): Thuế GTGT tùy chỉnh + `20%` thuế TNDN trên lợi nhuận trước thuế dương.
- **Kinh tế hoàn hàng và quảng cáo**: Tính toán tỷ lệ hoàn hàng/hoàn tiền, chi phí đóng gói, giá vốn hàng bán (COGS) và chi phí quảng cáo Shopee Ads / TikTok GMV Max.
- **ROAS hòa vốn và ROAS mục tiêu**: Tính chính xác `ROAS hòa vốn` (`Break-Even ROAS`), `ROAS mục tiêu` theo biên lợi nhuận ròng mong muốn và mô phỏng độ nhạy giá bán.
- **Không phụ thuộc thư viện ngoài**: Chạy thuần bằng Python 3.12 stdlib, Node.js v26 (ESM và TypeScript gốc), POSIX Bash và Windows PowerShell.

## Cấu trúc thư mục

- `scripts/profit_calculator.py`: Công cụ tính lợi nhuận, phí sàn, thuế và ROAS hòa vốn hàng loạt từ CSV (`table`, `json`, `csv`, `html`).
- `scripts/roas_simulator.ts`: Công cụ CLI Node.js v26 TypeScript mô phỏng độ nhạy giá bán và các ngưỡng ROAS.
- `scripts/sku_auditor.js`: Công cụ CLI Node.js cảnh báo các SKU thuộc nhóm `LOSS_MAKING` (lỗ), `HIGH_RETURN_RISK` (rủi ro hoàn cao), `LOW_MARGIN` (biên mỏng) và `AD_BURN_RISK` (đốt tiền quảng cáo).
- `scripts/run_profit_audit.sh`: Script POSIX Bash chạy kết hợp tính toán hàng loạt và kiểm toán SKU.
- `scripts/Invoke-ProfitAudit.ps1`: Script Windows PowerShell chạy kết hợp tính toán hàng loạt và kiểm toán SKU.
- `references/shopee-tiktok-fee-schedule-vn.md`: Biểu phí sàn và thuế Shopee & TikTok Shop Việt Nam 2025/2026.
- `references/break-even-roas-formula.md`: Công thức toán học cho doanh thu thực nhận, biên đóng góp và ROAS hòa vốn.
- `templates/sample_skus.csv`: Danh mục SKU mẫu để kiểm thử (`SKU-001` đến `SKU-006`).
- `templates/profit-report-template.html`: Mẫu báo cáo HTML cho kết quả kiểm toán hàng loạt.

## Hướng dẫn nhanh

### Tính lợi nhuận SKU hàng loạt (Python 3.12+)

```bash
python scripts/profit_calculator.py --input templates/sample_skus.csv --format table
```

Xuất báo cáo HTML:

```bash
python scripts/profit_calculator.py --input templates/sample_skus.csv --format html --output profit-report.html
```

### Mô phỏng giá bán và độ nhạy ROAS (Node.js v26+)

```bash
node scripts/roas_simulator.ts
```

Với tham số SKU tùy chỉnh:

```bash
node scripts/roas_simulator.ts --platform tiktok --shop-type non_mall --price 350000 --voucher 15000 --cogs 110000 --affiliate 0.10 --sfp
```

### Kiểm toán SKU lỗ và rủi ro hoàn hàng (Node.js v26+)

```bash
node scripts/sku_auditor.js --input templates/sample_skus.csv
```

### Script chạy tổng hợp

```bash
bash scripts/run_profit_audit.sh
```

```powershell
.\scripts\Invoke-ProfitAudit.ps1
```

## Giấy phép

Giấy phép MIT - Bản quyền (c) 2026 Cộng đồng Doanh nghiệp Việt Nam (VBC). Xem [LICENSE](LICENSE).

## Hệ sinh thái AI Skill VBC
- Khám phá và cài đặt nhanh toàn bộ **1.166+ AI Skill** của VBC tại: [vbc-skill-cli](https://github.com/vbc-official/vbc-skill-cli)
