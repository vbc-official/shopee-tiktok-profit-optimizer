#!/usr/bin/env python3
"""Batch SKU net profit, Vietnam marketplace fee, tax, and break-even ROAS calculator."""

from __future__ import annotations

import argparse
import csv
import datetime as dt
import html
import json
import math
import sys
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any


SHOPEE_DEFAULTS = {
    "payment_fee_rate": 0.0491,
    "fixed_fee_non_mall": 0.04,
    "fixed_fee_mall": 0.06,
    "freeship_xtra_rate": 0.06,
    "freeship_xtra_cap": 50000.0,
    "voucher_xtra_rate": 0.03,
    "voucher_xtra_cap": 50000.0,
}

TIKTOK_DEFAULTS = {
    "payment_fee_rate": 0.05,  # Transaction fee (Phi giao dich)
    "fixed_fee_non_mall": 0.04,  # Platform commission (Phi hoa hong nen tang)
    "fixed_fee_mall": 0.06,
    "sfp_rate": 0.045,
}

TAX_MODES = {
    "household_goods": {"vat_rate": 0.01, "pit_rate": 0.005, "cit_rate": 0.0},
    "household_service": {"vat_rate": 0.015, "pit_rate": 0.01, "cit_rate": 0.0},
    "corporate": {"vat_rate": 0.08, "pit_rate": 0.0, "cit_rate": 0.20},
}


@dataclass(frozen=True)
class SkuInput:
    """Normalized per-SKU input parameters."""

    sku: str
    name: str
    platform: str
    shop_type: str
    tax_mode: str
    selling_price: float
    seller_voucher: float
    cogs: float
    packaging_cost: float
    return_rate: float
    ad_spend_per_order: float
    freeship_xtra: bool
    voucher_xtra: bool
    piship_fee: float
    affiliate_rate: float
    sfp_enabled: bool
    fixed_fee_rate: float
    payment_fee_rate: float
    vat_rate: float
    pit_rate: float
    cit_rate: float


@dataclass(frozen=True)
class SkuResult:
    """Calculated profit, fee, tax, and ROAS metrics for one SKU."""

    sku: str
    name: str
    platform: str
    shop_type: str
    tax_mode: str
    effective_price: float
    realized_revenue: float
    marketplace_fees: float
    logistics_loss: float
    tax_total: float
    effective_cogs: float
    packaging_cost: float
    ad_spend_per_order: float
    contribution_before_ads: float
    net_profit: float
    net_margin_pct: float
    break_even_roas: float | None
    target_roas: float | None
    actual_roas: float | None
    return_rate_pct: float
    status: str


def _parse_bool(raw: str | None, default: bool = False) -> bool:
    if raw is None or raw.strip() == "":
        return default
    return raw.strip().lower() in {"1", "true", "yes", "y", "on"}


def _parse_float(raw: str | None, default: float) -> float:
    if raw is None or raw.strip() == "":
        return default
    return float(raw.strip())


def parse_sku_row(row: dict[str, str]) -> SkuInput:
    """Parse and apply platform/tax defaults to a CSV row."""
    platform = (row.get("platform") or "shopee").strip().lower()
    if platform not in {"shopee", "tiktok"}:
        raise ValueError(f"Unsupported platform '{platform}' for SKU {row.get('sku')}")

    shop_type = (row.get("shop_type") or "non_mall").strip().lower()
    if shop_type not in {"mall", "non_mall"}:
        raise ValueError(f"Unsupported shop_type '{shop_type}' for SKU {row.get('sku')}")

    tax_mode = (row.get("tax_mode") or "household_goods").strip().lower()
    if tax_mode not in TAX_MODES:
        raise ValueError(f"Unsupported tax_mode '{tax_mode}' for SKU {row.get('sku')}")

    defaults = SHOPEE_DEFAULTS if platform == "shopee" else TIKTOK_DEFAULTS
    default_fixed = (
        defaults["fixed_fee_mall"] if shop_type == "mall" else defaults["fixed_fee_non_mall"]
    )
    tax_defaults = TAX_MODES[tax_mode]

    return_rate = _parse_float(row.get("return_rate"), 0.0)
    if not 0.0 <= return_rate < 1.0:
        raise ValueError(f"return_rate must be in [0, 1) for SKU {row.get('sku')}")

    return SkuInput(
        sku=(row.get("sku") or "").strip(),
        name=(row.get("name") or "").strip(),
        platform=platform,
        shop_type=shop_type,
        tax_mode=tax_mode,
        selling_price=_parse_float(row.get("selling_price"), 0.0),
        seller_voucher=_parse_float(row.get("seller_voucher"), 0.0),
        cogs=_parse_float(row.get("cogs"), 0.0),
        packaging_cost=_parse_float(row.get("packaging_cost"), 0.0),
        return_rate=return_rate,
        ad_spend_per_order=_parse_float(row.get("ad_spend_per_order"), 0.0),
        freeship_xtra=_parse_bool(row.get("freeship_xtra"), False),
        voucher_xtra=_parse_bool(row.get("voucher_xtra"), False),
        piship_fee=_parse_float(row.get("piship_fee"), 0.0),
        affiliate_rate=_parse_float(row.get("affiliate_rate"), 0.0),
        sfp_enabled=_parse_bool(row.get("sfp_enabled"), False),
        fixed_fee_rate=_parse_float(row.get("fixed_fee_rate"), default_fixed),
        payment_fee_rate=_parse_float(row.get("payment_fee_rate"), defaults["payment_fee_rate"]),
        vat_rate=_parse_float(row.get("vat_rate"), tax_defaults["vat_rate"]),
        pit_rate=_parse_float(row.get("pit_rate"), tax_defaults["pit_rate"]),
        cit_rate=tax_defaults["cit_rate"],
    )


def calculate_sku_profit(item: SkuInput, target_margin: float = 0.15) -> SkuResult:
    """Compute per-order expected profit, fees, tax, and break-even ROAS."""
    effective_price = max(0.0, item.selling_price - item.seller_voucher)
    realized_rate = 1.0 - item.return_rate
    realized_revenue = effective_price * realized_rate

    if item.platform == "shopee":
        base_pct_fee = effective_price * (item.payment_fee_rate + item.fixed_fee_rate + item.affiliate_rate)
        fsx_fee = (
            min(effective_price * SHOPEE_DEFAULTS["freeship_xtra_rate"], SHOPEE_DEFAULTS["freeship_xtra_cap"])
            if item.freeship_xtra
            else 0.0
        )
        vx_fee = (
            min(effective_price * SHOPEE_DEFAULTS["voucher_xtra_rate"], SHOPEE_DEFAULTS["voucher_xtra_cap"])
            if item.voucher_xtra
            else 0.0
        )
        mkt_fee_per_settled = base_pct_fee + fsx_fee + vx_fee
        logistics_loss = item.piship_fee
    else:
        sfp_rate = TIKTOK_DEFAULTS["sfp_rate"] if item.sfp_enabled else 0.0
        mkt_fee_per_settled = effective_price * (
            item.payment_fee_rate + item.fixed_fee_rate + item.affiliate_rate + sfp_rate
        )
        logistics_loss = item.piship_fee

    marketplace_fees = mkt_fee_per_settled * realized_rate
    effective_cogs = item.cogs * realized_rate
    revenue_tax = realized_revenue * (item.vat_rate + item.pit_rate)

    pre_cit_cm = (
        realized_revenue
        - marketplace_fees
        - revenue_tax
        - effective_cogs
        - item.packaging_cost
        - logistics_loss
    )
    pre_cit_net = pre_cit_cm - item.ad_spend_per_order

    cit_tax = max(0.0, pre_cit_net) * item.cit_rate if item.tax_mode == "corporate" else 0.0
    tax_total = revenue_tax + cit_tax
    net_profit = pre_cit_net - cit_tax

    # Contribution margin before ads (after non-CIT revenue taxes; for corporate, pre-CIT CM)
    cm_before_ads = pre_cit_cm
    net_margin_pct = (net_profit / effective_price * 100.0) if effective_price > 0 else 0.0

    break_even_roas: float | None = None
    if cm_before_ads > 0 and effective_price > 0:
        break_even_roas = round(effective_price / cm_before_ads, 2)

    target_roas: float | None = None
    if effective_price > 0:
        cm_ratio = cm_before_ads / effective_price
        if cm_ratio > target_margin:
            target_roas = round(1.0 / (cm_ratio - target_margin), 2)

    actual_roas: float | None = None
    if item.ad_spend_per_order > 0 and effective_price > 0:
        actual_roas = round(effective_price / item.ad_spend_per_order, 2)

    if net_profit < 0:
        status = "LOSS"
    elif item.return_rate >= 0.10:
        status = "HIGH_RETURN_RISK"
    else:
        status = "PROFITABLE"

    return SkuResult(
        sku=item.sku,
        name=item.name,
        platform=item.platform,
        shop_type=item.shop_type,
        tax_mode=item.tax_mode,
        effective_price=round(effective_price, 0),
        realized_revenue=round(realized_revenue, 0),
        marketplace_fees=round(marketplace_fees, 0),
        logistics_loss=round(logistics_loss, 0),
        tax_total=round(tax_total, 0),
        effective_cogs=round(effective_cogs, 0),
        packaging_cost=round(item.packaging_cost, 0),
        ad_spend_per_order=round(item.ad_spend_per_order, 0),
        contribution_before_ads=round(cm_before_ads, 0),
        net_profit=round(net_profit, 0),
        net_margin_pct=round(net_margin_pct, 2),
        break_even_roas=break_even_roas,
        target_roas=target_roas,
        actual_roas=actual_roas,
        return_rate_pct=round(item.return_rate * 100.0, 2),
        status=status,
    )


def format_vnd(value: float) -> str:
    """Format a number as VND integer string with comma separators."""
    return f"{int(round(value)):,}"


def render_table(results: list[SkuResult]) -> str:
    """Render results as an ASCII summary table."""
    headers = [
        "SKU",
        "Name",
        "Platform",
        "Eff.Price",
        "MktFees",
        "Tax",
        "NetProfit",
        "Margin%",
        "BE_ROAS",
        "Status",
    ]
    rows: list[list[str]] = []
    for r in results:
        be_str = f"{r.break_even_roas:.2f}x" if r.break_even_roas is not None else "UNVIABLE"
        rows.append(
            [
                r.sku,
                r.name[:24],
                f"{r.platform}/{r.shop_type}",
                format_vnd(r.effective_price),
                format_vnd(r.marketplace_fees),
                format_vnd(r.tax_total),
                format_vnd(r.net_profit),
                f"{r.net_margin_pct:.2f}%",
                be_str,
                r.status,
            ]
        )

    widths = [len(h) for h in headers]
    for row in rows:
        for idx, cell in enumerate(row):
            widths[idx] = max(widths[idx], len(cell))

    def _fmt_row(vals: list[str]) -> str:
        out = []
        for idx, val in enumerate(vals):
            if idx in {3, 4, 5, 6, 7, 8}:
                out.append(val.rjust(widths[idx]))
            else:
                out.append(val.ljust(widths[idx]))
        return " | ".join(out)

    sep = "-+-".join("-" * w for w in widths)
    lines = [_fmt_row(headers), sep]
    lines.extend(_fmt_row(r) for r in rows)

    total_profit = sum(r.net_profit for r in results)
    loss_count = sum(1 for r in results if r.net_profit < 0)
    lines.append(sep)
    lines.append(
        f"Summary: {len(results)} SKUs | Total Net Profit/Order Sum: {format_vnd(total_profit)} VND | Loss-Making: {loss_count}"
    )
    return "\n".join(lines)


def render_html(results: list[SkuResult], source_file: Path, template_path: Path) -> str:
    """Populate the HTML report template with computed SKU results."""
    template = template_path.read_text(encoding="utf-8")
    row_html: list[str] = []
    for r in results:
        profit_cls = "pos" if r.net_profit >= 0 else "neg"
        if r.status == "LOSS":
            badge = '<span class="badge badge-loss">LOSS</span>'
        elif r.status == "HIGH_RETURN_RISK":
            badge = '<span class="badge badge-risk">HIGH RETURN RISK</span>'
        else:
            badge = '<span class="badge badge-ok">PROFITABLE</span>'
        be_str = f"{r.break_even_roas:.2f}x" if r.break_even_roas is not None else "UNVIABLE"
        row_html.append(
            "<tr>"
            f"<td>{html.escape(r.sku)}</td>"
            f"<td>{html.escape(r.name)}</td>"
            f"<td>{html.escape(r.platform)} ({html.escape(r.shop_type)})</td>"
            f'<td class="num">{format_vnd(r.effective_price)}</td>'
            f'<td class="num">{format_vnd(r.marketplace_fees)}</td>'
            f'<td class="num">{format_vnd(r.tax_total)}</td>'
            f'<td class="num {profit_cls}">{format_vnd(r.net_profit)}</td>'
            f'<td class="num {profit_cls}">{r.net_margin_pct:.2f}%</td>'
            f'<td class="num">{be_str}</td>'
            f"<td>{badge}</td>"
            "</tr>"
        )

    replacements = {
        "{{GENERATED_AT}}": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
        "{{SOURCE_FILE}}": html.escape(source_file.name),
        "{{TOTAL_SKUS}}": str(len(results)),
        "{{PROFITABLE_SKUS}}": str(sum(1 for r in results if r.net_profit >= 0)),
        "{{LOSS_SKUS}}": str(sum(1 for r in results if r.net_profit < 0)),
        "{{HIGH_RETURN_SKUS}}": str(sum(1 for r in results if r.return_rate_pct >= 10.0)),
        "{{TABLE_ROWS}}": "\n        ".join(row_html),
    }
    output = template
    for key, val in replacements.items():
        output = output.replace(key, val)
    return output


def run_batch(input_path: Path, target_margin: float = 0.15) -> list[SkuResult]:
    """Read a SKU CSV file and calculate metrics for every row."""
    with input_path.open("r", encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        return [calculate_sku_profit(parse_sku_row(row), target_margin=target_margin) for row in reader]


def main(argv: list[str] | None = None) -> int:
    repo_root = Path(__file__).resolve().parent.parent
    parser = argparse.ArgumentParser(
        description="Shopee & TikTok Shop Vietnam Net Profit, Fee, Tax & Break-Even ROAS Calculator"
    )
    parser.add_argument(
        "-i",
        "--input",
        type=Path,
        default=repo_root / "templates" / "sample_skus.csv",
        help="Path to input SKU CSV file (default: templates/sample_skus.csv)",
    )
    parser.add_argument(
        "-f",
        "--format",
        choices=["table", "json", "csv", "html"],
        default="table",
        help="Output format (default: table)",
    )
    parser.add_argument(
        "-o",
        "--output",
        type=Path,
        default=None,
        help="Optional output file path (prints to stdout if omitted)",
    )
    parser.add_argument(
        "--target-margin",
        type=float,
        default=0.15,
        help="Target net profit margin ratio for Target ROAS calculation (default: 0.15)",
    )
    args = parser.parse_args(argv)

    if not args.input.is_file():
        print(f"Error: input file not found: {args.input}", file=sys.stderr)
        return 1

    results = run_batch(args.input, target_margin=args.target_margin)

    if args.format == "json":
        payload: dict[str, Any] = {
            "source": str(args.input),
            "target_margin": args.target_margin,
            "count": len(results),
            "results": [asdict(r) for r in results],
        }
        rendered = json.dumps(payload, indent=2, ensure_ascii=False)
    elif args.format == "csv":
        if not results:
            rendered = ""
        else:
            fieldnames = list(asdict(results[0]).keys())
            from io import StringIO

            buf = StringIO()
            writer = csv.DictWriter(buf, fieldnames=fieldnames)
            writer.writeheader()
            for r in results:
                writer.writerow(asdict(r))
            rendered = buf.getvalue().rstrip("\r\n")
    elif args.format == "html":
        template_path = repo_root / "templates" / "profit-report-template.html"
        rendered = render_html(results, args.input, template_path)
    else:
        rendered = render_table(results)

    if args.output is not None:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(rendered + "\n", encoding="utf-8")
        print(f"Wrote {args.format} report to {args.output}")
    else:
        print(rendered)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
