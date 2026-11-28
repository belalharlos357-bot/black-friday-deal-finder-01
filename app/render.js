// Rendering for DealCheck: turns deals into HTML strings. No network,
// no fetching — the page is built from the local data file only.

import { CHECKED_ON } from './data.js';
import { pctOff, saveAmount } from './filters.js';

// "$1,399.99" — whole dollars print without cents, cents stay when present.
export function money(amount) {
  const text = amount.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return text;
}

// A short label for a store, used on chips and buttons.
export function storeLabel(store) {
  return store;
}

// The verdict badge: class name picks its colour in style.css.
export function verdictBadge(verdict) {
  const slug = verdict.toLowerCase().replace(' ', '-');
  return `<span class="badge badge-${slug}">${verdict}</span>`;
}

// One deal card in the grid. Everything a shopper needs to judge the deal
// is on the card: verdict, product, store, sale price, usual price,
// discount, saving, check time, source, and the store link.
export function dealCard(deal) {
  const pct = pctOff(deal);
  const save = saveAmount(deal);
  return `
<article class="card" data-id="${deal.id}">
  <div class="card-top">
    <span class="store-chip">${storeLabel(deal.store)}</span>
    ${verdictBadge(deal.verdict)}
  </div>
  <h3 class="card-name"><a href="#/deal/${deal.id}">${deal.name}</a></h3>
  <p class="card-cat">${deal.category}</p>
  <div class="card-prices">
    <span class="sale">${money(deal.sale)}</span>
    <span class="was">${money(deal.was)}</span>
    <span class="off">−${pct}%</span>
  </div>
  <p class="card-save">You save ${money(save)}</p>
  <p class="card-evidence">${deal.evidence}</p>
  <p class="card-checked">Checked ${CHECKED_ON} · Source: <a href="${deal.sourceUrl}" target="_blank" rel="noopener">${deal.source}</a></p>
  <div class="card-actions">
    <a class="btn-store" href="${deal.link}" target="_blank" rel="noopener">View at ${deal.store} →</a>
    <a class="btn-detail" href="#/deal/${deal.id}">Why this verdict?</a>
  </div>
</article>`;
}

// The grid of visible deals, or the empty state when nothing matches.
export function dealGrid(deals) {
  if (deals.length === 0) {
    return `<div class="empty">
      <p class="empty-title">No deals match those filters.</p>
      <p>Try a different search, or clear the filters to see all the deals again.</p>
    </div>`;
  }
  return `<div class="grid">${deals.map(dealCard).join('')}</div>`;
}

// The detail view for one deal: the full evidence, the price math, the
// source, and the same product at other stores when it is cheaper or equal
// there too.
export function dealDetail(deal) {
  const pct = pctOff(deal);
  const save = saveAmount(deal);
  const also = (deal.alsoAt ?? [])
    .map(
      (other) =>
        `<li>${other.store} — <strong>${money(other.price)}</strong> (same price)</li>`,
    )
    .join('');
  return `
<section class="detail">
  <p class="detail-back"><a href="#/">← All deals</a></p>
  <div class="detail-head">
    <div>
      <span class="store-chip">${storeLabel(deal.store)}</span>
      ${verdictBadge(deal.verdict)}
      <h2 class="detail-name">${deal.name}</h2>
      <p class="card-cat">${deal.category}</p>
    </div>
  </div>
  <div class="detail-prices">
    <div><span class="detail-label">Sale price</span><span class="sale big">${money(deal.sale)}</span></div>
    <div><span class="detail-label">Usual price</span><span class="was big">${money(deal.was)}</span></div>
    <div><span class="detail-label">Discount</span><span class="off big">−${pct}%</span></div>
    <div><span class="detail-label">You save</span><span class="save big">${money(save)}</span></div>
  </div>
  <h3 class="detail-h">Why this verdict?</h3>
  <p class="detail-evidence">${deal.evidence}</p>
  <p class="detail-note">A <strong>NEW LOW</strong> means a source says this is the lowest price ever
  found for it. <strong>STRONG</strong> is a deep cut — usually half price or a very large
  saving. <strong>GOOD</strong> is a solid, real discount. <strong>ROUTINE</strong> is a real
  discount, but a small one.</p>
  ${also ? `<h3 class="detail-h">Same deal elsewhere</h3><ul class="detail-also">${also}</ul>` : ''}
  <h3 class="detail-h">How it was checked</h3>
  <p class="detail-checked">Sale price ${money(deal.sale)} and usual price ${money(deal.was)} were
  read on ${CHECKED_ON} from <a href="${deal.sourceUrl}" target="_blank" rel="noopener">${deal.source}</a>,
  which names ${deal.store} as the store. Prices can change or sell out — check the store page
  before you buy.</p>
  <p><a class="btn-store big" href="${deal.link}" target="_blank" rel="noopener">View at ${deal.store} →</a></p>
</section>`;
}
