#!/usr/bin/env node
/**
 * SKU Profitability & Return-Risk Auditor for Shopee & TikTok Shop Vietnam.
 * Pure Node.js ESM (zero external dependencies).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

const TAX_MODES = {
  household_goods: { vat: 0.01, pit: 0.005, cit: 0 },
  household_service: { vat: 0.015, pit: 0.01, cit: 0 },
  corporate: { vat: 0.08, pit: 0, cit: 0.2 },
};

function parseBool(raw, fallback = false) {
  if (raw === undefined || raw === null || raw.trim() === '') return fallback;
  return ['1', 'true', 'yes', 'y', 'on'].includes(raw.trim().toLowerCase());
}

function parseNum(raw, fallback = 0) {
  if (raw === undefined || raw === null || raw.trim() === '') return fallback;
  const n = Number(raw.trim());
  return Number.isFinite(n) ? n : fallback;
}

function parseCsvLine(line) {
  const fields = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      fields.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current);
  return fields;
}

function readCsv(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const headers = parseCsvLine(lines[0]).map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const vals = parseCsvLine(line);
    const row = {};
    headers.forEach((h, idx) => {
      row[h] = vals[idx] ?? '';
    });
    return row;
  });
}

function auditRow(row, maxReturnRate, minMarginPct) {
  const platform = (row.platform || 'shopee').trim().toLowerCase();
  const shopType = (row.shop_type || 'non_mall').trim().toLowerCase();
  const taxMode = (row.tax_mode || 'household_goods').trim().toLowerCase();
  const taxCfg = TAX_MODES[taxMode] ?? TAX_MODES.household_goods;

  const sellingPrice = parseNum(row.selling_price, 0);
  const sellerVoucher = parseNum(row.seller_voucher, 0);
  const cogs = parseNum(row.cogs, 0);
  const packagingCost = parseNum(row.packaging_cost, 0);
  const returnRate = parseNum(row.return_rate, 0);
  const adSpend = parseNum(row.ad_spend_per_order, 0);
  const freeshipXtra = parseBool(row.freeship_xtra, false);
  const voucherXtra = parseBool(row.voucher_xtra, false);
  const pishipFee = parseNum(row.piship_fee, 0);
  const affiliateRate = parseNum(row.affiliate_rate, 0);
  const sfpEnabled = parseBool(row.sfp_enabled, false);

  const defaultPay = platform === 'shopee' ? 0.0491 : 0.05;
  const defaultFixed = shopType === 'mall' ? 0.06 : 0.04;
  const fixedRate = parseNum(row.fixed_fee_rate, defaultFixed);
  const payRate = parseNum(row.payment_fee_rate, defaultPay);
  const vatRate = parseNum(row.vat_rate, taxCfg.vat);
  const pitRate = parseNum(row.pit_rate, taxCfg.pit);

  const effectivePrice = Math.max(0, sellingPrice - sellerVoucher);
  const realizedRate = 1 - returnRate;
  const realizedRevenue = effectivePrice * realizedRate;

  let mktSettled = 0;
  if (platform === 'shopee') {
    const base = effectivePrice * (payRate + fixedRate + affiliateRate);
    const fsx = freeshipXtra ? Math.min(effectivePrice * 0.06, 50000) : 0;
    const vx = voucherXtra ? Math.min(effectivePrice * 0.03, 50000) : 0;
    mktSettled = base + fsx + vx;
  } else {
    const sfp = sfpEnabled ? 0.045 : 0;
    mktSettled = effectivePrice * (payRate + fixedRate + affiliateRate + sfp);
  }

  const mktFees = mktSettled * realizedRate;
  const revTax = realizedRevenue * (vatRate + pitRate);
  const effCogs = cogs * realizedRate;
  const cmBeforeAds = realizedRevenue - mktFees - revTax - effCogs - packagingCost - pishipFee;
  const preCitNet = cmBeforeAds - adSpend;
  const citTax = taxMode === 'corporate' ? Math.max(0, preCitNet) * taxCfg.cit : 0;
  const netProfit = Math.round(preCitNet - citTax);
  const netMarginPct = effectivePrice > 0 ? Number(((netProfit / effectivePrice) * 100).toFixed(2)) : 0;

  const breakEvenRoas =
    cmBeforeAds > 0 && effectivePrice > 0 ? Number((effectivePrice / cmBeforeAds).toFixed(2)) : null;
  const actualRoas = adSpend > 0 && effectivePrice > 0 ? Number((effectivePrice / adSpend).toFixed(2)) : null;

  const flags = [];
  if (netProfit < 0) flags.push('LOSS_MAKING');
  if (returnRate >= maxReturnRate) flags.push('HIGH_RETURN_RISK');
  if (netProfit >= 0 && netMarginPct < minMarginPct) flags.push('LOW_MARGIN');
  if (actualRoas !== null && breakEvenRoas !== null && actualRoas < breakEvenRoas) {
    flags.push('AD_BURN_RISK');
  } else if (breakEvenRoas === null) {
    flags.push('STRUCTURALLY_UNVIABLE');
  }

  return {
    sku: (row.sku || '').trim(),
    name: (row.name || '').trim(),
    platform,
    shopType,
    effectivePrice: Math.round(effectivePrice),
    netProfit,
    netMarginPct,
    returnRatePct: Number((returnRate * 100).toFixed(2)),
    breakEvenRoas,
    actualRoas,
    flags,
  };
}

function parseCli(argv) {
  const opts = {
    input: path.join(REPO_ROOT, 'templates', 'sample_skus.csv'),
    maxReturnRate: 0.1,
    minMarginPct: 5.0,
    json: false,
    strict: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = argv[i + 1];
    if ((arg === '--input' || arg === '-i') && next) {
      opts.input = path.resolve(next);
      i += 1;
    } else if (arg === '--max-return-rate' && next) {
      opts.maxReturnRate = Number(next);
      i += 1;
    } else if (arg === '--min-margin' && next) {
      opts.minMarginPct = Number(next);
      i += 1;
    } else if (arg === '--json') {
      opts.json = true;
    } else if (arg === '--strict') {
      opts.strict = true;
    } else if (arg === '--help' || arg === '-h') {
      console.log(
        [
          'Usage: node scripts/sku_auditor.js [options]',
          '  -i, --input <path>          CSV file (default: templates/sample_skus.csv)',
          '  --max-return-rate <0..1>    High return-risk threshold (default: 0.10)',
          '  --min-margin <pct>          Low margin warning threshold % (default: 5.0)',
          '  --json                      Output JSON report',
          '  --strict                    Exit with code 2 if any SKU is flagged',
        ].join('\n')
      );
      process.exit(0);
    }
  }
  return opts;
}

function main() {
  const opts = parseCli(process.argv.slice(2));
  if (!fs.existsSync(opts.input)) {
    console.error(`Error: file not found: ${opts.input}`);
    process.exit(1);
  }

  const rows = readCsv(opts.input);
  const audited = rows.map((r) => auditRow(r, opts.maxReturnRate, opts.minMarginPct));
  const flagged = audited.filter((a) => a.flags.length > 0);

  if (opts.json) {
    console.log(
      JSON.stringify(
        {
          source: opts.input,
          totalSkus: audited.length,
          flaggedCount: flagged.length,
          results: audited,
        },
        null,
        2
      )
    );
  } else {
    console.log(`SKU Profitability & Return-Risk Audit (${audited.length} SKUs)`);
    console.log(`Thresholds: Return >= ${(opts.maxReturnRate * 100).toFixed(1)}% | Min Margin < ${opts.minMarginPct.toFixed(1)}%`);
    console.log('');
    for (const item of audited) {
      const status = item.flags.length > 0 ? item.flags.join(', ') : 'OK';
      const be = item.breakEvenRoas !== null ? `${item.breakEvenRoas.toFixed(2)}x` : 'UNVIABLE';
      console.log(
        `[${status}] ${item.sku} (${item.name}) | ${item.platform}/${item.shopType} | Profit: ${item.netProfit.toLocaleString('en-US')} VND (${item.netMarginPct}%) | Return: ${item.returnRatePct}% | BE ROAS: ${be}`
      );
    }
    console.log('');
    console.log(`Flagged SKUs: ${flagged.length}/${audited.length}`);
  }

  if (opts.strict && flagged.length > 0) {
    process.exit(2);
  }
}

main();
