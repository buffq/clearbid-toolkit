# ClearBid 开源工具包（`MCP` + `CLI` + `Node SDK` + `n8n`）— v1.2.0

[![CI](https://github.com/buffq/clearbid-toolkit/actions/workflows/ci.yml/badge.svg)](https://github.com/buffq/clearbid-toolkit/actions/workflows/ci.yml)
[![Node.js >= 20](https://img.shields.io/badge/node-%3E%3D20-brightgreen)](https://nodejs.org)
[![零依赖](https://img.shields.io/badge/dependencies-0-brightgreen)](./package.json)
[![MCP 兼容](https://img.shields.io/badge/MCP-7%20个原生工具%20%7C%20Claude%20%7C%20Cursor-blue)](./mcp)
[![n8n 工作流](https://img.shields.io/badge/n8n-5%20套现成工作流-EA4B71)](./workflows)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

🌐 **[English (README.md)](./README.md)** | **简体中文**

> **Open-Core 零依赖开源工具箱（Node.js >= 20）：** 核心引擎坚持**零第三方依赖、零 API Key 本地离线直跑**——内置确定性**政企标讯 Bid/No-Go 自动评分引擎**、**拍卖含买家佣金（Buyer's Premium）最高可出槌价反推器**、**零依赖本地 Stdio JSON-RPC 2.0 MCP Server（`clearbid-mcp`）** 以及 **5 套可直接导入的 n8n 工作流 JSON 模板**。  
> Apify 云端数据连接器作为完全可选的托管层按需开启。如果你希望 **100% 免费、免 API Key 在本地纯 HTTP 运行 Luma（`lu.ma` / `luma.com`）活动与主办方抓取**，请直接使用我们的独立 MIT 开源项目 [**`buffq/luma-mcp`**](https://github.com/buffq/luma-mcp)。

---

## 100% 免费离线核心能力（免 API Key · 零外部依赖）

| 模块 | 文件入口 | 离线能力说明 |
| :--- | :--- | :--- |
| **政企标讯 Bid/No-Go 评分器** | `src/rfp-scorer.js` | 确定性 `0–100` 投标筛选引擎（`STRONG_BID` / `REVIEW` / `LOW_FIT` / `TOO_LATE` / `NO_GO`）与排序 Markdown 日报生成。 |
| **拍卖含佣最高可出槌价反推器** | `src/auction-margin.js` · `bin/clearbid.js margin` | 解析自由文本买家佣金条款，计算含税含运费真实落地成本，按目标净 ROI 反推最高可举牌槌价。 |
| **零依赖本地 Stdio MCP Server** | `mcp/server.js`（`clearbid-mcp`） | 原生 JSON-RPC 2.0 协议实现（`2024-11-05` / `2025-03-26`），**无需任何环境变量即可启动**并立即响应离线工具。 |
| **5 套 n8n 自动化模板** | `workflows/*.json` | 覆盖定时增量巡检、条件过滤、Slack / Google Sheets / CRM Webhook 推送的完整开源 JSON 工作流。 |

克隆后直接运行测试——**甚至不需要执行 `npm install`**：

```bash
git clone https://github.com/buffq/clearbid-toolkit.git
cd clearbid-toolkit
npm test
```

---

## 1. 免费离线引擎（SDK 与 CLI）

### A. 政企标讯 Bid / No-Go 自动评分与 Markdown 日报生成（纯离线）

无需任何 API Key，直接对任意标准化招标 JSON 记录执行能力关键词加权、否决项一票淘汰与截标准备窗口校验：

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
console.log(formatRfpMarkdownDigest(rfps, profile));
```

### B. 拍卖套利“最高可举牌槌价”反推计算器（纯离线）

综合计算拍卖行买家佣金（Buyer's Premium %）、销售税、运费与二手平台抽成（如 eBay 13%），在锁定目标净 ROI 的前提下反推最高可出价：

```bash
node ./bin/clearbid.js margin --resale 500 --bp 15 --shipping 25 --fee 13 --roi 40
```

```js
import { calculateMaxSnipingBid } from './src/index.js';

const ceiling = calculateMaxSnipingBid({
  expectedResalePrice: 500, // 预期转售价（如 eBay 成交参考价）
  buyerPremiumPct: 15,      // 15% 买家佣金
  shippingCost: 25,
  resaleFeePct: 13,
  minRoiPct: 40             // 目标净投资回报率 >= 40%
});
// -> { maxHammerBid: 248.44, estimatedNetProfit: 124.29, ... }
```

---

## 2. 零依赖本地 Stdio MCP Server（`clearbid-mcp` v1.2.0）

可直接接入 **Claude Desktop、Cursor、Antigravity 与 Windsurf**。纯 Node.js 原生实现，**不配置 `APIFY_TOKEN` 也能直接运行离线分析工具**：

**离线工具（零 API Key 直接可用）：**
1. `score_rfp_bid_no_go` — 确定性 0–100 政企标讯 Bid/No-Go 评分与截标紧迫度校验
2. `calculate_auction_max_bid` — 拍卖含佣落地成本与最高可出槌价反推器

**可选云端连接器（仅在配置 `APIFY_TOKEN` 时按需启用）：**
3. `search_luma_event_leads` — 云端 Luma 全球活动与主办方 B2B 线索 *（如需零 Key 本地纯 HTTP 运行，请使用开源项目 [**`buffq/luma-mcp`**](https://github.com/buffq/luma-mcp)）*
4. `search_singapore_gebiz_tenders` — 新加坡 GeBIZ 公开招标、采购官邮箱与历史新币中标记录
5. `search_us_bidnet_rfps` — 美国 55 州/领地 BidNet Direct 政府标讯与跨次去重
6. `search_canada_merx_tenders` — 加拿大 13 省/地区 MERX 政府招标与中标合同
7. `search_hibid_auction_lots` — 美加 HiBid 在拍与成交拍卖标的（含买家佣金全包价）

### 离线优先 MCP 配置（免 Key 启动）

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

*（如需启用上方 5 个可选云端搜索工具，再按需补充 `"env": { "APIFY_TOKEN": "YOUR_APIFY_TOKEN" }` 即可。）*

---

## 3. 现成可导入的 `n8n` 自动化监控工作流（5 套开源 JSON 模板）

直接打开 [`./workflows`](./workflows) 目录下的 JSON 文件，在 n8n 画布中按 `Ctrl+V`（或选择 `Import from File`）一键导入：

1. **[`workflows/luma-b2b-event-leads.json`](./workflows/luma-b2b-event-leads.json)** — 每日早 8 点增量拉取旧金山/纽约/伦敦 Luma AI 活动主办方线索（1-hop 官网邮箱发现 + `primaryContactEmail` / `organizerLinkedinUrl` 过滤）→ Clay / HubSpot Webhook + Slack 通知。
2. **[`workflows/bidnet-us-gov-rfp-monitor.json`](./workflows/bidnet-us-gov-rfp-monitor.json)** — 每日早 8 点自动巡检美国联邦与州地政府新发布 RFP → 推送 Slack + 写入 Google Sheets 台账。
3. **[`workflows/merx-canada-tender-monitor.json`](./workflows/merx-canada-tender-monitor.json)** — 每日追踪加拿大联邦及省市 MERX 公开招标与采购官邮箱 → 推送 Slack + Google Sheets。
4. **[`workflows/hibid-hourly-deal-sniper.json`](./workflows/hibid-hourly-deal-sniper.json)** — 每小时自动狙击美加 HiBid 临期低价拍品（`closingWithinHours: 24` + 含佣全包价过滤）→ Slack 捡漏提醒 + Google Sheets 比价表。
5. **[`workflows/gebiz-singapore-tender-monitor.json`](./workflows/gebiz-singapore-tender-monitor.json)** — 每日抓取新加坡 GeBIZ 最新政府招标与采购官直邮联系方式 → Slack 汇总推送 + Google Sheets 归档。

---

## 4. 可选托管云端连接器（Apify Store 按需层）

> **Luma 免费本地开源替代：** 如果你想在本地机器上 **100% 免费、零 API Key** 抓取 Luma（`lu.ma` / `luma.com`）活动、主办方联系方式与隐藏报名人数，推荐使用独立开源纯 HTTP 引擎 [**`buffq/luma-mcp`**](https://github.com/buffq/luma-mcp)。

对于不想自行维护定时调度、代理与云端运行的团队，`ClearBidClient`（`src/client.js`）与 `clearbid-mcp` 可按需对接 Apify Store 上的 5 个纯 HTTP 托管引擎：

| 数据源 | 可选 Apify Store 云端引擎 | 托管式 Streamable HTTP MCP 地址（`mcp.apify.com`） |
| :--- | :--- | :--- |
| **Luma 活动 B2B 线索** *（本地开源：[`buffq/luma-mcp`](https://github.com/buffq/luma-mcp)）* | [`clearbid-data/luma-events-organizers-leads-scraper`](https://apify.com/clearbid-data/luma-events-organizers-leads-scraper) | `https://mcp.apify.com/?tools=clearbid-data/luma-events-organizers-leads-scraper` |
| **新加坡 GeBIZ 政府招标** | [`clearbid-data/singapore-gebiz-tenders-awards-scraper`](https://apify.com/clearbid-data/singapore-gebiz-tenders-awards-scraper) | `https://mcp.apify.com/?tools=clearbid-data/singapore-gebiz-tenders-awards-scraper` |
| **美国 BidNet Direct 政府标讯** | [`clearbid-data/bidnet-direct-government-bids-scraper`](https://apify.com/clearbid-data/bidnet-direct-government-bids-scraper) | `https://mcp.apify.com/?tools=clearbid-data/bidnet-direct-government-bids-scraper` |
| **加拿大 MERX 政府招标** | [`clearbid-data/canada-merx-government-tenders-scraper`](https://apify.com/clearbid-data/canada-merx-government-tenders-scraper) | `https://mcp.apify.com/?tools=clearbid-data/canada-merx-government-tenders-scraper` |
| **美加 HiBid 拍卖标的** | [`clearbid-data/hibid-auctions-lots-scraper`](https://apify.com/clearbid-data/hibid-auctions-lots-scraper) | `https://mcp.apify.com/?tools=clearbid-data/hibid-auctions-lots-scraper` |

*（注：Apify 账号每月自带 **$5.00 免费额度**，仅在使用可选云端连接器时按需消耗。）*

### 可选托管 HTTP MCP 配置示例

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

---

## 开源协议

MIT © [ClearBid Data](https://apify.com/clearbid-data)
