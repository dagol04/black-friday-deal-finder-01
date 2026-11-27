// Filtering and sorting for the deal board. Pure functions over the deals list
// so the list view and the detail view's "more like this" rail share them.

import { DEALS, discountOf, savingOf } from "./deals.js";

export const SORTS = {
  "best-discount": "Biggest discount",
  "biggest-saving": "Biggest saving ($)",
  "lowest-price": "Lowest price",
  "new-lows-first": "New lows first",
};

export const SIGNAL_ORDER = { "new-low": 0, strong: 1, routine: 2 };

export function emptyFilters() {
  return { query: "", category: "All", store: "All", minDiscount: 0, signal: "All" };
}

function matchesQuery(deal, query) {
  if (!query) return true;
  const haystack = `${deal.title} ${deal.store} ${deal.category}`.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

export function filterDeals(deals, filters) {
  return deals.filter((deal) => {
    if (!matchesQuery(deal, filters.query)) return false;
    if (filters.category !== "All" && deal.category !== filters.category) return false;
    if (filters.store !== "All" && deal.store !== filters.store) return false;
    if (discountOf(deal) < filters.minDiscount) return false;
    if (filters.signal !== "All" && deal.signal !== filters.signal) return false;
    return true;
  });
}

export function sortDeals(deals, sortKey) {
  const list = [...deals];
  switch (sortKey) {
    case "biggest-saving":
      return list.sort((a, b) => savingOf(b) - savingOf(a));
    case "lowest-price":
      return list.sort((a, b) => a.price - b.price);
    case "new-lows-first":
      return list.sort(
        (a, b) =>
          SIGNAL_ORDER[a.signal] - SIGNAL_ORDER[b.signal] ||
          discountOf(b) - discountOf(a),
      );
    case "best-discount":
    default:
      return list.sort((a, b) => discountOf(b) - discountOf(a));
  }
}

export function applyFilters(filters, sortKey) {
  return sortDeals(filterDeals(DEALS, filters), sortKey);
}

export function findDeal(id) {
  return DEALS.find((deal) => deal.id === id);
}

export function relatedDeals(deal, count = 3) {
  const sameStore = DEALS.filter((d) => d.id !== deal.id && d.store === deal.store);
  const sameCategory = DEALS.filter(
    (d) => d.id !== deal.id && d.category === deal.category && d.store !== deal.store,
  );
  const rest = DEALS.filter(
    (d) => d.id !== deal.id && d.store !== deal.store && d.category !== deal.category,
  );
  const ranked = [...sameStore, ...sameCategory, ...rest];
  return sortDeals(ranked, "best-discount").slice(0, count);
}

export function boardTotals(deals) {
  const totalSaving = deals.reduce((sum, d) => sum + savingOf(d), 0);
  const newLows = deals.filter((d) => d.signal === "new-low").length;
  return {
    count: deals.length,
    stores: new Set(deals.map((d) => d.store)).size,
    categories: new Set(deals.map((d) => d.category)).size,
    totalSaving: Math.round(totalSaving),
    newLows,
  };
}
