# ClearBid Toolkit (`MCP` + `CLI` + `Node SDK` + `n8n`) — v1.2.0

[![CI](https://github.com/buffq/clearbid-toolkit/actions/workflows/ci.yml/badge.svg)](https://github.com/buffq/clearbid-toolkit/actions/workflows/ci.yml)
[![Node.js >= 20](https://img.shields.io/badge/node-%3E%3D20-brightgreen)](https://nodejs.org)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)](./package.json)
[![MCP Server: 7 Tools](https://img.shields.io/badge/MCP-7%20Tools%20%7C%20Claude%20%7C%20Cursor-blue)](./mcp)
[![n8n Workflows](https://img.shields.io/badge/n8n-5%20Ready%20Workflows-EA4B71)](./workflows)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

🌐 **English** | **[简体中文文档 (README_CN.md)](./README_CN.md)**

> **Open-Core, Zero-Dependency Toolkit (Node.js >= 20):** Built offline-first with **zero npm dependencies** and **zero required API keys** for core tooling — featuring a deterministic **Procurement RFP Bid/No-Go Scoring Engine**, **Auction Buyer's Premium Reverse-ROI Calculator**, **Zero-Dependency Local Stdio JSON-RPC 2.0 MCP Server (`clearbid-mcp`)**, and **5 Ready-to-Import n8n Workflow JSONs**.  
> Optional managed cloud connectors (Apify Store) are cleanly separated as an opt-in layer. Looking for **100% free, zero-key local Luma (`lu.ma` / `luma.com`) extraction**? Check out our standalone MIT engine [**`buffq/luma-mcp`**](https://github.com/buffq/luma-mcp).

---

## What Works 100% Free & Offline (No API Key · Zero Dependencies)

| Component | Entry Point | What It Does Offline |
| :--- | :--- | :--- |
| **RFP Bid/No-Go Scoring Engine** | `src/rfp-scorer.js` | Deterministic `0–100` tender triage (`STRONG_BID` / `REVIEW` / `LOW_FIT` / `TOO_LATE` / `NO_GO`) + sorted Markdown digest tables. |
| **Auction Buyer's Premium Math** | `src/auction-margin.js` · `bin/clearbid.js margin` | Parses free-text BP schedules, computes true landed cost, and reverse-solves maximum profitable hammer bids for target ROI %. |
| **Zero-Dep Stdio MCP Server** | `mcp/server.js` (`clearbid-mcp`) | Raw JSON-RPC 2.0 stdio server (`2024-11-05` / `2025-03-26`). Boots with **zero env vars** and serves offline scoring & ROI tools immediately. |
| **5 n8n Workflow Templates** | `workflows/*.json` | Ready-to-import n8n pipelines for incremental scheduling, filtering, Slack/Sheets alerts, and CRM webhook sync. |

Clone and run the full test suite immediately — **no `npm install` required**:

```bash
git clone https://github.com/buffq/clearbid-toolkit.git
cd clearbid-toolkit
npm test
```

---

## 1. Free Offline Engines (SDK & CLI)

### A. Deterministic RFP Bid / No-Go Scoring & Markdown Digest (Offline)

Score any normalized government tender or RFP JSON record against your firm's core capabilities, bonus skills, hard disqualifiers, and minimum proposal prep window — **100% locally with no API token**:

```js
import { scoreRfpOpportunity, formatRfpMarkdownDigest } from './src/index.js';

const rfps = [
  {
    bidId: 'RFP-2026-014',
    title: 'Zero-Trust Cloud Security & SOC2 Penetration Testing',
    agency: 'State Technology Office',
    closingAtIso: new Date(Date.now() + 7 * 86_400_000).toISOString(),
    solicitationUrl: 'https://example.gov/rfp/2026-014'
  },
  {
    bidId: 'RFP-2026-015',
    title: 'Sole Source Campus Janitorial Services',
    agency: 'County Facilities',
    closingAtIso: new Date(Date.now() + 10 * 86_400_000).toISOString(),
    solicitationUrl: 'https://example.gov/rfp/2026-015'
  }
];

const profile = {
  coreKeywords: ['cybersecurity', 'penetration testing', 'soc2'],
  bonusKeywords: ['cloud', 'zero trust'],
  disqualifiers: ['sole source', 'janitorial'],
  minHoursNeeded: 48
};

console.log(scoreRfpOpportunity(rfps[0], profile));
// -> { score: 60, verdict: 'STRONG_BID', matchedCore: ['penetration testing', 'soc2'], ... }

console.log(formatRfpMarkdownDigest(rfps, profile));
```

### B. Auction Buyer's Premium Reverse-ROI & Max-Bid Calculator (Offline)

Solve the **exact maximum hammer bid** you can place on liquidation or surplus auctions (accounting for Buyer's Premium %, sales tax, shipping, and marketplace selling fees) while locking in your target net ROI:

```bash
node ./bin/clearbid.js margin --resale 500 --bp 15 --shipping 25 --fee 13 --roi 40
```

```js
import { calculateMaxSnipingBid, evaluateLotDeal } from './src/index.js';

const ceiling = calculateMaxSnipingBid({
  expectedResalePrice: 500, // e.g. eBay sold comp
  buyerPremiumPct: 15,      // 15% auction house buyer's premium
  shippingCost: 25,
  resaleFeePct: 13,
  minRoiPct: 40             // require >= 40% net ROI on landed cost
});
// -> { maxHammerBid: 248.44, estimatedNetProfit: 124.29, ... }
```

---

## 2. Zero-Dependency Local Stdio MCP Server (`clearbid-mcp` v1.2.0)

Connect `clearbid-mcp` directly to **Claude Desktop, Cursor, Antigravity, or Windsurf**. Implemented in pure Node.js with zero external packages, it boots cleanly **without `APIFY_TOKEN`** so the offline analytical tools work immediately:

**Offline Tools (Zero API Key Required):**
1. `score_rfp_bid_no_go` — Deterministic 0–100 Bid/No-Go RFP scorer with deadline urgency checks
2. `calculate_auction_max_bid` — Auction landed-cost & reverse max-bid ROI calculator

**Optional Cloud Connectors (Activate only when `APIFY_TOKEN` is configured):**
3. `search_luma_event_leads` — Managed Luma (`lu.ma` / `luma.com`) B2B event & organizer leads *(for free local zero-key Luma MCP, use [**`buffq/luma-mcp`**](https://github.com/buffq/luma-mcp))*
4. `search_singapore_gebiz_tenders` — Singapore GeBIZ tenders, ITQs, officer emails & SGD contract awards
5. `search_us_bidnet_rfps` — US Federal/State/County/Municipal RFPs across all 55 states/territories
6. `search_canada_merx_tenders` — Canada Federal/Provincial/MASH tenders & awarded contracts
7. `search_hibid_auction_lots` — North American HiBid live & realized auction lots with Buyer's Premium math

### Offline-First MCP Configuration (No API Key Needed)

```json
{
  "mcpServers": {
    "clearbid-mcp": {
      "command": "npx",
      "args": [
        "-y",
        "--package=github:buffq/clearbid-toolkit",
        "clearbid-mcp"
      ]
    }
  }
}
```

*(To optionally enable the 5 managed cloud search tools above, add `"env": { "APIFY_TOKEN": "YOUR_APIFY_TOKEN" }` to the server config.)*

---

## 3. Ready-to-Import `n8n` Automation Workflows (5 Open-Source Templates)

Import any JSON file in [`./workflows`](./workflows) directly onto your n8n canvas (`Ctrl+V` or `Import from File`) and inspect or adapt the nodes to your own data sources:

1. **[`workflows/luma-b2b-event-leads.json`](./workflows/luma-b2b-event-leads.json)** — Daily 8:00 AM Luma AI & startup event B2B lead pipeline (`onlyNewSinceLastRun: true`, 1-hop website email discovery, `primaryContactEmail` / `organizerLinkedinUrl` filter) → Clay / HubSpot Webhook + Slack `#luma-b2b-leads`.
2. **[`workflows/bidnet-us-gov-rfp-monitor.json`](./workflows/bidnet-us-gov-rfp-monitor.json)** — Daily 8:00 AM US Federal/State/Local RFP monitor (`onlyNewSinceLastRun: true`) → Slack `#rfp-alerts` + Google Sheets tracker.
3. **[`workflows/merx-canada-tender-monitor.json`](./workflows/merx-canada-tender-monitor.json)** — Daily Canada Federal/Provincial/MASH MERX tender monitor (`onlyNewSinceLastRun: true`, unlocked officer emails) → Slack + Google Sheets.
4. **[`workflows/hibid-hourly-deal-sniper.json`](./workflows/hibid-hourly-deal-sniper.json)** — Hourly USA & Canada HiBid auction sniper (`closingWithinHours: 24`, `allInCurrentPrice` filter, cross-run dedup) → Slack `#deal-alerts` + Google Sheets comps log.
5. **[`workflows/gebiz-singapore-tender-monitor.json`](./workflows/gebiz-singapore-tender-monitor.json)** — Daily Singapore GeBIZ open tenders & officer contact alert → Slack digest + Google Sheets.

---

## 4. Optional Managed Cloud Connectors (Opt-In Apify Store Layer)

> **Self-hosted local option for Luma:** If you want to extract Luma (`lu.ma` / `luma.com`) events, organizer contacts, and hidden guest counts **100% locally and for free with zero API key**, use our standalone open-source pure-HTTP repository [**`buffq/luma-mcp`**](https://github.com/buffq/luma-mcp).

For teams that prefer **turnkey hosted cloud scheduling, managed proxies, and zero infrastructure maintenance**, `ClearBidClient` (`src/client.js`) and `clearbid-mcp` optionally connect to 5 pure-HTTP hosted engines on Apify Store:

| Data Source | Optional Apify Store Engine | Hosted Streamable HTTP MCP (`mcp.apify.com`) |
| :--- | :--- | :--- |
| **Luma Events & B2B Leads** *(local OSS: [`buffq/luma-mcp`](https://github.com/buffq/luma-mcp))* | [`clearbid-data/luma-events-organizers-leads-scraper`](https://apify.com/clearbid-data/luma-events-organizers-leads-scraper) | `https://mcp.apify.com/?tools=clearbid-data/luma-events-organizers-leads-scraper` |
| **Singapore GeBIZ Tenders & Awards** | [`clearbid-data/singapore-gebiz-tenders-awards-scraper`](https://apify.com/clearbid-data/singapore-gebiz-tenders-awards-scraper) | `https://mcp.apify.com/?tools=clearbid-data/singapore-gebiz-tenders-awards-scraper` |
| **US BidNet Direct Gov RFPs** | [`clearbid-data/bidnet-direct-government-bids-scraper`](https://apify.com/clearbid-data/bidnet-direct-government-bids-scraper) | `https://mcp.apify.com/?tools=clearbid-data/bidnet-direct-government-bids-scraper` |
| **Canada MERX Gov Tenders** | [`clearbid-data/canada-merx-government-tenders-scraper`](https://apify.com/clearbid-data/canada-merx-government-tenders-scraper) | `https://mcp.apify.com/?tools=clearbid-data/canada-merx-government-tenders-scraper` |
| **North American HiBid Auctions** | [`clearbid-data/hibid-auctions-lots-scraper`](https://apify.com/clearbid-data/hibid-auctions-lots-scraper) | `https://mcp.apify.com/?tools=clearbid-data/hibid-auctions-lots-scraper` |

*(Apify accounts include **$5.00/month** in free platform credit if you choose to use the optional managed cloud layer.)*

### Optional Cloud SDK Pipeline Example

```js
import { ClearBidClient, formatRfpMarkdownDigest } from './src/index.js';

const client = new ClearBidClient({ token: process.env.APIFY_TOKEN });

// Example 1: Fetch live US RFPs and score them with the offline Bid/No-Go engine
const rfps = await client.searchBidNet({
  status: 'open',
  keywords: 'cybersecurity',
  states: ['Maryland', 'TX', 'CA'],
  onlyNewSinceLastRun: true,
  maxItems: 25
});

console.log(formatRfpMarkdownDigest(rfps, {
  coreKeywords: ['cybersecurity', 'penetration testing', 'soc2'],
  bonusKeywords: ['cloud', 'zero trust'],
  disqualifiers: ['sole source', 'janitorial'],
  minHoursNeeded: 48
}));

// Example 2: Managed Luma B2B event leads across 87 global hubs
const leads = await client.searchLuma({
  cities: ['sf', 'nyc'],
  categories: ['ai'],
  maxItems: 25,
  includeDetails: true,
  extractWebsiteEmails: true
});
```

### Optional Hosted Streamable HTTP MCP Endpoint (`mcp.apify.com`)

```json
{
  "mcpServers": {
    "clearbid-cloud": {
      "type": "http",
      "url": "https://mcp.apify.com/?tools=clearbid-data/luma-events-organizers-leads-scraper,clearbid-data/singapore-gebiz-tenders-awards-scraper,clearbid-data/bidnet-direct-government-bids-scraper,clearbid-data/canada-merx-government-tenders-scraper,clearbid-data/hibid-auctions-lots-scraper",
      "headers": {
        "Authorization": "Bearer YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

Example prompts for Claude / Cursor:
- *"Score this RFP against core keywords `['cybersecurity', 'soc2']` and a 48-hour prep threshold using `score_rfp_bid_no_go`."*
- *"Calculate my maximum profitable hammer bid on an item reselling for $500 with 15% Buyer's Premium, $25 shipping, 13% eBay fee, and 40% target ROI."*
- *"Search open cybersecurity RFPs in Texas and Virginia on BidNet Direct closing in the next 14 days and rank the top 5."*
- *"Find open software tenders in Ontario and British Columbia on Canada MERX with procurement officer contacts."*

---

## License

MIT © [ClearBid Data](https://apify.com/clearbid-data)
