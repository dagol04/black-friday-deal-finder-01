// App wiring: hash routes, filter state and events. The site is a single
// page: "#/" is the board, "#/deal/<id>" is one deal, "#/new-lows" lists the
// new lows and "#/about" explains the checks. Filtering re-renders only the
// board; the search box keeps focus while you type.

import { DEALS } from "./deals.js";
import { applyFilters, emptyFilters, findDeal, relatedDeals } from "./filters.js";
import {
  aboutView,
  detailView,
  heroStatsText,
  listView,
  newLowsView,
} from "./render.js";

const app = document.getElementById("app");
const heroStats = document.getElementById("hero-stats");

const filters = emptyFilters();
let sortKey = "best-discount";
let lastRoute = "";

function route() {
  const hash = location.hash || "#/";
  const parts = hash.replace(/^#\/?/, "").split("/");
  if (parts[0] === "deal" && parts[1]) return { name: "deal", id: parts[1] };
  if (parts[0] === "new-lows") return { name: "new-lows" };
  if (parts[0] === "about") return { name: "about" };
  return { name: "list" };
}

function render() {
  const current = route();
  document.querySelectorAll("[data-nav]").forEach((link) => {
    const target = link.dataset.nav === "deals" ? "list" : link.dataset.nav;
    link.classList.toggle("active", current.name === target);
  });

  if (current.name === "deal") {
    const deal = findDeal(current.id);
    if (!deal) {
      app.innerHTML = `<p class="empty">That deal is not on the board. <a href="#/">Back to all deals</a></p>`;
    } else {
      app.innerHTML = detailView(deal, relatedDeals(deal));
    }
    lastRoute = "deal";
    window.scrollTo(0, 0);
    return;
  }

  if (current.name === "new-lows") {
    app.innerHTML = newLowsView();
    lastRoute = "new-lows";
    window.scrollTo(0, 0);
    return;
  }

  if (current.name === "about") {
    app.innerHTML = aboutView();
    lastRoute = "about";
    window.scrollTo(0, 0);
    return;
  }

  // List view: re-render the board, then restore the search box focus and
  // caret so typing in the filter does not lose your place.
  const active = document.activeElement;
  const caret = active && active.id === "filter-query" ? active.selectionStart : null;
  app.innerHTML = listView(applyFilters(filters, sortKey), filters, sortKey);
  if (caret !== null) {
    const box = document.getElementById("filter-query");
    box.focus();
    box.setSelectionRange(caret, caret);
  }
  lastRoute = "list";
}

function readFiltersFromDom() {
  const query = document.getElementById("filter-query");
  const category = document.getElementById("filter-category");
  const store = document.getElementById("filter-store");
  const discount = document.getElementById("filter-discount");
  const signal = document.getElementById("filter-signal");
  const sort = document.getElementById("filter-sort");
  if (query) filters.query = query.value;
  if (category) filters.category = category.value;
  if (store) filters.store = store.value;
  if (discount) filters.minDiscount = Number(discount.value);
  if (signal) filters.signal = signal.value;
  if (sort) sortKey = sort.value;
}

app.addEventListener("input", (event) => {
  if (event.target.id === "filter-query") {
    readFiltersFromDom();
    render();
  }
});

app.addEventListener("change", (event) => {
  if (event.target.matches("#filter-category, #filter-store, #filter-discount, #filter-signal, #filter-sort")) {
    readFiltersFromDom();
    render();
  }
});

window.addEventListener("hashchange", render);

heroStats.textContent = heroStatsText();
render();
