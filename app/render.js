// Rendering for the deal board: the filter bar, the deal cards, the list view
// and the per-deal detail view. Builds DOM with plain strings and one
// escape helper; no framework, no network.

import { CATEGORIES, DEALS, STORES, discountOf, savingOf, signalLabel } from "./deals.js";
import { SORTS, boardTotals } from "./filters.js";

export function money(amount) {
  return "$" + amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function checkedLabel(iso) {
  const date = new Date(iso);
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  }) + " UTC";
}

function signalBadge(deal) {
  return `<span class="badge badge-${deal.signal}">${signalLabel(deal.signal)}</span>`;
}

export function dealCard(deal) {
  const pct = discountOf(deal);
  return `
  <article class="card">
    <div class="card-top">
      <span class="card-category">${escapeHtml(deal.category)}</span>
      ${signalBadge(deal)}
    </div>
    <h3 class="card-title"><a href="#/deal/${deal.id}">${escapeHtml(deal.title)}</a></h3>
    <p class="card-store">${escapeHtml(deal.store)}</p>
    <p class="card-prices">
      <span class="price-now">${money(deal.price)}</span>
      <span class="price-was">${money(deal.was)}</span>
      <span class="price-off">&minus;${pct}%</span>
    </p>
    <p class="card-saving">You save ${money(savingOf(deal))}</p>
    <p class="card-evidence">${escapeHtml(deal.signalNote)}</p>
    <p class="card-checked">Checked ${checkedLabel(deal.checked)} &middot; ${escapeHtml(deal.source)}</p>
    <div class="card-actions">
      <a class="btn btn-primary" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener">View at ${escapeHtml(deal.store)} &nearr;</a>
      <a class="btn btn-ghost" href="#/deal/${deal.id}">Details</a>
    </div>
  </article>`;
}

export function filterBar(filters, sortKey, resultCount) {
  const categoryOptions = ["All", ...CATEGORIES]
    .map(
      (c) =>
        `<option value="${escapeHtml(c)}"${filters.category === c ? " selected" : ""}>${escapeHtml(c)}</option>`,
    )
    .join("");
  const storeOptions = ["All", ...STORES]
    .map(
      (s) =>
        `<option value="${escapeHtml(s)}"${filters.store === s ? " selected" : ""}>${escapeHtml(s)}</option>`,
    )
    .join("");
  const discountOptions = [0, 20, 40, 50]
    .map(
      (d) =>
        `<option value="${d}"${filters.minDiscount === d ? " selected" : ""}>${d === 0 ? "Any discount" : d + "% off or more"}</option>`,
    )
    .join("");
  const signalOptions = [
    ["All", "Any verdict"],
    ["new-low", "New lows only"],
    ["strong", "Strong prices only"],
    ["routine", "Routine sales only"],
  ]
    .map(
      ([value, label]) =>
        `<option value="${value}"${filters.signal === value ? " selected" : ""}>${label}</option>`,
    )
    .join("");
  const sortOptions = Object.entries(SORTS)
    .map(
      ([value, label]) =>
        `<option value="${value}"${sortKey === value ? " selected" : ""}>${label}</option>`,
    )
    .join("");
  return `
  <section class="filters" aria-label="Search and filter deals">
    <div class="filters-row">
      <label class="field field-search">
        <span>Search</span>
        <input id="filter-query" type="search" placeholder="Try &ldquo;AirPods&rdquo;, &ldquo;OLED&rdquo;, &ldquo;vacuum&rdquo;&hellip;" value="${escapeHtml(filters.query)}">
      </label>
      <label class="field">
        <span>Category</span>
        <select id="filter-category">${categoryOptions}</select>
      </label>
      <label class="field">
        <span>Store</span>
        <select id="filter-store">${storeOptions}</select>
      </label>
      <label class="field">
        <span>Discount</span>
        <select id="filter-discount">${discountOptions}</select>
      </label>
      <label class="field">
        <span>Verdict</span>
        <select id="filter-signal">${signalOptions}</select>
      </label>
      <label class="field">
        <span>Sort by</span>
        <select id="filter-sort">${sortOptions}</select>
      </label>
    </div>
    <p class="filters-count" id="filters-count">${resultCount} of ${DEALS.length} deals</p>
  </section>`;
}

export function listView(deals, filters, sortKey) {
  const totals = boardTotals(DEALS);
  const cards = deals.map(dealCard).join("");
  const empty = deals.length === 0;
  return `
  <section class="board-head">
    <h2>All deals</h2>
    <p>${totals.count} deals across ${totals.stores} stores &middot; ${totals.newLows} new lows &middot; $${totals.totalSaving.toLocaleString("en-US")} total saving if you bought one of each</p>
  </section>
  ${filterBar(filters, sortKey, deals.length)}
  ${
    empty
      ? `<p class="empty">No deals match those filters. Clear the search or widen the discount to see the full board.</p>`
      : `<div class="grid">${cards}</div>`
  }`;
}

export function newLowsView() {
  const lows = DEALS.filter((d) => d.signal === "new-low");
  return `
  <section class="board-head">
    <h2>New lows</h2>
    <p>${lows.length} deals at the lowest price we have seen for that product. These are the first ones to buy before they sell out.</p>
  </section>
  <div class="grid">${lows.map(dealCard).join("")}</div>`;
}

export function detailView(deal, related) {
  const pct = discountOf(deal);
  return `
  <nav class="crumbs"><a href="#/">&larr; All deals</a> <span>/</span> ${escapeHtml(deal.category)} <span>/</span> ${escapeHtml(deal.store)}</nav>
  <article class="detail">
    <div class="detail-head">
      <div>
        <p class="card-category">${escapeHtml(deal.category)} &middot; ${escapeHtml(deal.store)}</p>
        <h2>${escapeHtml(deal.title)}</h2>
      </div>
      ${signalBadge(deal)}
    </div>
    <p class="detail-prices">
      <span class="price-now price-big">${money(deal.price)}</span>
      <span class="price-was">${money(deal.was)}</span>
      <span class="price-off">&minus;${pct}%</span>
      <span class="detail-saving">Save ${money(savingOf(deal))}</span>
    </p>
    <div class="detail-columns">
      <div class="detail-box">
        <h3>Why this is a deal</h3>
        <p>${escapeHtml(deal.signalNote)}</p>
        <p>${escapeHtml(deal.note)}</p>
      </div>
      <div class="detail-box">
        <h3>Checked, not guessed</h3>
        <dl class="facts">
          <div><dt>Price checked</dt><dd>${checkedLabel(deal.checked)}</dd></div>
          <div><dt>Where it was read</dt><dd>${escapeHtml(deal.source)}</dd></div>
          <div><dt>Usual price</dt><dd>${money(deal.was)}</dd></div>
          <div><dt>Discount</dt><dd>${pct}% off (${money(savingOf(deal))} saved)</dd></div>
        </dl>
        <a class="btn btn-primary" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener">View at ${escapeHtml(deal.store)} &nearr;</a>
        <p class="detail-warn">Prices move fast on Black Friday. Re-check the price on the store page before you pay.</p>
      </div>
    </div>
  </article>
  <section class="related">
    <h3>More deals like this</h3>
    <div class="grid">${related.map(dealCard).join("")}</div>
  </section>`;
}

export function aboutView() {
  const totals = boardTotals(DEALS);
  return `
  <section class="about">
    <h2>How we check</h2>
    <p>Beacon lists ${totals.count} deals from ${totals.stores} stores, checked on 27 November 2026. Every card prints when its price was read and where it was read — the store's own page or a deals roundup that names the store and quotes the price.</p>
    <h3>The verdicts</h3>
    <ul>
      <li><span class="badge badge-new-low">New low</span> — the lowest price we have seen for that product. ${totals.newLows} deals on this page earn it.</li>
      <li><span class="badge badge-strong">Strong price</span> — a genuine cut that is not a record. Most good Black Friday deals land here.</li>
      <li><span class="badge badge-routine">Routine sale</span> — a cut that shows up often, or a usual price that was rarely charged. Buy it if you need it, not because of the sticker.</li>
    </ul>
    <h3>What we do not do</h3>
    <p>We never list a product, store, price or link that no store or deals source showed when we checked it. We never copy another site's design, text or images. And a discount is only counted when the sale price and the usual price add up to it.</p>
    <p><a class="btn btn-primary" href="#/">Back to the deals</a></p>
  </section>`;
}

export function heroStatsText() {
  const totals = boardTotals(DEALS);
  return `${totals.count} deals · ${totals.stores} stores · ${totals.newLows} new lows · up to 60% off`;
}
