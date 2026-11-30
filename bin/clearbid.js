#!/usr/bin/env node
/**
 * ClearBid CLI — query GeBIZ, BidNet Direct & HiBid from terminal or CI,
 * or run offline auction max-bid math without any API call.
 *
 * Usage:
 *   npx clearbid margin --resale 450 --bp 15 --shipping 25 --roi 40
 *   APIFY_TOKEN=xxx npx clearbid gebiz --keyword cybersecurity --max 10
 *   APIFY_TOKEN=xxx npx clearbid bidnet --keywords software --states "MD,TX" --max 10
 *   APIFY_TOKEN=xxx npx clearbid hibid --keywords generator --state TX --max-bid 100
 */

import { ClearBidClient } from '../src/client.js';
import { calculateMaxSnipingBid } from '../src/auction-margin.js';
import { formatRfpMarkdownDigest } from '../src/rfp-scorer.js';

function parseArgs(argv) {
  const [cmd, ...rest] = argv;
  const flags = {};
  for (let i = 0; i < rest.length; i++) {
    if (rest[i].startsWith('--')) {
      const key = rest[i].slice(2);
      const next = rest[i + 1];
      if (!next || next.startsWith('--')) {
        flags[key] = true;
      } else {
        flags[key] = next;
        i++;
      }
    }
  }
  return { cmd, flags };
}

async function main() {
  const { cmd, flags } = parseArgs(process.argv.slice(2));

  if (!cmd || cmd === 'help' || flags.help) {
    console.log(`ClearBid Toolkit CLI v1.0.0

Commands:
  margin   Offline auction max-bid & ROI calculator (no API key needed)
           Example: clearbid margin --resale 450 --bp 15 --shipping 25 --roi 40

  gebiz    Fetch live Singapore GeBIZ tenders & contract awards (requires APIFY_TOKEN)
           Example: clearbid gebiz --keyword software --max 10 --markdown

  bidnet   Fetch live US Federal/State/Local RFPs from BidNet Direct (requires APIFY_TOKEN)
           Example: clearbid bidnet --keywords cybersecurity --states "CA,TX" --max 10 --markdown

  hibid    Fetch live or sold North American auction lots from HiBid (requires APIFY_TOKEN)
           Example: clearbid hibid --keywords generator --state TX --max-bid 100 --max 15
`);
    return;
  }

  if (cmd === 'margin') {
    const result = calculateMaxSnipingBid({
      expectedResalePrice: Number(flags.resale || 200),
      buyerPremiumPct: Number(flags.bp ?? 15),
      salesTaxPct: Number(flags.tax ?? 0),
      shippingCost: Number(flags.shipping ?? 0),
      resaleFeePct: Number(flags.fee ?? 13),
      minRoiPct: Number(flags.roi ?? 35)
    });
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  const client = new ClearBidClient({ token: flags.token || process.env.APIFY_TOKEN });

  if (cmd === 'gebiz') {
    const items = await client.searchGeBIZ({
      mode: flags.mode || 'open',
      keyword: flags.keyword || '',
      maxItems: Number(flags.max || 10),
      includeDetails: flags['no-details'] ? false : true
    });
    if (flags.markdown) {
      const kws = flags.keyword ? [flags.keyword] : [];
      console.log(formatRfpMarkdownDigest(items, { coreKeywords: kws }));
    } else {
      console.log(JSON.stringify(items, null, 2));
    }
    return;
  }

  if (cmd === 'bidnet') {
    const states = flags.states ? String(flags.states).split(',').map((s) => s.trim()).filter(Boolean) : [];
    const items = await client.searchBidNet({
      status: flags.status || 'open',
      keywords: flags.keywords || '',
      states,
      maxItems: Number(flags.max || 10),
      includeDetails: flags['no-details'] ? false : true
    });
    if (flags.markdown) {
      const kws = flags.keywords ? [flags.keywords] : [];
      console.log(formatRfpMarkdownDigest(items, { coreKeywords: kws }));
    } else {
      console.log(JSON.stringify(items, null, 2));
    }
    return;
  }

  if (cmd === 'hibid') {
    const items = await client.searchHiBid({
      status: flags.status || 'open',
      keywords: flags.keywords || '',
      country: flags.country || 'USA',
      state: flags.state || '',
      maxItems: Number(flags.max || 15),
      ...(flags['max-bid'] !== undefined ? { maxCurrentBid: Number(flags['max-bid']) } : {}),
      ...(flags['closing-hours'] !== undefined ? { closingWithinHours: Number(flags['closing-hours']) } : {}),
      includeDetails: flags['no-details'] ? false : true
    });
    console.log(JSON.stringify(items, null, 2));
    return;
  }

  console.error(`Unknown command: ${cmd}. Run "clearbid help" for usage.`);
  process.exitCode = 1;
}

main().catch((err) => {
  console.error('Error:', err.message || err);
  process.exitCode = 1;
});
