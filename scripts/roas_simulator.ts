#!/usr/bin/env node
/**
 * Pricing & ROAS sensitivity simulator for Shopee & TikTok Shop Vietnam.
 * Compatible with Node.js v26 native TypeScript type-stripping (ESM).
 */

type Platform = 'shopee' | 'tiktok';
type ShopType = 'mall' | 'non_mall';
type TaxMode = 'household_goods' | 'household_service' | 'corporate';

interface SimulationParams {
  platform: Platform;
  shopType: ShopType;
  taxMode: TaxMode;
  sellingPrice: number;
  sellerVoucher: number;
  cogs: number;
  packagingCost: number;
  returnRate: number;
  freeshipXtra: boolean;
  voucherXtra: boolean;
  pishipFee: number;
  affiliateRate: number;
  sfpEnabled: boolean;
  targetMargin: number;
  json: boolean;
}

interface SimulationPoint {
  priceDeltaPct: number;
  effectivePrice: number;
  marketplaceFees: number;
  taxTotal: number;
  contributionBeforeAds: number;
  cmRatioPct: number;
  breakEvenRoas: number | null;
  targetRoas: number | null;
  recommendedMinPriceForTarget: number | null;
}

function getDefaults(platform: Platform, shopType: ShopType, taxMode: TaxMode) {
  const paymentRate = platform === 'shopee' ? 0.0491 : 0.05;
  const fixedRate = shopType === 'mall' ? 0.06 : 0.04;
  const taxMap: Record<TaxMode, { vat: number; pit: number; cit: number }> = {
    household_goods: { vat: 0.01, pit: 0.005, cit: 0 },
    household_service: { vat: 0.015, pit: 0.01, cit: 0 },
    corporate: { vat: 0.08, pit: 0, cit: 0.2 },
  };
  return { paymentRate, fixedRate, tax: taxMap[taxMode] };
}

function evaluatePricePoint(params: SimulationParams, priceDeltaPct: number): SimulationPoint {
  const adjustedSelling = params.sellingPrice * (1 + priceDeltaPct / 100);
  const effectivePrice = Math.max(0, adjustedSelling - params.sellerVoucher);
  const realizedRate = 1 - params.returnRate;
  const realizedRevenue = effectivePrice * realizedRate;
  const { paymentRate, fixedRate, tax } = getDefaults(
    params.platform,
    params.shopType,
    params.taxMode
  );

  let mktFeeSettled = 0;
  if (params.platform === 'shopee') {
    const basePct = effectivePrice * (paymentRate + fixedRate + params.affiliateRate);
    const fsx = params.freeshipXtra ? Math.min(effectivePrice * 0.06, 50000) : 0;
    const vx = params.voucherXtra ? Math.min(effectivePrice * 0.03, 50000) : 0;
    mktFeeSettled = basePct + fsx + vx;
  } else {
    const sfpRate = params.sfpEnabled ? 0.045 : 0;
    mktFeeSettled = effectivePrice * (paymentRate + fixedRate + params.affiliateRate + sfpRate);
  }

  const marketplaceFees = mktFeeSettled * realizedRate;
  const taxTotal = realizedRevenue * (tax.vat + tax.pit);
  const effectiveCogs = params.cogs * realizedRate;
  const contributionBeforeAds =
    realizedRevenue -
    marketplaceFees -
    taxTotal -
    effectiveCogs -
    params.packagingCost -
    params.pishipFee;

  const cmRatio = effectivePrice > 0 ? contributionBeforeAds / effectivePrice : 0;
  const breakEvenRoas =
    contributionBeforeAds > 0 && effectivePrice > 0
      ? Number((effectivePrice / contributionBeforeAds).toFixed(2))
      : null;

  const targetRoas =
    cmRatio > params.targetMargin ? Number((1 / (cmRatio - params.targetMargin)).toFixed(2)) : null;

  // Approximate minimum effective price to achieve targetMargin with zero ads
  const pctLoad =
    (paymentRate +
      fixedRate +
      params.affiliateRate +
      (params.platform === 'tiktok' && params.sfpEnabled ? 0.045 : 0) +
      (params.platform === 'shopee' && params.freeshipXtra ? 0.06 : 0) +
      (params.platform === 'shopee' && params.voucherXtra ? 0.03 : 0) +
      tax.vat +
      tax.pit) *
    realizedRate;

  const denominator = realizedRate - pctLoad - params.targetMargin;
  const fixedCost = effectiveCogs + params.packagingCost + params.pishipFee;
  const recommendedMinPriceForTarget =
    denominator > 0 ? Math.ceil(fixedCost / denominator / 1000) * 1000 : null;

  return {
    priceDeltaPct,
    effectivePrice: Math.round(effectivePrice),
    marketplaceFees: Math.round(marketplaceFees),
    taxTotal: Math.round(taxTotal),
    contributionBeforeAds: Math.round(contributionBeforeAds),
    cmRatioPct: Number((cmRatio * 100).toFixed(2)),
    breakEvenRoas,
    targetRoas,
    recommendedMinPriceForTarget,
  };
}

function parseArgs(argv: string[]): SimulationParams {
  const params: SimulationParams = {
    platform: 'shopee',
    shopType: 'non_mall',
    taxMode: 'household_goods',
    sellingPrice: 289000,
    sellerVoucher: 10000,
    cogs: 115000,
    packagingCost: 6500,
    returnRate: 0.04,
    freeshipXtra: true,
    voucherXtra: true,
    pishipFee: 1620,
    affiliateRate: 0,
    sfpEnabled: false,
    targetMargin: 0.15,
    json: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = argv[i + 1];
    switch (arg) {
      case '--platform':
        if (next === 'shopee' || next === 'tiktok') params.platform = next;
        i += 1;
        break;
      case '--shop-type':
        if (next === 'mall' || next === 'non_mall') params.shopType = next;
        i += 1;
        break;
      case '--tax-mode':
        if (
          next === 'household_goods' ||
          next === 'household_service' ||
          next === 'corporate'
        ) {
          params.taxMode = next;
        }
        i += 1;
        break;
      case '--price':
        params.sellingPrice = Number(next);
        i += 1;
        break;
      case '--voucher':
        params.sellerVoucher = Number(next);
        i += 1;
        break;
      case '--cogs':
        params.cogs = Number(next);
        i += 1;
        break;
      case '--packaging':
        params.packagingCost = Number(next);
        i += 1;
        break;
      case '--return-rate':
        params.returnRate = Number(next);
        i += 1;
        break;
      case '--piship':
        params.pishipFee = Number(next);
        i += 1;
        break;
      case '--affiliate':
        params.affiliateRate = Number(next);
        i += 1;
        break;
      case '--target-margin':
        params.targetMargin = Number(next);
        i += 1;
        break;
      case '--freeship-xtra':
        params.freeshipXtra = true;
        break;
      case '--no-freeship-xtra':
        params.freeshipXtra = false;
        break;
      case '--voucher-xtra':
        params.voucherXtra = true;
        break;
      case '--no-voucher-xtra':
        params.voucherXtra = false;
        break;
      case '--sfp':
        params.sfpEnabled = true;
        break;
      case '--json':
        params.json = true;
        break;
      case '--help':
      case '-h':
        console.log(
          [
            'Usage: node scripts/roas_simulator.ts [options]',
            '  --platform shopee|tiktok        Marketplace (default: shopee)',
            '  --shop-type mall|non_mall       Seller tier (default: non_mall)',
            '  --tax-mode household_goods|household_service|corporate',
            '  --price <VND>                   Selling price (default: 289000)',
            '  --voucher <VND>                 Seller voucher (default: 10000)',
            '  --cogs <VND>                    Unit COGS (default: 115000)',
            '  --packaging <VND>               Packaging cost (default: 6500)',
            '  --return-rate <0..0.99>         Return rate (default: 0.04)',
            '  --piship <VND>                  PiShip fee per order (default: 1620)',
            '  --affiliate <0..1>              Affiliate commission rate (default: 0)',
            '  --target-margin <0..1>          Target net margin (default: 0.15)',
            '  --freeship-xtra / --no-freeship-xtra',
            '  --voucher-xtra / --no-voucher-xtra',
            '  --sfp                           Enable TikTok SFP (4.5%)',
            '  --json                          Output JSON',
          ].join('\n')
        );
        process.exit(0);
      default:
        break;
    }
  }
  return params;
}

function formatVnd(val: number): string {
  return val.toLocaleString('en-US');
}

function main(): void {
  const params = parseArgs(process.argv.slice(2));
  const deltas = [-10, -5, 0, 5, 10];
  const sweep = deltas.map((d) => evaluatePricePoint(params, d));
  const basePoint = sweep.find((p) => p.priceDeltaPct === 0) ?? sweep[0];

  const roasTiers = [3.0, 4.0, 5.0, 6.0, 8.0, 10.0].map((roas) => {
    const adSpend = basePoint.effectivePrice / roas;
    const netProfit = Math.round(basePoint.contributionBeforeAds - adSpend);
    const netMarginPct =
      basePoint.effectivePrice > 0
        ? Number(((netProfit / basePoint.effectivePrice) * 100).toFixed(2))
        : 0;
    return { roas, adSpend: Math.round(adSpend), netProfit, netMarginPct };
  });

  if (params.json) {
    console.log(JSON.stringify({ params, priceSensitivity: sweep, roasSensitivity: roasTiers }, null, 2));
    return;
  }

  console.log(
    `ROAS & Pricing Simulator | ${params.platform.toUpperCase()} (${params.shopType}) | Tax: ${params.taxMode}`
  );
  console.log(
    `Base Price: ${formatVnd(params.sellingPrice)} VND | Voucher: ${formatVnd(params.sellerVoucher)} VND | COGS: ${formatVnd(params.cogs)} VND | Return: ${(params.returnRate * 100).toFixed(1)}%`
  );
  console.log('');
  console.log('1. Price Sensitivity Sweep');
  console.log('Delta  | Eff.Price  | MktFees   | Tax     | CM Before Ads | CM%    | BE ROAS  | Target ROAS');
  console.log('-------+------------+-----------+---------+---------------+--------+----------+------------');
  for (const row of sweep) {
    const deltaStr = `${row.priceDeltaPct >= 0 ? '+' : ''}${row.priceDeltaPct}%`.padEnd(6);
    const beStr = row.breakEvenRoas !== null ? `${row.breakEvenRoas.toFixed(2)}x` : 'UNVIABLE';
    const tgtStr = row.targetRoas !== null ? `${row.targetRoas.toFixed(2)}x` : 'N/A';
    console.log(
      `${deltaStr} | ${formatVnd(row.effectivePrice).padStart(10)} | ${formatVnd(row.marketplaceFees).padStart(9)} | ${formatVnd(row.taxTotal).padStart(7)} | ${formatVnd(row.contributionBeforeAds).padStart(13)} | ${row.cmRatioPct.toFixed(2).padStart(5)}% | ${beStr.padStart(8)} | ${tgtStr.padStart(11)}`
    );
  }

  console.log('');
  console.log(`2. ROAS Sensitivity at Base Effective Price (${formatVnd(basePoint.effectivePrice)} VND)`);
  console.log('ROAS   | Ad Spend/Order | Net Profit/Order | Net Margin%');
  console.log('-------+----------------+------------------+------------');
  for (const tier of roasTiers) {
    console.log(
      `${tier.roas.toFixed(1).padStart(4)}x  | ${formatVnd(tier.adSpend).padStart(14)} | ${formatVnd(tier.netProfit).padStart(16)} | ${tier.netMarginPct.toFixed(2).padStart(10)}%`
    );
  }
}

main();
