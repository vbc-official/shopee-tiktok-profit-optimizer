# Shopee & TikTok Shop Vietnam Fee & Tax Schedule (2025/2026)

This reference documents the default Vietnam marketplace fee and tax parameters used by `shopee-tiktok-profit-optimizer`. Because category-level promotions and seller tier agreements vary, every rate can be overridden per SKU in CSV inputs or CLI flags.

## 1. Shopee Vietnam (Mall & Non-Mall)

| Fee Component | Vietnamese Name | Default Rate / Amount | Notes |
| --- | --- | --- | --- |
| Payment Fee | Phi thanh toan | `4.91%` of buyer payment | Applied to completed order value (includes 10% VAT on platform fee). |
| Fixed Platform Fee (Non-Mall) | Phi co dinh (Shop thuong) | `4.0%` of item price | Standard rate; certain electronics/FMCG categories range from `3.0%` to `4.5%`. |
| Fixed Platform Fee (Mall) | Phi co dinh (Shopee Mall) | `6.0%` of item price | Category-dependent (`1.5%` to `8.0%+` depending on vertical). |
| Freeship Xtra | Phi Freeship Xtra | `6.0%` (optional) | Capped per item according to active Shopee program rules (default cap `50,000` VND if enabled). |
| Voucher Xtra | Phi Voucher Xtra | `3.0%` (optional) | Capped per item (default cap `50,000` VND if enabled). |
| PiShip Fee | Phi PiShip | `1,620` VND / order (optional) | Flat per-order shipping protection/subsidy fee when enrolled (`0` VND if disabled). |

## 2. TikTok Shop Vietnam

| Fee Component | Vietnamese Name | Default Rate / Amount | Notes |
| --- | --- | --- | --- |
| Platform Commission | Phi hoa hong nen tang | `4.0%` (Non-Mall) / `6.0%` (Mall) | Category-specific; fashion, beauty, and accessories typically `4.0% - 7.0%`. |
| Transaction Fee | Phi giao dich | `5.0%` of buyer payment | Applied to order settlement value. |
| Affiliate Commission | Phi tiep thi lien ket | SKU-specific (`0% - 20%`) | Paid to creators/KOCs on attributed affiliate orders. |
| Shipping Fee Program (SFP) | Phi dich vu SFP | `4.5%` (optional) | Charged when seller participates in TikTok Shop Free Shipping Program. |

## 3. Vietnam Tax Withholding & Obligations

Under Circular 40/2021/TT-BTC and Decree 117/2025/ND-CP marketplace withholding rules:

### A. Household Business / Individual Seller (`household_goods` / `household_service`)
- **Goods / E-commerce Retail (`household_goods`)**:
  - Value Added Tax (VAT / GTGT): `1.0%` of realized revenue
  - Personal Income Tax (PIT / TNCN): `0.5%` of realized revenue
  - Total tax withholding: `1.5%` of realized revenue
- **Services / Digital / F&B (`household_service`)**:
  - VAT: `1.5%` of realized revenue
  - PIT: `1.0%` of realized revenue
  - Total tax withholding: `2.5%` of realized revenue

### B. Corporate Seller (`corporate`)
- **VAT**: Configured net VAT burden or output rate (default `8.0%` or `10.0%` depending on item eligibility, or effective net VAT after input credit via `vat_rate`).
- **Corporate Income Tax (CIT / TNDN)**: `20.0%` (`cit_rate = 0.20`) applied only when pre-tax profit is positive (`max(0, pre_tax_profit) * 0.20`).

## 4. Operational & Risk Cost Factors

- **COGS (`gia_von`)**: Unit landed cost of goods sold.
- **Packaging (`chi_phi_dong_goi`)**: Box, bubble wrap, tape, thank-you card, and label per dispatched parcel.
- **Return / Refund Rate (`ty_le_hoan_hang`)**: Percentage of dispatched orders that are returned or failed delivery (`0.00` to `0.99`). Returned orders still incur outbound packaging and non-refundable logistics/PiShip costs, reducing realized revenue per dispatched order.
- **Ad Spend (`chi_phi_quang_cao`)**: Direct Shopee Ads / TikTok GMV Max spend per dispatched order (or derived from target ROAS).
