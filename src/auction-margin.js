/**
 * Standalone Auction Arbitrage, Buyer's-Premium & Max-Bid Calculator.
 *
 * Computes true landed cost (hammer + buyer's premium + sales tax + shipping)
 * and solves the inverse problem for resellers: given an expected resale price
 * (eBay / Amazon / local comp), marketplace selling fees, and minimum desired ROI,
 * what is the exact MAXIMUM hammer bid you can place without losing margin?
 */

const PCT_RE = /(\d+(?:\.\d+)?)\s*%/;
const NO_BP_RE = /no\s+buyer'?s?\s+premium|zero\s+buyer'?s?\s+premium|0%\s+buyer/i;

/**
 * Extract numeric Buyer's Premium percentage (0..100) from free-text schedules
 * such as "15% Buyer's Premium", "18% BP + 3% CC", or "No Buyer's Premium Sale".
 */
export function parseBuyerPremiumPct(raw) {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw >= 0 && raw <= 100 ? raw : null;
  }
  if (typeof raw !== 'string') return null;
  const text = raw.trim();
  if (!text) return null;
  if (NO_BP_RE.test(text)) return 0;
  const m = text.match(PCT_RE);
  if (m) {
    const before = text.slice(Math.max(0, m.index - 2), m.index);
    if (before.includes('-')) return null;
    const pct = Number(m[1]);
    return pct >= 0 && pct <= 100 ? pct : null;
  }
  return null;
}

/**
 * Compute true out-of-pocket landed cost for an auction lot.
 *
 * @param {object} params
 * @param {number} params.hammerBid Hammer price / bid amount
 * @param {number|string} [params.buyerPremiumPct=15] Buyer's premium % (or raw string)
 * @param {number} [params.salesTaxPct=0] Local sales tax % (usually applied on hammer + BP)
 * @param {number} [params.shippingCost=0] Estimated shipping / pickup cost
 */
export function computeLandedCost({
  hammerBid,
  buyerPremiumPct = 15,
  salesTaxPct = 0,
  shippingCost = 0
}) {
  if (typeof hammerBid !== 'number' || !Number.isFinite(hammerBid) || hammerBid < 0) {
    throw new Error('hammerBid must be a non-negative number');
  }
  const bp = typeof buyerPremiumPct === 'string' ? (parseBuyerPremiumPct(buyerPremiumPct) ?? 0) : buyerPremiumPct;
  const subtotalWithBp = hammerBid * (1 + bp / 100);
  const afterTax = subtotalWithBp * (1 + salesTaxPct / 100);
  const totalLanded = Math.round((afterTax + shippingCost) * 100) / 100;

  return {
    hammerBid,
    buyerPremiumPct: bp,
    buyerPremiumAmount: Math.round((subtotalWithBp - hammerBid) * 100) / 100,
    taxAmount: Math.round((afterTax - subtotalWithBp) * 100) / 100,
    shippingCost,
    totalLanded
  };
}

/**
 * Solve the maximum profitable hammer bid for an auction lot given target resale economics.
 *
 * Formula:
 *   netProceeds = expectedResalePrice * (1 - resaleFeePct / 100)
 *   maxLandedCost = netProceeds / (1 + minRoiPct / 100)
 *   maxHammerBid = (maxLandedCost - shippingCost) / ((1 + bp/100) * (1 + tax/100))
 */
export function calculateMaxSnipingBid({
  expectedResalePrice,
  buyerPremiumPct = 15,
  salesTaxPct = 0,
  shippingCost = 0,
  resaleFeePct = 13,
  minRoiPct = 35
}) {
  if (typeof expectedResalePrice !== 'number' || expectedResalePrice <= 0) {
    throw new Error('expectedResalePrice must be a positive number');
  }
  const bp = typeof buyerPremiumPct === 'string' ? (parseBuyerPremiumPct(buyerPremiumPct) ?? 0) : buyerPremiumPct;
  const netProceeds = expectedResalePrice * (1 - resaleFeePct / 100);
  const maxLandedCost = netProceeds / (1 + minRoiPct / 100);
  const multiplier = (1 + bp / 100) * (1 + salesTaxPct / 100);
  const rawMaxHammer = (maxLandedCost - shippingCost) / multiplier;
  const maxHammerBid = Math.max(0, Math.floor(rawMaxHammer * 100) / 100);

  const landedAtMax = computeLandedCost({
    hammerBid: maxHammerBid,
    buyerPremiumPct: bp,
    salesTaxPct,
    shippingCost
  });
  const estimatedNetProfit = Math.round((netProceeds - landedAtMax.totalLanded) * 100) / 100;

  return {
    expectedResalePrice,
    netProceedsAfterFees: Math.round(netProceeds * 100) / 100,
    maxLandedCost: Math.round(maxLandedCost * 100) / 100,
    maxHammerBid,
    estimatedNetProfit
  };
}

/**
 * Evaluate a normalized HiBid lot record against an expected resale price.
 */
export function evaluateLotDeal(lotRecord, { expectedResalePrice, shippingCost = 0, salesTaxPct = 0, resaleFeePct = 13, minRoiPct = 35 }) {
  const bp = lotRecord.buyerPremiumPct ?? parseBuyerPremiumPct(lotRecord.buyerPremiumRaw) ?? 15;
  const ceiling = calculateMaxSnipingBid({
    expectedResalePrice,
    buyerPremiumPct: bp,
    salesTaxPct,
    shippingCost,
    resaleFeePct,
    minRoiPct
  });
  const currentAsk = lotRecord.minNextBid ?? lotRecord.currentBid ?? 0;
  const currentLanded = computeLandedCost({
    hammerBid: currentAsk,
    buyerPremiumPct: bp,
    salesTaxPct,
    shippingCost
  });
  const currentProfit = Math.round((ceiling.netProceedsAfterFees - currentLanded.totalLanded) * 100) / 100;
  const currentRoiPct =
    currentLanded.totalLanded > 0
      ? Math.round((currentProfit / currentLanded.totalLanded) * 1000) / 10
      : null;

  return {
    lotId: lotRecord.lotId,
    title: lotRecord.title,
    currentAsk,
    currentLandedCost: currentLanded.totalLanded,
    maxHammerBid: ceiling.maxHammerBid,
    headroomUsd: Math.round((ceiling.maxHammerBid - currentAsk) * 100) / 100,
    estimatedProfitAtCurrentAsk: currentProfit,
    estimatedRoiPctAtCurrentAsk: currentRoiPct,
    isUnderMaxBid: currentAsk <= ceiling.maxHammerBid
  };
}
