# ClearBid 商业线索、海外政企招标与北美拍卖工具包（`MCP` + `n8n` + `Node SDK`）— v1.2.0

[![Node.js >= 20](https://img.shields.io/badge/node-%3E%3D20-brightgreen)](https://nodejs.org)
[![MCP 兼容](https://img.shields.io/badge/MCP-7%20个原生工具%20%7C%20Claude%20%7C%20Cursor-blue)](./mcp)
[![n8n 工作流](https://img.shields.io/badge/n8n-5%20套现成工作流-EA4B71)](./workflows)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

🌐 **[English (README.md)](./README.md)** | **简体中文**

面向**全球 AI/科技活动 B2B 获客、跨境出海政企投标、以及北美二手设备/尾货清仓套利**的零依赖开源工具箱。内置 **Node.js 官方 SDK、CLI、7 工具本地 MCP Server（`clearbid-mcp`）、政企标讯 Bid/No-Go 自动评分器、拍卖含佣金最高可出槌价反推算法，以及 5 套可直接导入的 n8n 定时自动化工作流**。

---

## v1.2.0 重磅新增：Luma (`lu.ma`) 全球活动主办方与 B2B 线索引擎（Store #5）

零无头浏览器开销（256 MB 纯 HTTP 运行），将 **Luma (`lu.ma` / `luma.com`)** 转化为自动化 B2B 销售线索流水线：

- **15.1 秒完成 25 场完整富化活动**（云端 256 MB 实测峰值内存仅 78.9 MB）
- **48% 决策人邮箱命中率**：内置域名缓存与严格正则净化的 1-hop 主办方官网扫描（自动解码 Cloudflare 邮箱并过滤图片/占位符噪声）
- **解锁隐藏报名人数**：即使主办方关闭公开嘉宾名单（`show_guest_list: false`），也能汇总各票档 `ticket_types[].num_guests` 还原真实报名规模
- **Stripe / Luma Plus 商业付费信号**：精准识别已接通 Stripe 收款与付费 Luma Plus 主办方，附带可直接写入 CRM 的 LinkedIn / X 完整链接
- **覆盖全球 87 个核心科技城市**，按需付费仅 **$1.50 / 1,000 场活动**
- **第 7 个原生 MCP 工具（`search_luma_event_leads`）** + 托管 MCP 地址：`https://mcp.apify.com/?tools=clearbid-data/luma-events-organizers-leads-scraper`
- **现成 n8n 工作流**：[`workflows/luma-b2b-event-leads.json`](./workflows/luma-b2b-event-leads.json)（每日定时增量拉新 → 过滤含邮箱/LinkedIn 线索 → 同步 Clay / HubSpot Webhook + Slack 推送）

---

## 支持的五大海外商业数据源（纯 HTTP 云端高速引擎）

1. **Luma 全球科技/AI 活动与主办方 B2B 线索（`lu.ma` / `luma.com` — Store #5）** — 87 个全球枢纽、15.1s/25 场、48% 官网 1-hop 邮箱命中率、隐藏报名人数与 Stripe 付费信号，`$1.50 / 1,000 场`。
2. **新加坡政府采购与中标公示网（`GeBIZ`）** — 实时提取公开招标（Tender）/ 报价（ITQ）、采购官员直属邮箱、分项采购清单以及历史中标供应商与新币（SGD）中标金额。
3. **全美联邦、州、县市及学区政府标讯网（`BidNet Direct` / SOVRA）** — 覆盖美国全部 55 个州与领地，自动换算 UTC ISO-8601 截标时间、AI 采购摘要及跨次增量去重。
4. **加拿大联邦、省、市政及 MASH 政府招标网（`MERX`）** — 覆盖加拿大全境 13 省/地区，解锁采购官直邮/电话、中标供应商及合同金额。
5. **北美最大清仓、罚没与遗产拍卖聚合网（`HiBid` — 美国 + 加拿大）** — 实时在拍最高价、历史成交槌价（`priceRealized`）、含买家佣金全包价、截拍倒计时过滤及拍卖行直联方式。

| 数据源 | Apify Store 云端引擎主页 | 托管式 MCP 接入地址（`mcp.apify.com`） |
| :--- | :--- | :--- |
| **Luma 活动 B2B 线索（新增）** | [`clearbid-data/luma-events-organizers-leads-scraper`](https://apify.com/clearbid-data/luma-events-organizers-leads-scraper) | `https://mcp.apify.com/?tools=clearbid-data/luma-events-organizers-leads-scraper` |
| **新加坡 GeBIZ** | [`clearbid-data/singapore-gebiz-tenders-awards-scraper`](https://apify.com/clearbid-data/singapore-gebiz-tenders-awards-scraper) | `https://mcp.apify.com/?tools=clearbid-data/singapore-gebiz-tenders-awards-scraper` |
| **美国 BidNet Direct** | [`clearbid-data/bidnet-direct-government-bids-scraper`](https://apify.com/clearbid-data/bidnet-direct-government-bids-scraper) | `https://mcp.apify.com/?tools=clearbid-data/bidnet-direct-government-bids-scraper` |
| **加拿大 MERX** | [`clearbid-data/canada-merx-government-tenders-scraper`](https://apify.com/clearbid-data/canada-merx-government-tenders-scraper) | `https://mcp.apify.com/?tools=clearbid-data/canada-merx-government-tenders-scraper` |
| **美加拍卖 HiBid** | [`clearbid-data/hibid-auctions-lots-scraper`](https://apify.com/clearbid-data/hibid-auctions-lots-scraper) | `https://mcp.apify.com/?tools=clearbid-data/hibid-auctions-lots-scraper` |

*(注：Apify 新注册账号每月自带 **$5.00 免费额度**，足够支撑每月数百次定时线索、标讯与拍卖监控运行。)*

---

## 1. 本地安装与离线计算工具使用

克隆仓库并运行单元测试（零第三方依赖，要求 Node.js >= 20）：

```bash
git clone https://github.com/buffq/clearbid-toolkit.git
cd clearbid-toolkit
npm test
```

### A. 拍卖套利“最高可举牌槌价”反推计算器（离线免 API Key 直接运行）

```bash
node ./bin/clearbid.js margin --resale 500 --bp 15 --shipping 25 --fee 13 --roi 40
```

### B. 政企标讯 Bid / No-Go 自动评分与 Markdown 投标日报生成

```js
import { ClearBidClient, formatRfpMarkdownDigest } from './src/index.js';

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

将 [`mcp/cursor_mcp.json`](./mcp/cursor_mcp.json) 复制到 `.cursor/mcp.json`（本地 `clearbid-mcp` v1.2.0 原生暴露全部 **7 个 MCP 工具**，含 `search_luma_event_leads`），或直接使用托管式 MCP 地址：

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

---

## 3. 现成可导入的 `n8n` 自动化监控工作流（5 套）

直接复制 [`./workflows`](./workflows) 目录下的 JSON 文件，在 n8n 画布中按 `Ctrl+V`（或选择 `Import from File`）即可一键导入：

1. **[`workflows/luma-b2b-event-leads.json`](./workflows/luma-b2b-event-leads.json)** *(v1.2.0 新增)* — 每日早 8 点抓取旧金山/纽约/伦敦 Luma AI 活动主办方线索（`onlyNewSinceLastRun: true` + 1-hop 官网邮箱提取）→ 同步 Clay / HubSpot Webhook + Slack 通知。
2. **[`workflows/bidnet-us-gov-rfp-monitor.json`](./workflows/bidnet-us-gov-rfp-monitor.json)** — 每天早 8 点自动巡检美国联邦与州地政府新发布 RFP → 推送 Slack + 写入 Google Sheets 台账。
3. **[`workflows/merx-canada-tender-monitor.json`](./workflows/merx-canada-tender-monitor.json)** — 每日自动追踪加拿大联邦及省市 MERX 公开招标与采购官邮箱 → 推送 Slack + Google Sheets。
4. **[`workflows/hibid-hourly-deal-sniper.json`](./workflows/hibid-hourly-deal-sniper.json)** — 每小时自动狙击美加 HiBid 临期低价拍品（`closingWithinHours: 24` + 含佣全包价过滤）→ Slack 捡漏提醒 + Google Sheets 比价表。
5. **[`workflows/gebiz-singapore-tender-monitor.json`](./workflows/gebiz-singapore-tender-monitor.json)** — 每日自动抓取新加坡 GeBIZ 最新政府招标与采购官直邮联系方式 → Slack 汇总推送 + Google Sheets 归档。

---

## 开源协议

MIT © [ClearBid Data](https://apify.com/clearbid-data)
