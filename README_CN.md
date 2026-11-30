# ClearBid 海外政企招标与北美清仓拍卖工具包（`MCP` + `n8n` + `Node SDK`）

[![Node.js >= 20](https://img.shields.io/badge/node-%3E%3D20-brightgreen)](https://nodejs.org)
[![MCP 兼容](https://img.shields.io/badge/MCP-Claude%20%7C%20Cursor%20%7C%20Windsurf-blue)](./mcp)
[![n8n 工作流](https://img.shields.io/badge/n8n-3%20套现成工作流-EA4B71)](./workflows)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

🌐 **[English (README.md)](./README.md)** | **简体中文**

面向**跨境出海政企投标、软件/工程外贸寻源、以及北美二手设备/尾货清仓套利**的零依赖开源工具箱。包含 **Node.js 官方客户端 SDK、CLI 命令行、政企标讯 Bid/No-Go 自动评分器、拍卖含佣金最高可出槌价反推算法、Claude/Cursor 一键 MCP 配置，以及 3 套可直接导入的 n8n 定时监控工作流**。

---

## 支持的三大海外商业数据源（纯 HTTP 云端高速引擎，零无头浏览器开销）

1. **新加坡政府采购与中标公示网（`GeBIZ`）** — 实时提取公开招标（Tender）/ 报价（ITQ）、采购官员直属邮箱、分项采购清单（UOM/数量/必投标记）以及历史中标供应商与精确新币（SGD）中标金额。
2. **全美联邦、州、县市及学区政府标讯网（`BidNet Direct` / SOVRA）** — 覆盖美国全部 55 个州与领地、20 大 NAICS 行业分类，自动换算美东/美西标准 UTC ISO-8601 截标时间、提取 AI 采购摘要，并支持跨次增量去重。
3. **北美最大清仓、罚没与遗产拍卖聚合网（`HiBid` — 美国 + 加拿大）** — 实时提取在拍最高价、历史成交槌价（`priceRealized`）、自动解析买家佣金（Buyer's Premium）算出真实到手全包价（`allInCurrentPrice`）、截拍倒计时窗口过滤以及拍卖行直联电话/邮箱。

| 数据源 | Apify Store 云端引擎主页 | 托管式 MCP 接入地址（`mcp.apify.com`） |
| :--- | :--- | :--- |
| **新加坡 GeBIZ** | [`clearbid-data/singapore-gebiz-tenders-awards-scraper`](https://apify.com/clearbid-data/singapore-gebiz-tenders-awards-scraper) | `https://mcp.apify.com/?tools=clearbid-data/singapore-gebiz-tenders-awards-scraper` |
| **美国 BidNet Direct** | [`clearbid-data/bidnet-direct-government-bids-scraper`](https://apify.com/clearbid-data/bidnet-direct-government-bids-scraper) | `https://mcp.apify.com/?tools=clearbid-data/bidnet-direct-government-bids-scraper` |
| **美加拍卖 HiBid** | [`clearbid-data/hibid-auctions-lots-scraper`](https://apify.com/clearbid-data/hibid-auctions-lots-scraper) | `https://mcp.apify.com/?tools=clearbid-data/hibid-auctions-lots-scraper` |

*(注：Apify 新注册账号每月自带 **$5.00 免费额度**，足够支撑每月数百次定时标讯与拍卖监控运行。)*

---

## 1. 本地安装与离线计算工具使用

克隆仓库并运行单元测试（零第三方依赖，要求 Node.js >= 20）：

```bash
git clone https://github.com/buffq/clearbid-toolkit.git
cd clearbid-toolkit
npm test
```

### A. 拍卖套利“最高可举牌槌价”反推计算器（离线免 API Key 直接运行）

北美拍卖行通常收取 `10%～20%` 不等的买家佣金（Buyer's Premium）。输入你的预期转卖价（如 eBay 成交均价）、拍卖行佣金率、运费、转卖平台手续费以及目标最低净投资回报率（ROI），一键反推**你最高能出到多少槌价而不亏利润**：

```bash
node ./bin/clearbid.js margin --resale 500 --bp 15 --shipping 25 --fee 13 --roi 40
```

```js
import { calculateMaxSnipingBid, evaluateLotDeal } from './src/index.js';

const ceiling = calculateMaxSnipingBid({
  expectedResalePrice: 500, // 预期转卖价 ($500)
  buyerPremiumPct: 15,      // 拍卖行 15% 买家佣金
  shippingCost: 25,         // 预估运费 ($25)
  resaleFeePct: 13,         // 转卖平台费率 (13%)
  minRoiPct: 40             // 锁定至少 40% 净回报率
});
// -> { maxHammerBid: 248.44, estimatedNetProfit: 124.29, ... }
```

### B. 政企标讯 Bid / No-Go 自动评分与 Markdown 投标日报生成

根据团队的核心技术栈关键词、排除词（如 `sole source` 单一来源续签）以及最低标书准备时间，自动对拉取的标讯打 `0～100` 分并输出按优先级排序的投标简报：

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

## 2. 一键接入 Claude Desktop / Cursor / Windsurf（MCP 协议）

将 [`mcp/cursor_mcp.json`](./mcp/cursor_mcp.json) 复制到 `.cursor/mcp.json`（或将 [`mcp/claude_desktop_config.json`](./mcp/claude_desktop_config.json) 填入 Claude Desktop 配置），即可让你的 AI 编程助手或办公 Agent 直接实时查询三大海外政企与拍卖库：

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

配置后可直接用中文对 Claude / Cursor 提问：
- *“帮我在美国 BidNet 上查一下德州和加州未来 14 天内截止的网络安全（cybersecurity）公开招标，按匹配度排前 5 名。”*
- *“查一下新加坡政府采购网 GeBIZ 上关于 Jira 或软件维保的历史中标记录，看看中标新币价格区间是多少。”*
- *“帮我在 HiBid 上找找德州 24 小时内截拍、算上买家佣金总价低于 $100 且支持邮寄的便携发电机拍品。”*

---

## 3. 现成可导入的 `n8n` 自动化监控工作流

直接复制 [`./workflows`](./workflows) 目录下的 JSON 文件，在 n8n 画布中按 `Ctrl+V`（或选择 `Import from File`）即可一键导入：

1. **[`workflows/bidnet-us-gov-rfp-monitor.json`](./workflows/bidnet-us-gov-rfp-monitor.json)** — 每天早 8 点自动巡检美国联邦与州地政府新发布 RFP（内置 `onlyNewSinceLastRun: true` 跨次去重，旧标讯零重复收费）→ 推送 Slack + 写入 Google Sheets 台账。
2. **[`workflows/hibid-hourly-deal-sniper.json`](./workflows/hibid-hourly-deal-sniper.json)** — 每小时自动狙击美加 HiBid 临期低价拍品（`closingWithinHours: 24` + 含佣全包价上限过滤 + 跨次去重）→ Slack 捡漏提醒 + Google Sheets 比价表。
3. **[`workflows/gebiz-singapore-tender-monitor.json`](./workflows/gebiz-singapore-tender-monitor.json)** — 每日自动抓取新加坡 GeBIZ 最新政府招标与采购官直邮联系方式 → Slack 汇总推送 + Google Sheets 归档。

---

## 开源协议

MIT © [ClearBid Data](https://apify.com/clearbid-data)
