// Search, filter and sort logic for DealCheck. Pure functions over the
// deal list: no DOM here, so the rules are easy to test and to read.

import { VERDICTS } from './data.js';

// The discount of a deal, as a whole-number percent, computed from its two
// prices so the number on screen always matches the prices shown.
export function pctOff(deal) {
  return Math.round(((deal.was - deal.sale) / deal.was) * 100);
}

// The dollars a shopper saves on this deal.
export function saveAmount(deal) {
  return deal.was - deal.sale;
}

// Verdict strength, strongest first, for sorting by "best deal".
export function verdictRank(verdict) {
  const at = VERDICTS.indexOf(verdict);
  return at < 0 ? VERDICTS.length : at;
}

// The finder's state: what the shopper typed and picked.
export function emptyState() {
  return { query: '', category: 'All', store: 'All', minOff: 0, sort: 'pct' };
}

// One deal matches the state when it passes every active filter.
export function dealMatches(deal, state) {
  if (state.category !== 'All' && deal.category !== state.category) return false;
  if (state.store !== 'All' && deal.store !== state.store) return false;
  if (pctOff(deal) < state.minOff) return false;
  const q = state.query.trim().toLowerCase();
  if (q) {
    const hay = `${deal.name} ${deal.store} ${deal.category} ${deal.verdict}`.toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

// Keep only the deals the state asks for.
export function applyFilters(deals, state) {
  return deals.filter((deal) => dealMatches(deal, state));
}

// Order the visible deals. Sort keys:
//   pct    — biggest percentage off first
//   save   — biggest dollar saving first
//   verdict— best verdict first, then biggest percentage
//   price  — lowest sale price first
//   name   — A to Z
export function sortDeals(deals, sortKey) {
  const list = [...deals];
  switch (sortKey) {
    case 'save':
      return list.sort((a, b) => saveAmount(b) - saveAmount(a));
    case 'verdict':
      return list.sort(
        (a, b) => verdictRank(a.verdict) - verdictRank(b.verdict) || pctOff(b) - pctOff(a),
      );
    case 'price':
      return list.sort((a, b) => a.sale - b.sale);
    case 'name':
      return list.sort((a, b) => a.name.localeCompare(b.name));
    case 'pct':
    default:
      return list.sort((a, b) => pctOff(b) - pctOff(a));
  }
}

// Total dollars saved across a list of deals.
export function totalSavings(deals) {
  return deals.reduce((sum, deal) => sum + saveAmount(deal), 0);
}

// How many deals in a list carry each verdict.
export function verdictCounts(deals) {
  const counts = Object.fromEntries(VERDICTS.map((v) => [v, 0]));
  for (const deal of deals) {
    if (deal.verdict in counts) counts[deal.verdict] += 1;
  }
  return counts;
}
