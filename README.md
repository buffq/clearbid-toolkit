# ClearBid Data Toolkit (`MCP` + `n8n` + `Node SDK`) — v1.2.0

[![Node.js >= 20](https://img.shields.io/badge/node-%3E%3D20-brightgreen)](https://nodejs.org)
[![MCP Server: 7 Tools](https://img.shields.io/badge/MCP-7%20Tools%20%7C%20Claude%20%7C%20Cursor-blue)](./mcp)
[![n8n Workflows](https://img.shields.io/badge/n8n-5%20Ready%20Workflows-EA4B71)](./workflows)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

🌐 **English** | **[简体中文文档 (README_CN.md)](./README_CN.md)**

> **EN:** Zero-dependency **Node.js SDK, CLI, 7-tool Stdio MCP server (`clearbid-mcp`), RFP Bid/No-Go Scoring Engine, Auction Max-Bid Margin Calculator, and 5 ready-to-import n8n workflows** powering **5 pure-HTTP commercial data engines** — led by **Luma (`lu.ma` / `luma.com`) B2B Event & Organizer Leads**, plus Singapore GeBIZ, US BidNet Direct, Canada MERX, and North American HiBid Auctions.  
> **中文：** 零依赖开源商业数据工具包——内置 **Node.js SDK、CLI、7 工具本地 MCP Server、政企标讯 Bid/No-Go 评分引擎、拍卖最高可出槌价反推器及 5 套现成 n8n 自动化模板**，覆盖 **Luma 全球活动主办方 B2B 线索（Store #5）**、新加坡 GeBIZ、美国 BidNet、加拿大 MERX 与美加 HiBid 拍卖（完整中文说明请看 **[简体中文文档](./README_CN.md)**）。

---

## Featured in v1.2.0: Luma (`lu.ma`) Events, Organizers & B2B Leads (Store #5)

Turn **Luma (`lu.ma` & `luma.com`)** into an automated B2B outbound pipeline across **87 global hubs** and **12 categories** — powered by pure HTTP at **256 MB RAM** with zero headless browser overhead:

- **15.1s runtime for 25 enriched events** (78.9 MB peak RAM in cloud benchmark)
- **48% verified decision-maker email hit rate** via bounded, domain-cached 1-hop organizer website scanning (Cloudflare-decoded, strict IANA-TLD & regex hygiene)
- **Hidden registered guest counts unlocked** by summing `ticket_types[].num_guests` even when `show_guest_list: false` zeroes the public count
- **Stripe & Luma Plus commercial-intent signals** (`organizerStripeConnected`, `organizerLumaPlan`, active ticket pricing) + CRM-ready LinkedIn / X / website URLs
- **87 global hubs** (`sf`, `nyc`, `london`, `singapore`, `toronto`, `berlin`, `tokyo`, …) and **$1.50 / 1,000 events** transparent Pay-Per-Event pricing
- **7th Native MCP Tool (`search_luma_event_leads`)** in [`mcp/server.js`](./mcp/server.js) + Hosted MCP Endpoint: `https://mcp.apify.com/?tools=clearbid-data/luma-events-organizers-leads-scraper`
- **Ready-to-Import n8n Pipeline:** [`workflows/luma-b2b-event-leads.json`](./workflows/luma-b2b-event-leads.json) (`Schedule Trigger` → Luma Actor with `onlyNewSinceLastRun: true` → Filter email/LinkedIn → Clay / HubSpot Webhook + Slack)

```js
import { ClearBidClient } from './src/index.js';

const client = new ClearBidClient({ token: process.env.APIFY_TOKEN });
const leads = await client.searchLuma({
  cities: ['sf', 'nyc'],
  categories: ['ai'],
  maxItems: 25,
  includeDetails: true,
  extractWebsiteEmails: true
});
```

---

## All 5 Supported Commercial & Government Data Engines

1. **Luma (`lu.ma` / `luma.com`) Events, Organizers & B2B Leads (Store #5 — New in v1.2.0)** — 87 global tech hubs, 15.1s for 25 events, 48% decision-maker email hit rate via 1-hop website scan, hidden guest counts unlocked, Stripe/Luma Plus commercial signals, `$1.50 / 1,000 events`.
2. **Singapore Government Tenders & Contract Awards (`GeBIZ`)** — open tenders/ITQs, procurement officer direct emails, itemized line items, and historical winning SGD supplier prices.
3. **US Federal, State, County, Municipal & School RFPs (`BidNet Direct` / SOVRA)** — all 55 US states/territories, normalized UTC ISO-8601 deadlines, AI procurement summaries, and cross-run deduplication.
4. **Canada Federal, Provincial, Municipal, Crown & MASH Tenders (`MERX`)** — all 13 Canadian provinces/territories, unlocked procurement officer direct emails & phones, winning suppliers, and contract award values.
5. **North American Liquidation, Surplus & Estate Auctions (`HiBid` — USA & Canada)** — live bids, closed `priceRealized` hammer comps, automatic Buyer's Premium all-in pricing, sniping windows, and auctioneer direct contacts.

| Data Source | Apify Store Endpoint | Hosted MCP Tool URL (`mcp.apify.com`) |
| :--- | :--- | :--- |
| **Luma Events & B2B Leads (New)** | [`clearbid-data/luma-events-organizers-leads-scraper`](https://apify.com/clearbid-data/luma-events-organizers-leads-scraper) | `https://mcp.apify.com/?tools=clearbid-data/luma-events-organizers-leads-scraper` |
| **Singapore GeBIZ** | [`clearbid-data/singapore-gebiz-tenders-awards-scraper`](https://apify.com/clearbid-data/singapore-gebiz-tenders-awards-scraper) | `https://mcp.apify.com/?tools=clearbid-data/singapore-gebiz-tenders-awards-scraper` |
| **US BidNet Direct** | [`clearbid-data/bidnet-direct-government-bids-scraper`](https://apify.com/clearbid-data/bidnet-direct-government-bids-scraper) | `https://mcp.apify.com/?tools=clearbid-data/bidnet-direct-government-bids-scraper` |
| **Canada MERX** | [`clearbid-data/canada-merx-government-tenders-scraper`](https://apify.com/clearbid-data/canada-merx-government-tenders-scraper) | `https://mcp.apify.com/?tools=clearbid-data/canada-merx-government-tenders-scraper` |
| **USA & Canada HiBid** | [`clearbid-data/hibid-auctions-lots-scraper`](https://apify.com/clearbid-data/hibid-auctions-lots-scraper) | `https://mcp.apify.com/?tools=clearbid-data/hibid-auctions-lots-scraper` |

*(New Apify accounts include **$5.00/month** in free platform credit — enough to run hundreds of scheduled lead, tender, or auction alerts every month.)*

---

## 1. Offline Calculators & SDK Usage

Clone and run tests locally (zero external dependencies):

```bash
git clone https://github.com/buffq/clearbid-toolkit.git
cd clearbid-toolkit
npm test
```

### A. Reverse Auction Max-Bid & Landed Cost Calculator (Offline — No API Key Required)

Know the **exact maximum hammer bid** you can place on HiBid (accounting for Buyer's Premium %, sales tax, shipping, and eBay/marketplace selling fees) while locking in your target ROI:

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
  minRoiPct: 40             // require >= 40% net ROI
});
// -> { maxHammerBid: 248.44, estimatedNetProfit: 124.29, ... }
```

### B. Automated RFP Bid / No-Go Scoring & Markdown Digest

Score live US (`BidNet Direct`), Canada (`MERX`), or Singapore (`GeBIZ`) tenders against your firm's capability keywords and minimum proposal prep window:

```js
import { ClearBidClient, scoreRfpOpportunity, formatRfpMarkdownDigest } from './src/index.js';

const client = new ClearBidClient({ token: process.env.APIFY_TOKEN });

const rfps = await client.searchBidNet({
  status: 'open',
  keywords: 'cybersecurity',
  states: ['Maryland', 'TX', 'CA'],
  onlyNewSinceLastRun: true,
  maxItems: 25
});

const markdownTable = formatRfpMarkdownDigest(rfps, {
  coreKeywords: ['cybersecurity', 'penetration testing', 'soc2'],
  bonusKeywords: ['cloud', 'zero trust'],
  disqualifiers: ['sole source', 'janitorial'],
  minHoursNeeded: 48
});

console.log(markdownTable);
```

---

## 2. Connect to Claude Desktop, Cursor, Antigravity & Windsurf (MCP)

### Option A: Zero-Dependency Local Stdio MCP Server (`clearbid-mcp` v1.2.0)
Exposes **7 native MCP tools**:
1. `search_luma_event_leads` — Luma (`lu.ma` / `luma.com`) events across 87 hubs with organizer LinkedIn/X, hidden guest counts, Stripe commercial signals & 1-hop website B2B emails
2. `search_singapore_gebiz_tenders` — Singapore GeBIZ tenders, ITQs, officer emails & SGD contract awards
3. `search_us_bidnet_rfps` — US Federal/State/County/Municipal RFPs across all 55 states/territories
4. `search_canada_merx_tenders` — Canada Federal/Provincial/MASH tenders & awarded contracts
5. `search_hibid_auction_lots` — North American HiBid live & realized auction lots with Buyer's Premium math
6. `score_rfp_bid_no_go` — Offline deterministic 0–100 Bid/No-Go RFP scorer (no API token required)
7. `calculate_auction_max_bid` — Offline auction landed-cost & reverse max-bid ROI calculator (no API token required)

```json
{
  "mcpServers": {
    "clearbid-mcp": {
      "command": "npx",
      "args": [
        "-y",
        "--package=github:buffq/clearbid-toolkit",
        "clearbid-mcp"
      ],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

### Option B: Hosted Streamable HTTP MCP Endpoint (`mcp.apify.com`)
Connect directly to **Luma B2B Event Leads** alone or all 5 ClearBid engines without Node.js:

```json
{
  "mcpServers": {
    "clearbid-luma-leads": {
      "type": "http",
      "url": "https://mcp.apify.com/?tools=clearbid-data/luma-events-organizers-leads-scraper",
      "headers": {
        "Authorization": "Bearer YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

Or enable all 5 engines in one endpoint:
```text
https://mcp.apify.com/?tools=clearbid-data/luma-events-organizers-leads-scraper,clearbid-data/singapore-gebiz-tenders-awards-scraper,clearbid-data/bidnet-direct-government-bids-scraper,clearbid-data/canada-merx-government-tenders-scraper,clearbid-data/hibid-auctions-lots-scraper
```

Example prompts you can ask Claude / Cursor immediately:
- *"Find upcoming AI events in San Francisco and New York on Luma with verified organizer emails, LinkedIn URLs, hidden guest counts, and Stripe-connected hosts."*
- *"Search open cybersecurity RFPs in Texas and Virginia on BidNet Direct closing in the next 14 days and rank the top 5."*
- *"Find open software tenders in Ontario and British Columbia on Canada MERX with procurement officer contacts."*
- *"Look up Singapore GeBIZ awarded contracts for 'Jira' or 'Oracle' and benchmark the SGD contract values."*
- *"Find open portable generator lots on HiBid in Texas under $100 all-in closing within 24 hours."*

---

## 3. Ready-to-Import `n8n` Automation Workflows (5 Templates)

Import any JSON file in [`./workflows`](./workflows) directly onto your n8n canvas (`Ctrl+V` / `Import from File`):

1. **[`workflows/luma-b2b-event-leads.json`](./workflows/luma-b2b-event-leads.json)** *(New in v1.2.0)* — Daily 8:00 AM Luma AI & startup event B2B lead pipeline (`onlyNewSinceLastRun: true`, 1-hop website email discovery, `primaryContactEmail` / `organizerLinkedinUrl` filter) → Clay / HubSpot Webhook + Slack `#luma-b2b-leads`.
2. **[`workflows/bidnet-us-gov-rfp-monitor.json`](./workflows/bidnet-us-gov-rfp-monitor.json)** — Daily 8:00 AM US Federal/State/Local RFP monitor (`onlyNewSinceLastRun: true`) → Slack `#rfp-alerts` + Google Sheets tracker.
3. **[`workflows/merx-canada-tender-monitor.json`](./workflows/merx-canada-tender-monitor.json)** — Daily Canada Federal/Provincial/MASH MERX tender monitor (`onlyNewSinceLastRun: true`, unlocked officer emails) → Slack + Google Sheets.
4. **[`workflows/hibid-hourly-deal-sniper.json`](./workflows/hibid-hourly-deal-sniper.json)** — Hourly USA & Canada HiBid auction sniper (`closingWithinHours: 24`, `allInCurrentPrice` filter, cross-run dedup) → Slack `#deal-alerts` + Google Sheets comps log.
5. **[`workflows/gebiz-singapore-tender-monitor.json`](./workflows/gebiz-singapore-tender-monitor.json)** — Daily Singapore GeBIZ open tenders & officer contact alert → Slack digest + Google Sheets.

---

## License

MIT © [ClearBid Data](https://apify.com/clearbid-data)
