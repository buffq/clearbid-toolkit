/**
 * Standalone Government RFP Bid / No-Go Scorer & Markdown Digest Formatter.
 *
 * Works offline on normalized GeBIZ or BidNet Direct tender records to rank
 * opportunities against a vendor's target keywords, negative disqualifiers,
 * and submission deadline urgency.
 */

/**
 * Score a normalized tender/RFP record from 0 to 100.
 *
 * @param {object} record GeBIZ or BidNet normalized record
 * @param {object} profile Vendor capability profile
 * @param {string[]} [profile.coreKeywords=[]] High-value capability terms (+25 each, up to 75)
 * @param {string[]} [profile.bonusKeywords=[]] Secondary terms (+10 each, up to 25)
 * @param {string[]} [profile.disqualifiers=[]] Hard-pass terms (sets score to 0)
 * @param {number}   [profile.minHoursNeeded=24] Minimum hours required to prepare a proposal
 */
export function scoreRfpOpportunity(record, profile = {}) {
  const coreKeywords = (profile.coreKeywords || []).map((k) => k.toLowerCase().trim()).filter(Boolean);
  const bonusKeywords = (profile.bonusKeywords || []).map((k) => k.toLowerCase().trim()).filter(Boolean);
  const disqualifiers = (profile.disqualifiers || []).map((k) => k.toLowerCase().trim()).filter(Boolean);
  const minHoursNeeded = profile.minHoursNeeded ?? 24;

  const haystack = [
    record.title,
    record.aiOverview,
    record.description,
    record.category,
    record.agency,
    record.issuingOrganization,
    ...(Array.isArray(record.lineItems) ? record.lineItems.map((i) => i.description) : [])
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  const matchedDisqualifiers = disqualifiers.filter((kw) => haystack.includes(kw));
  if (matchedDisqualifiers.length > 0) {
    return {
      score: 0,
      verdict: 'NO_GO',
      reason: `Disqualified by: ${matchedDisqualifiers.join(', ')}`,
      matchedCore: [],
      matchedBonus: [],
      hoursLeft: computeHoursUntil(record.closingAtIso)
    };
  }

  const hoursLeft = computeHoursUntil(record.closingAtIso);
  if (hoursLeft !== null && hoursLeft < minHoursNeeded) {
    return {
      score: 10,
      verdict: 'TOO_LATE',
      reason: `Closes in ${hoursLeft}h (< ${minHoursNeeded}h prep threshold)`,
      matchedCore: [],
      matchedBonus: [],
      hoursLeft
    };
  }

  const matchedCore = coreKeywords.filter((kw) => haystack.includes(kw));
  const matchedBonus = bonusKeywords.filter((kw) => haystack.includes(kw));

  const corePoints = Math.min(75, matchedCore.length * 25);
  const bonusPoints = Math.min(25, matchedBonus.length * 10);
  const score = Math.min(100, corePoints + bonusPoints);

  const verdict = score >= 50 ? 'STRONG_BID' : score >= 25 ? 'REVIEW' : 'LOW_FIT';
  return {
    score,
    verdict,
    reason:
      matchedCore.length > 0
        ? `Matched core capabilities: ${matchedCore.join(', ')}`
        : 'No core capability keywords matched',
    matchedCore,
    matchedBonus,
    hoursLeft
  };
}

export function computeHoursUntil(isoString, nowMs = Date.now()) {
  if (!isoString) return null;
  const target = Date.parse(isoString);
  if (Number.isNaN(target)) return null;
  return Math.round(((target - nowMs) / 3_600_000) * 10) / 10;
}

/**
 * Render a Markdown bid-alert digest table from scored GeBIZ or BidNet records.
 */
export function formatRfpMarkdownDigest(records, profile = {}) {
  const scored = records
    .map((r) => ({ record: r, eval: scoreRfpOpportunity(r, profile) }))
    .sort((a, b) => b.eval.score - a.eval.score);

  const lines = [
    '| Score | Verdict | ID | Jurisdiction / Agency | Title | Closes (UTC) | Link |',
    '|---:|---|---|---|---|---|---|'
  ];

  for (const { record, eval: ev } of scored) {
    const id = record.docCode || record.bidId || '-';
    const agency = record.agency || record.issuingOrganization || record.stateCode || 'Locked / Public Portal';
    const url = record.detailUrl || record.solicitationUrl || '';
    const title = String(record.title || '').replace(/\|/g, '\\|');
    lines.push(
      `| **${ev.score}** | \`${ev.verdict}\` | \`${id}\` | ${agency} | ${title} | ${record.closingAtIso || 'TBD'} | [Open](${url}) |`
    );
  }
  return lines.join('\n');
}
