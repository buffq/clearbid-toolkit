# ClearBid Procurement & Auction Toolkit (`MCP` + `n8n` + `Node SDK`)

[![Node.js >= 20](https://img.shields.io/badge/node-%3E%3D20-brightgreen)](https://nodejs.org)
[![MCP Compatible](https://img.shields.io/badge/MCP-Claude%20%7C%20Cursor%20%7C%20Windsurf-blue)](./mcp)
[![n8n Workflows](https://img.shields.io/badge/n8n-3%20Ready%20Workflows-EA4B71)](./workflows)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

🌐 **English** | **[简体中文文档 (README_CN.md)](./README_CN.md)**

> **EN:** Open-source **Node.js SDK, CLI, RFP Bid/No-Go Scoring Engine, Auction Max-Bid Margin Calculator, MCP server configs, and ready-to-import n8n workflows** for structured overseas government procurement and commercial liquidation auctions.  
> **中文：** 面向出海政企投标与北美清仓套利的开源工具包——内置 **Node.js SDK、CLI 命令行、政企标讯 Bid/No-Go 评分引擎、拍卖最高可出槌价反推器、Claude/Cursor 一键 MCP 配置及 3 套现成 n8n 自动化监控模板**（完整中文说明请点击上方 **[简体中文文档](./README_CN.md)**）。

---

## Supported Commercial & Government Data Engines

1. **Singapore Government Tenders & Contract Awards (`GeBIZ`)** — open tenders/ITQs, procurement officer direct emails, itemized line items, and historical winning SGD supplier prices.
2. **US Federal, State, County, Municipal & School RFPs (`BidNet Direct` / SOVRA)** — all 55 US states/territories, normalized UTC ISO-8601 deadlines, AI procurement summaries, and cross-run deduplication.
3. **North American Liquidation, Surplus & Estate Auctions (`HiBid` — USA & Canada)** — live bids, closed `priceRealized` hammer comps, automatic Buyer's Premium all-in pricing, sniping windows, and auctioneer direct contacts.

| Data Source | Apify Store Endpoint | Hosted MCP Tool URL (`mcp.apify.com`) |
| :--- | :--- | :--- |
| **Singapore GeBIZ** | [`clearbid-data/singapore-gebiz-tenders-awards-scraper`](https://apify.com/clearbid-data/singapore-gebiz-tenders-awards-scraper) | `https://mcp.apify.com/?tools=clearbid-data/singapore-gebiz-tenders-awards-scraper` |
| **US BidNet Direct** | [`clearbid-data/bidnet-direct-government-bids-scraper`](https://apify.com/clearbid-data/bidnet-direct-government-bids-scraper) | `https://mcp.apify.com/?tools=clearbid-data/bidnet-direct-government-bids-scraper` |
| **USA & Canada HiBid** | [`clearbid-data/hibid-auctions-lots-scraper`](https://apify.com/clearbid-data/hibid-auctions-lots-scraper) | `https://mcp.apify.com/?tools=clearbid-data/hibid-auctions-lots-scraper` |

*(New Apify accounts include **$5.00/month** in free platform credit — enough to run hundreds of scheduled tender/auction alerts every month.)*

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

Score live US (`BidNet Direct`) or Singapore (`GeBIZ`) tenders against your firm's capability keywords and minimum proposal prep window:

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

### Option A: Zero-Dependency Local Stdio MCP Server (`clearbid-mcp`)
Exposes **5 native MCP tools** (`search_singapore_gebiz_tenders`, `search_us_bidnet_rfps`, `search_hibid_auction_lots`, plus offline `score_rfp_bid_no_go` & `calculate_auction_max_bid`):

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
Drop directly into Cursor, Windsurf, or Claude without Node.js:

```json
{
  "mcpServers": {
    "clearbid-procurement-auctions": {
      "type": "http",
      "url": "https://mcp.apify.com/?tools=clearbid-data/singapore-gebiz-tenders-awards-scraper,clearbid-data/bidnet-direct-government-bids-scraper,clearbid-data/hibid-auctions-lots-scraper",
      "headers": {
        "Authorization": "Bearer YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

Example prompts you can ask Claude / Cursor immediately:
- *"Search open cybersecurity RFPs in Texas and Virginia on BidNet Direct closing in the next 14 days and rank the top 5."*
- *"Look up Singapore GeBIZ awarded contracts for 'Jira' or 'Oracle' and benchmark the SGD contract values."*
- *"Find open portable generator lots on HiBid in Texas under $100 all-in closing within 24 hours."*

---

## 3. Ready-to-Import `n8n` Automation Workflows

Import any JSON file in [`./workflows`](./workflows) directly onto your n8n canvas (`Ctrl+V` / `Import from File`):

1. **[`workflows/bidnet-us-gov-rfp-monitor.json`](./workflows/bidnet-us-gov-rfp-monitor.json)** — Daily 8:00 AM US Federal/State/Local RFP monitor (`onlyNewSinceLastRun: true`) → Slack `#rfp-alerts` + Google Sheets tracker.
2. **[`workflows/hibid-hourly-deal-sniper.json`](./workflows/hibid-hourly-deal-sniper.json)** — Hourly USA & Canada HiBid auction sniper (`closingWithinHours: 24`, `allInCurrentPrice` filter, cross-run dedup) → Slack `#deal-alerts` + Google Sheets comps log.
3. **[`workflows/gebiz-singapore-tender-monitor.json`](./workflows/gebiz-singapore-tender-monitor.json)** — Daily Singapore GeBIZ open tenders & officer contact alert → Slack digest + Google Sheets.

---

## License

MIT © [ClearBid Data](https://apify.com/clearbid-data)
