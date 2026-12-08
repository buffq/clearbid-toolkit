/**
 * ClearBid Cloud API Client (Zero-Dependency ESM SDK)
 *
 * Connects Node.js apps, AI agents, and CLI pipelines to ClearBid Data's
 * managed cloud extraction endpoints on Apify (Singapore GeBIZ, US BidNet Direct,
 * and North American HiBid Auctions).
 */

export const ACTORS = {
  gebiz: 'clearbid-data~singapore-gebiz-tenders-awards-scraper',
  bidnet: 'clearbid-data~bidnet-direct-government-bids-scraper',
  merx: 'clearbid-data~canada-merx-government-tenders-scraper',
  hibid: 'clearbid-data~hibid-auctions-lots-scraper',
  luma: 'clearbid-data~luma-events-organizers-leads-scraper'
};

export class ClearBidClient {
  /**
   * @param {object} [options]
   * @param {string} [options.token] Apify API token (defaults to process.env.APIFY_TOKEN)
   * @param {number} [options.timeoutSecs=300] Synchronous run timeout in seconds
   * @param {typeof fetch} [options.fetchImpl] Injectable fetch for testing
   */
  constructor(options = {}) {
    this.token = options.token || process.env.APIFY_TOKEN || '';
    this.timeoutSecs = options.timeoutSecs ?? 300;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch;
  }

  async _runActor(actorSlug, input = {}) {
    if (!this.token) {
      throw new Error(
        'Missing APIFY_TOKEN. Set process.env.APIFY_TOKEN or pass { token } to new ClearBidClient({ token }).'
      );
    }
    const url = `https://api.apify.com/v2/acts/${actorSlug}/run-sync-get-dataset-items?timeout=${this.timeoutSecs}`;
    const res = await this.fetchImpl(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout((this.timeoutSecs + 15) * 1000)
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`ClearBid API HTTP ${res.status}: ${errText.slice(0, 300)}`);
    }
    return res.json();
  }

  /** Search live Singapore GeBIZ tenders, quotations & SGD contract awards. */
  async searchGeBIZ(input = {}) {
    return this._runActor(ACTORS.gebiz, input);
  }

  /** Search open or closed US Federal, State & Local government RFPs on BidNet Direct. */
  async searchBidNet(input = {}) {
    return this._runActor(ACTORS.bidnet, input);
  }

  /** Search open, closed, or awarded Canadian Federal, Provincial & Municipal tenders on MERX. */
  async searchMerx(input = {}) {
    return this._runActor(ACTORS.merx, input);
  }

  /** Search live or sold North American auction lots across USA & Canada on HiBid. */
  async searchHiBid(input = {}) {
    return this._runActor(ACTORS.hibid, input);
  }

  /** Discover Luma (lu.ma / luma.com) events, AI/startup organizers, LinkedIn/X URLs & B2B contact emails across 87 hubs. */
  async searchLuma(input = {}) {
    return this._runActor(ACTORS.luma, input);
  }
}
