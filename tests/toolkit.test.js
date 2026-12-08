import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  ClearBidClient,
  ACTORS,
  scoreRfpOpportunity,
  formatRfpMarkdownDigest,
  parseBuyerPremiumPct,
  computeLandedCost,
  calculateMaxSnipingBid,
  evaluateLotDeal
} from '../src/index.js';

describe('ClearBidClient SDK', () => {
  it('throws clear error when APIFY_TOKEN is missing', async () => {
    const client = new ClearBidClient({ token: '' });
    await assert.rejects(() => client.searchGeBIZ({ keyword: 'software' }), /Missing APIFY_TOKEN/);
  });

  it('posts JSON payload with Bearer auth to exact Actor endpoint', async () => {
    let captured = null;
    const client = new ClearBidClient({
      token: 'test_tok_123',
      timeoutSecs: 120,
      fetchImpl: async (url, init) => {
        captured = { url, init };
        return {
          ok: true,
          json: async () => [{ bidId: '1001', title: 'Cloud Migration RFP' }]
        };
      }
    });

    const items = await client.searchBidNet({ keywords: 'cloud', states: ['TX'] });
    assert.equal(items.length, 1);
    assert.ok(captured.url.includes(ACTORS.bidnet));
    assert.equal(captured.init.headers.Authorization, 'Bearer test_tok_123');
    assert.deepEqual(JSON.parse(captured.init.body), { keywords: 'cloud', states: ['TX'] });
  });
});

describe('RFP Bid / No-Go Scorer', () => {
  const futureIso = new Date(Date.now() + 72 * 3_600_000).toISOString();

  it('scores strong-fit RFPs with multiple core & bonus matches', () => {
    const res = scoreRfpOpportunity(
      {
        bidId: '2001',
        title: 'Enterprise Cybersecurity & Zero Trust Cloud Audit',
        aiOverview: 'SOC2 compliance and penetration testing services',
        closingAtIso: futureIso
      },
      {
        coreKeywords: ['cybersecurity', 'penetration testing'],
        bonusKeywords: ['zero trust', 'soc2'],
        disqualifiers: ['janitorial', 'construction']
      }
    );
    assert.equal(res.score, 70);
    assert.equal(res.verdict, 'STRONG_BID');
  });

  it('disqualifies RFPs matching negative keywords', () => {
    const res = scoreRfpOpportunity(
      {
        bidId: '2002',
        title: 'Sole Source Hardware Renewal',
        closingAtIso: futureIso
      },
      {
        coreKeywords: ['hardware'],
        disqualifiers: ['sole source']
      }
    );
    assert.equal(res.score, 0);
    assert.equal(res.verdict, 'NO_GO');
  });

  it('flags RFPs closing sooner than minimum prep window as TOO_LATE', () => {
    const soonIso = new Date(Date.now() + 4 * 3_600_000).toISOString();
    const res = scoreRfpOpportunity(
      { title: 'Software Development', closingAtIso: soonIso },
      { coreKeywords: ['software'], minHoursNeeded: 24 }
    );
    assert.equal(res.verdict, 'TOO_LATE');
  });

  it('renders a sorted Markdown digest table', () => {
    const md = formatRfpMarkdownDigest(
      [
        { docCode: 'G1', title: 'Cleaning Services', closingAtIso: futureIso, detailUrl: 'https://example.com/1' },
        { docCode: 'G2', title: 'Cloud Software Portal', closingAtIso: futureIso, detailUrl: 'https://example.com/2' }
      ],
      { coreKeywords: ['cloud', 'software'] }
    );
    assert.ok(md.includes('`STRONG_BID`'));
    assert.ok(md.indexOf('G2') < md.indexOf('G1'), 'higher score must appear first');
  });
});

describe('Auction Landed Cost & Reverse Max-Bid Calculator', () => {
  it('parses free-text Buyer Premium schedules accurately', () => {
    assert.equal(parseBuyerPremiumPct("15% Buyer's Premium"), 15);
    assert.equal(parseBuyerPremiumPct('18% BP + 3% CC'), 18);
    assert.equal(parseBuyerPremiumPct("No Buyer's Premium Sale"), 0);
    assert.equal(parseBuyerPremiumPct(''), null);
  });

  it('computes full landed cost with BP, sales tax, and shipping', () => {
    const landed = computeLandedCost({
      hammerBid: 100,
      buyerPremiumPct: 15,
      salesTaxPct: 8,
      shippingCost: 20
    });
    // 100 * 1.15 = 115; 115 * 1.08 = 124.20; + 20 = 144.20
    assert.equal(landed.buyerPremiumAmount, 15);
    assert.equal(landed.totalLanded, 144.2);
  });

  it('solves maximum profitable hammer bid for a target ROI', () => {
    const ceiling = calculateMaxSnipingBid({
      expectedResalePrice: 500,
      buyerPremiumPct: 15,
      salesTaxPct: 0,
      shippingCost: 25,
      resaleFeePct: 13,
      minRoiPct: 40
    });
    // netProceeds = 435; maxLanded = 435 / 1.4 = 310.71; (310.71 - 25) / 1.15 = 248.44
    assert.equal(ceiling.netProceedsAfterFees, 435);
    assert.ok(ceiling.maxHammerBid > 248 && ceiling.maxHammerBid < 249);
    assert.ok(ceiling.estimatedNetProfit >= 124);
  });

  it('evaluates live HiBid lot deal headroom', () => {
    const deal = evaluateLotDeal(
      {
        lotId: '331324034',
        title: 'Honda EU2200i Inverter Generator',
        currentBid: 120,
        minNextBid: 130,
        buyerPremiumPct: 15
      },
      { expectedResalePrice: 650, shippingCost: 30, minRoiPct: 40 }
    );
    assert.equal(deal.isUnderMaxBid, true);
    assert.ok(deal.headroomUsd > 150);
  });
});

describe('Standalone Stdio MCP Server (mcp/server.js)', () => {
  it('boots without APIFY_TOKEN, lists all 7 tools, and executes offline tools over JSON-RPC', async () => {
    const { spawn } = await import('node:child_process');
    const { fileURLToPath } = await import('node:url');
    const { dirname, resolve } = await import('node:path');
    const here = dirname(fileURLToPath(import.meta.url));
    const serverPath = resolve(here, '..', 'mcp', 'server.js');

    const child = spawn(process.execPath, [serverPath], {
      env: { ...process.env, APIFY_TOKEN: '' },
      stdio: ['pipe', 'pipe', 'pipe']
    });

    const pending = new Map();
    let buf = '';
    child.stdout.on('data', (chunk) => {
      buf += chunk.toString('utf8');
      let nl;
      while ((nl = buf.indexOf('\n')) !== -1) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line) continue;
        const msg = JSON.parse(line);
        if (pending.has(msg.id)) {
          pending.get(msg.id)(msg);
          pending.delete(msg.id);
        }
      }
    });

    const rpc = (id, method, params = {}) =>
      new Promise((resolvePromise) => {
        pending.set(id, resolvePromise);
        child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
      });

    try {
      const init = await rpc(1, 'initialize', { protocolVersion: '2024-11-05' });
      assert.equal(init.result.serverInfo.name, 'clearbid-mcp');
      assert.equal(init.result.serverInfo.version, '1.2.0');

      const list = await rpc(2, 'tools/list');
      assert.equal(list.result.tools.length, 7);

      const maxBid = await rpc(3, 'tools/call', {
        name: 'calculate_auction_max_bid',
        arguments: { expectedResalePrice: 400, buyerPremiumPct: 15, shippingCost: 20, minRoiPct: 35 }
      });
      assert.ok(maxBid.result.structuredContent.maxHammerBid > 200);
    } finally {
      child.kill();
    }
  });
});
