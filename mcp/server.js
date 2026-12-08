#!/usr/bin/env node
/**
 * ClearBid Toolkit — Standalone Zero-Dependency Stdio MCP Server
 *
 * Implements Model Context Protocol (JSON-RPC 2.0 over stdio, protocol 2024-11-05 / 2025-03-26).
 * Boots cleanly WITHOUT requiring APIFY_TOKEN at startup so MCP directory inspectors
 * (Glama, Smithery, PulseMCP, mcp.so) can introspect tools and execute offline
 * scoring & auction-arbitrage tools immediately.
 */

import { ClearBidClient } from '../src/client.js';
import { scoreRfpOpportunity, formatRfpMarkdownDigest } from '../src/rfp-scorer.js';
import { calculateMaxSnipingBid, computeLandedCost, evaluateLotDeal } from '../src/auction-margin.js';

// Redirect any accidental console.log to stderr to protect stdio JSON-RPC stream
console.log = (...args) => console.error('[clearbid-mcp]', ...args);

const SERVER_INFO = {
  name: 'clearbid-mcp',
  version: '1.2.0'
};

const TOOLS = [
  {
    name: 'search_singapore_gebiz_tenders',
    description:
      'Search live Singapore GeBIZ government tenders, ITQs, RFPs, procurement officer emails, line items, and SGD contract awards via ClearBid Cloud API.',
    inputSchema: {
      type: 'object',
      properties: {
        keywords: { type: 'string', description: 'Search keywords (e.g. "cybersecurity", "cloud", "cleaning")' },
        status: { type: 'string', enum: ['open', 'closed'], default: 'open', description: 'Open opportunities or closed/awarded notices' },
        maxItems: { type: 'integer', minimum: 1, maximum: 100, default: 10, description: 'Maximum validated notices to return' },
        includeDetails: { type: 'boolean', default: true, description: 'Enrich with officer contacts, line items, and award breakdown' }
      }
    },
    annotations: { readOnlyHint: true, openWorldHint: true }
  },
  {
    name: 'search_us_bidnet_rfps',
    description:
      'Search open or closed US Federal, State, County, Municipal, and School government RFPs & bids on BidNet Direct with incremental deduplication and US timezone normalization.',
    inputSchema: {
      type: 'object',
      properties: {
        keywords: { type: 'string', description: 'Solicitation search keywords (e.g. "software", "HVAC", "janitorial")' },
        states: {
          type: 'array',
          items: { type: 'string' },
          description: 'US states by 2-letter postal code or full name (e.g. ["TX", "California", "MD"])'
        },
        status: { type: 'string', enum: ['open', 'closed'], default: 'open' },
        maxItems: { type: 'integer', minimum: 1, maximum: 100, default: 10 },
        includeDetails: { type: 'boolean', default: true },
        onlyNewSinceLastRun: { type: 'boolean', default: false, description: 'Skip already-seen bidIds across scheduled runs' }
      }
    },
    annotations: { readOnlyHint: true, openWorldHint: true }
  },
  {
    name: 'search_canada_merx_tenders',
    description:
      'Search open, closed, or awarded Canadian Federal, Provincial, Municipal, Crown & MASH tenders on MERX.com with unlocked procurement officer emails/phones, winning suppliers, and contract award values.',
    inputSchema: {
      type: 'object',
      properties: {
        keywords: { type: 'string', description: 'Search keywords (e.g. "software", "cybersecurity", "construction")' },
        provinces: {
          type: 'array',
          items: { type: 'string' },
          description: 'Canadian provinces/territories by 2-letter code or name (e.g. ["Ontario", "AB", "BC", "QC"])'
        },
        status: { type: 'string', enum: ['open', 'closed', 'awarded', 'bid_results'], default: 'open' },
        maxItems: { type: 'integer', minimum: 1, maximum: 100, default: 10 },
        includeDetails: { type: 'boolean', default: true },
        onlyNewSinceLastRun: { type: 'boolean', default: false }
      }
    },
    annotations: { readOnlyHint: true, openWorldHint: true }
  },
  {
    name: 'search_hibid_auction_lots',
    description:
      'Search live or sold North American liquidation, surplus, vehicle, equipment, and estate auction lots on HiBid (USA & Canada) with automatic Buyer\'s Premium all-in price calculation.',
    inputSchema: {
      type: 'object',
      properties: {
        keywords: { type: 'string', description: 'Item search keywords (e.g. "MacBook", "forklift", "Rolex")' },
        state: { type: 'string', description: 'US state or Canadian province code (e.g. "TX", "ON")' },
        status: { type: 'string', enum: ['open', 'closed'], default: 'open' },
        closingWithinHours: { type: 'number', description: 'Only return lots closing within N hours (deal sniping)' },
        maxCurrentBid: { type: 'number', description: 'Maximum current bid ceiling in USD/CAD' },
        shippingOfferedOnly: { type: 'boolean', default: false },
        maxItems: { type: 'integer', minimum: 1, maximum: 100, default: 10 }
      }
    },
    annotations: { readOnlyHint: true, openWorldHint: true }
  },
  {
    name: 'search_luma_event_leads',
    description:
      'Discover Luma (lu.ma / luma.com) startup & AI events across 87 global hubs with organizer LinkedIn/X URLs, hidden registered guest counts, Stripe commercial signals, and 1-hop website B2B contact emails.',
    inputSchema: {
      type: 'object',
      properties: {
        cities: {
          type: 'array',
          items: { type: 'string' },
          description: 'Luma city slugs or names (e.g. ["sf", "nyc", "london", "singapore", "toronto"])'
        },
        categories: {
          type: 'array',
          items: { type: 'string' },
          description: 'Luma categories (e.g. ["ai", "tech", "crypto", "climate"])'
        },
        keywords: { type: 'string', description: 'Optional search keywords (e.g. "hackathon", "demo day", "founders")' },
        pricingFilter: { type: 'string', enum: ['all', 'paid', 'free'], default: 'all' },
        extractWebsiteEmails: { type: 'boolean', default: true },
        maxItems: { type: 'integer', minimum: 1, maximum: 100, default: 15 }
      }
    },
    annotations: { readOnlyHint: true, openWorldHint: true }
  },
  {
    name: 'score_rfp_bid_no_go',
    description:
      'Offline deterministic Bid / No-Go scorer (0–100) for government RFP/tender records against vendor core capabilities, bonus keywords, disqualifiers, and prep-time deadline window.',
    inputSchema: {
      type: 'object',
      required: ['record'],
      properties: {
        record: {
          type: 'object',
          description: 'Tender/RFP object with title, description, agency/issuingOrganization, and closingAtIso',
          properties: {
            title: { type: 'string' },
            description: { type: 'string' },
            agency: { type: 'string' },
            issuingOrganization: { type: 'string' },
            closingAtIso: { type: 'string' }
          }
        },
        coreKeywords: { type: 'array', items: { type: 'string' }, description: 'Primary capability terms (+25 pts each)' },
        bonusKeywords: { type: 'array', items: { type: 'string' }, description: 'Secondary capability terms (+10 pts each)' },
        disqualifiers: { type: 'array', items: { type: 'string' }, description: 'Hard-pass terms (sets verdict to NO_GO)' },
        minHoursNeeded: { type: 'number', default: 24, description: 'Minimum hours needed before closing deadline' }
      }
    },
    annotations: { readOnlyHint: true, idempotentHint: true }
  },
  {
    name: 'calculate_auction_max_bid',
    description:
      'Offline auction arbitrage calculator: computes true landed cost (hammer + Buyer\'s Premium % + sales tax % + shipping) and solves the exact maximum profitable hammer bid for a target ROI %.',
    inputSchema: {
      type: 'object',
      required: ['expectedResalePrice'],
      properties: {
        expectedResalePrice: { type: 'number', description: 'Expected eBay/Amazon/market resale price' },
        currentBid: { type: 'number', description: 'Optional current ask/bid to check remaining headroom & live ROI' },
        buyerPremiumPct: { type: ['number', 'string'], default: 15, description: 'Buyer\'s premium % (e.g. 15 or "18% BP")' },
        salesTaxPct: { type: 'number', default: 0 },
        shippingCost: { type: 'number', default: 0 },
        resaleFeePct: { type: 'number', default: 13, description: 'Marketplace selling fee % (default 13% for eBay)' },
        minRoiPct: { type: 'number', default: 35, description: 'Minimum required net ROI % on landed cost' }
      }
    },
    annotations: { readOnlyHint: true, idempotentHint: true }
  }
];

async function handleToolCall(name, args = {}) {
  if (name === 'score_rfp_bid_no_go') {
    const result = scoreRfpOpportunity(args.record || {}, {
      coreKeywords: args.coreKeywords || [],
      bonusKeywords: args.bonusKeywords || [],
      disqualifiers: args.disqualifiers || [],
      minHoursNeeded: args.minHoursNeeded ?? 24
    });
    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      structuredContent: result
    };
  }

  if (name === 'calculate_auction_max_bid') {
    const ceiling = calculateMaxSnipingBid({
      expectedResalePrice: Number(args.expectedResalePrice),
      buyerPremiumPct: args.buyerPremiumPct ?? 15,
      salesTaxPct: Number(args.salesTaxPct ?? 0),
      shippingCost: Number(args.shippingCost ?? 0),
      resaleFeePct: Number(args.resaleFeePct ?? 13),
      minRoiPct: Number(args.minRoiPct ?? 35)
    });
    let dealEval = null;
    if (args.currentBid !== undefined && args.currentBid !== null) {
      dealEval = evaluateLotDeal(
        { lotId: 'eval', title: 'Target Lot', currentBid: Number(args.currentBid), buyerPremiumPct: args.buyerPremiumPct ?? 15 },
        {
          expectedResalePrice: Number(args.expectedResalePrice),
          shippingCost: Number(args.shippingCost ?? 0),
          salesTaxPct: Number(args.salesTaxPct ?? 0),
          resaleFeePct: Number(args.resaleFeePct ?? 13),
          minRoiPct: Number(args.minRoiPct ?? 35)
        }
      );
    }
    const payload = dealEval ? { ...ceiling, currentLotEvaluation: dealEval } : ceiling;
    return {
      content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
      structuredContent: payload
    };
  }

  const client = new ClearBidClient();
  if (!client.token) {
    return {
      isError: true,
      content: [
        {
          type: 'text',
          text: 'APIFY_TOKEN environment variable is required for live cloud scraping. Get a free $5/month API token at https://console.apify.com/settings/integrations and set APIFY_TOKEN in your MCP config.'
        }
      ]
    };
  }

  if (name === 'search_singapore_gebiz_tenders') {
    const items = await client.searchGeBIZ(args);
    return {
      content: [{ type: 'text', text: JSON.stringify(items, null, 2) }],
      structuredContent: { count: items.length, items }
    };
  }

  if (name === 'search_us_bidnet_rfps') {
    const items = await client.searchBidNet(args);
    return {
      content: [{ type: 'text', text: JSON.stringify(items, null, 2) }],
      structuredContent: { count: items.length, items }
    };
  }

  if (name === 'search_canada_merx_tenders') {
    const items = await client.searchMerx(args);
    return {
      content: [{ type: 'text', text: JSON.stringify(items, null, 2) }],
      structuredContent: { count: items.length, items }
    };
  }

  if (name === 'search_hibid_auction_lots') {
    const items = await client.searchHiBid(args);
    return {
      content: [{ type: 'text', text: JSON.stringify(items, null, 2) }],
      structuredContent: { count: items.length, items }
    };
  }

  if (name === 'search_luma_event_leads') {
    const items = await client.searchLuma(args);
    return {
      content: [{ type: 'text', text: JSON.stringify(items, null, 2) }],
      structuredContent: { count: items.length, items }
    };
  }

  throw new Error(`Unknown tool: ${name}`);
}

function sendResponse(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

async function dispatchMessage(msg) {
  if (!msg || typeof msg !== 'object') return;
  const { id, method, params } = msg;

  // Notifications have no id
  if (id === undefined || id === null) return;

  try {
    if (method === 'initialize') {
      const requestedVersion = params?.protocolVersion || '2024-11-05';
      sendResponse({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: requestedVersion,
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO
        }
      });
      return;
    }

    if (method === 'ping') {
      sendResponse({ jsonrpc: '2.0', id, result: {} });
      return;
    }

    if (method === 'tools/list') {
      sendResponse({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
      return;
    }

    if (method === 'resources/list') {
      sendResponse({ jsonrpc: '2.0', id, result: { resources: [] } });
      return;
    }

    if (method === 'prompts/list') {
      sendResponse({ jsonrpc: '2.0', id, result: { prompts: [] } });
      return;
    }

    if (method === 'tools/call') {
      try {
        const res = await handleToolCall(params?.name, params?.arguments || {});
        sendResponse({ jsonrpc: '2.0', id, result: res });
      } catch (err) {
        sendResponse({
          jsonrpc: '2.0',
          id,
          result: {
            isError: true,
            content: [{ type: 'text', text: `Tool execution error: ${err.message}` }]
          }
        });
      }
      return;
    }

    sendResponse({
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Method not found: ${method}` }
    });
  } catch (err) {
    sendResponse({
      jsonrpc: '2.0',
      id,
      error: { code: -32603, message: err.message }
    });
  }
}

let buffer = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  buffer += chunk;
  let newlineIdx;
  while ((newlineIdx = buffer.indexOf('\n')) !== -1) {
    const line = buffer.slice(0, newlineIdx).trim();
    buffer = buffer.slice(newlineIdx + 1);
    if (!line || line.startsWith('Content-Length:')) continue;
    try {
      const parsed = JSON.parse(line);
      dispatchMessage(parsed);
    } catch {
      // Ignore malformed frame
    }
  }
});
