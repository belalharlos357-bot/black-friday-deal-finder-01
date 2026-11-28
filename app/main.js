// DealCheck wiring: state, controls, hash routing and the render loop.
// The page is a single view with two states — the deal grid, and one deal's
// detail page at #/deal/<id>. Every control re-renders from the same state,
// so what the screenshots show is exactly what the code does.

import { CATEGORIES, CHECKED_ON, DEALS, SOURCES, STORES } from './data.js';
import { applyFilters, emptyState, sortDeals, totalSavings, verdictCounts } from './filters.js';
import { dealDetail, dealGrid, money } from './render.js';

const state = emptyState();
const root = document.getElementById('view');
const resultLine = document.getElementById('result-line');

// The header strip: how many deals, how much they save together, how many
// are new lows — all computed from the data, never typed by hand.
function renderStats() {
  const counts = verdictCounts(DEALS);
  document.getElementById('stat-deals').textContent = String(DEALS.length);
  document.getElementById('stat-stores').textContent = String(STORES.length);
  document.getElementById('stat-save').textContent = money(totalSavings(DEALS));
  document.getElementById('stat-lows').textContent = String(counts['NEW LOW']);
  document.getElementById('stat-checked').textContent = CHECKED_ON;
}

// The category pills under the search box.
function renderCategoryPills() {
  const wrap = document.getElementById('category-pills');
  const all = ['All', ...CATEGORIES];
  wrap.innerHTML = all
    .map(
      (cat) =>
        `<button type="button" class="pill${state.category === cat ? ' active' : ''}" data-cat="${cat}">${cat}</button>`,
    )
    .join('');
}

// The store and discount dropdowns.
function renderSelects() {
  const storeSel = document.getElementById('store-select');
  storeSel.innerHTML =
    '<option value="All">All stores</option>' +
    STORES.map((s) => `<option value="${s}">${s}</option>`).join('');
  storeSel.value = state.store;
  document.getElementById('off-select').value = String(state.minOff);
  document.getElementById('sort-select').value = state.sort;
}

// The footer: where every price was read, and what each verdict means.
function renderSources() {
  const list = document.getElementById('source-list');
  list.innerHTML = SOURCES.map(
    (s) => `<li><a href="${s.url}" target="_blank" rel="noopener">${s.name}</a> — ${s.note}</li>`,
  ).join('');
}

// The main view: grid, or one deal's detail page when the hash says so.
function renderView() {
  const hash = window.location.hash;
  const match = hash.match(/^#\/deal\/([\w-]+)$/);
  if (match) {
    const deal = DEALS.find((d) => d.id === match[1]);
    if (deal) {
      root.innerHTML = dealDetail(deal);
      resultLine.textContent = `${deal.name} — ${deal.store}`;
      window.scrollTo(0, 0);
      return;
    }
  }
  const visible = sortDeals(applyFilters(DEALS, state), state.sort);
  root.innerHTML = dealGrid(visible);
  resultLine.textContent = `Showing ${visible.length} of ${DEALS.length} deals · sorted by ${document
    .getElementById('sort-select')
    .selectedOptions[0].textContent.toLowerCase()}`;
}

// Wire every control to the state, then render.
function bindControls() {
  document.getElementById('search').addEventListener('input', (event) => {
    state.query = event.target.value;
    renderView();
  });
  document.getElementById('category-pills').addEventListener('click', (event) => {
    const button = event.target.closest('[data-cat]');
    if (!button) return;
    state.category = button.dataset.cat;
    renderCategoryPills();
    renderView();
  });
  document.getElementById('store-select').addEventListener('change', (event) => {
    state.store = event.target.value;
    renderView();
  });
  document.getElementById('off-select').addEventListener('change', (event) => {
    state.minOff = Number(event.target.value);
    renderView();
  });
  document.getElementById('sort-select').addEventListener('change', (event) => {
    state.sort = event.target.value;
    renderView();
  });
  document.getElementById('clear-filters').addEventListener('click', () => {
    Object.assign(state, emptyState());
    document.getElementById('search').value = '';
    renderCategoryPills();
    renderSelects();
    renderView();
  });
  window.addEventListener('hashchange', renderView);
}

renderStats();
renderCategoryPills();
renderSelects();
renderSources();
bindControls();
renderView();
