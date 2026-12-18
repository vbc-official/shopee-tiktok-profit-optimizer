# Break-Even ROAS & Target Margin Formula

This document defines the exact mathematical model used across `profit_calculator.py`, `roas_simulator.ts`, and `sku_auditor.js`.

## 1. Per-Order Revenue & Cost Definitions

Given a SKU with:
- `selling_price` ($P$): Listed checkout price (VND)
- `seller_voucher` ($V$): Seller-funded discount voucher (VND)
- `effective_price` ($P_{\text{eff}} = \max(0, P - V)$): Net GMV per order
- `return_rate` ($r \in [0, 1)$): Fraction of dispatched orders returned/cancelled before settlement
- `realized_rate` ($s = 1 - r$): Fraction of dispatched orders successfully settled

### Realized Revenue per Dispatched Order
$$R_{\text{realized}} = P_{\text{eff}} \times (1 - r)$$

### Marketplace Fees (on settled orders)
Let $f_{\text{pay}}, f_{\text{fixed}}, f_{\text{fsx}}, f_{\text{vx}}, f_{\text{aff}}, f_{\text{sfp}}$ be the applicable percentage rates (expressed as decimals, e.g., `0.0491` for `4.91%`), with optional per-item caps on Freeship Xtra and Voucher Xtra:

$$\text{Fee}_{\text{pct}} = (f_{\text{pay}} + f_{\text{fixed}} + f_{\text{aff}} + f_{\text{sfp}}) \times P_{\text{eff}} + \min(f_{\text{fsx}} \times P_{\text{eff}}, \text{cap}_{\text{fsx}}) + \min(f_{\text{vx}} \times P_{\text{eff}}, \text{cap}_{\text{vx}})$$

Expected marketplace percentage fees per dispatched order:
$$\text{Fee}_{\text{mkt}} = \text{Fee}_{\text{pct}} \times (1 - r)$$

Flat per-order logistics/PiShip fee ($L_{\text{flat}}$) is incurred on dispatched orders:
$$L_{\text{total}} = L_{\text{flat}}$$

### Tax Cost
- **Household / Individual Seller**:
  $$\text{Tax} = (t_{\text{vat}} + t_{\text{pit}}) \times R_{\text{realized}}$$
  where $t_{\text{vat}} \in \{0.01, 0.015\}$ and $t_{\text{pit}} \in \{0.005, 0.01\}$.

- **Corporate Seller**:
  Output/net VAT on realized revenue: $\text{VAT} = t_{\text{vat}} \times R_{\text{realized}}$, plus CIT ($t_{\text{cit}} = 0.20$) on positive pre-tax profit.

### Product & Fulfillment Costs
- Effective COGS (assuming undamaged returned stock is recovered):
  $$C_{\text{cogs}} = \text{cogs} \times (1 - r)$$
- Packaging cost per dispatched parcel:
  $$C_{\text{pack}} = \text{packaging\_cost}$$

## 2. Contribution Margin Before Ads

$$\text{CM}_{\text{before\_ads}} = R_{\text{realized}} - \text{Fee}_{\text{mkt}} - \text{VAT}_{\text{or\_tax}} - C_{\text{cogs}} - C_{\text{pack}} - L_{\text{total}}$$

For corporate sellers, pre-tax contribution margin before CIT is evaluated first, and CIT is applied when net profit before tax > 0.

Contribution margin ratio relative to GMV ($P_{\text{eff}}$):
$$\text{CM\_ratio} = \frac{\text{CM}_{\text{before\_ads}}}{P_{\text{eff}}}$$

## 3. Break-Even ROAS (`ROAS hoa von`)

In Shopee Ads and TikTok GMV Max, ROAS is defined as:
$$\text{ROAS} = \frac{\text{GMV}}{\text{Ad Spend}} = \frac{P_{\text{eff}}}{\text{Ad Spend per Order}}$$

At break-even, $\text{Net Profit} = 0$, so maximum allowable ad spend per order (Break-even CPA) equals $\text{CM}_{\text{before\_ads}}$:

$$\text{ROAS}_{\text{break-even}} = \frac{P_{\text{eff}}}{\text{CM}_{\text{before\_ads}}} = \frac{1}{\text{CM\_ratio}}$$

If $\text{CM}_{\text{before\_ads}} \le 0$, the SKU is **structurally unprofitable** even with zero ad spend ($\text{ROAS}_{\text{break-even}} = \infty$).

## 4. Target Margin Pricing & Target ROAS

To achieve a target net profit margin $m_{\text{target}}$ (as a fraction of $P_{\text{eff}}$) after ad spend:

$$\text{ROAS}_{\text{target}} = \frac{1}{\text{CM\_ratio} - m_{\text{target}}}$$

If $\text{CM\_ratio} \le m_{\text{target}}$, the target margin cannot be reached through ad efficiency alone; the seller must either raise `selling_price`, reduce `cogs`, or lower `return_rate` / `affiliate_rate`.
