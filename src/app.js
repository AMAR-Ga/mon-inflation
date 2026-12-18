import { GROUPS, ITEMS, PROFILES } from "./categories.js";
import { averageBudget, personalInflation } from "./calc.js";
import { drawChart } from "./chart.js";

const STORAGE_KEY = "mon-inflation:budget";
const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août",
  "septembre", "octobre", "novembre", "décembre"];

const pct = new Intl.NumberFormat("fr-FR", { style: "percent", maximumFractionDigits: 1, minimumFractionDigits: 1, signDisplay: "exceptZero" });
const euro = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const pts = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1, minimumFractionDigits: 1, signDisplay: "exceptZero" });

const $ = (id) => document.getElementById(id);

function monthLabel(ym, short = false) {
  const [y, m] = ym.split("-").map(Number);
  const name = MONTHS[m - 1];
  return short ? `${name.slice(0, 4)}. ${y}` : `${name} ${y}`;
}

const state = { data: null, budget: {}, profile: null, start: 0 };

async function init() {
  const res = await fetch("data/ipc.json");
  if (!res.ok) throw new Error(`Données introuvables (${res.status})`);
  state.data = await res.json();

  const months = state.data.months;
  const last = months.length - 1;
  PROFILES[0].budget = averageBudget(state.data, ITEMS);

  const saved = loadBudget();
  if (saved) { state.budget = saved; state.profile = null; }
  else { state.budget = { ...PROFILES[1].budget }; state.profile = PROFILES[1].id; }

  state.start = Math.max(0, months.indexOf("2020-01"));

  $("last-month").textContent = monthLabel(months[last]);
  buildProfiles();
  buildGroups();
  buildPeriods();
  updateHero();
  render();
}

function loadBudget() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (raw && typeof raw === "object") return raw;
  } catch { /* stockage indisponible : on part d'un exemple */ }
  return null;
}

function saveBudget() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.budget)); } catch { /* ignoré */ }
}

function buildProfiles() {
  const box = $("profiles");
  for (const p of PROFILES) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = p.label;
    b.dataset.id = p.id;
    b.addEventListener("click", () => {
      state.budget = { ...p.budget };
      state.profile = p.id;
      saveBudget();
      syncInputs();
      render();
    });
    box.appendChild(b);
  }
}

function buildGroups() {
  const root = $("groups");
  for (const g of GROUPS) {
    const wrap = document.createElement("div");
    wrap.className = "group";
    const h = document.createElement("h3");
    h.className = "group-title";
    h.textContent = g.name;
    const ul = document.createElement("ul");
    ul.className = "group-list";
    for (const it of g.items) {
      const li = document.createElement("li");
      li.className = "row";
      const id = `in-${it.id}`;
      const label = document.createElement("label");
      label.className = "row-label";
      label.htmlFor = id;
      const name = document.createElement("span");
      name.textContent = it.label;
      label.appendChild(name);
      if (it.hint) {
        const hint = document.createElement("span");
        hint.className = "row-hint";
        hint.textContent = it.hint;
        label.appendChild(hint);
      }
      const money = document.createElement("span");
      money.className = "money";
      const input = document.createElement("input");
      Object.assign(input, { id, type: "number", min: 0, step: 10, inputMode: "numeric", placeholder: "0" });
      input.addEventListener("input", () => {
        const v = Number(input.value);
        state.budget[it.id] = Number.isFinite(v) && v > 0 ? v : 0;
        state.profile = null;
        saveBudget();
        render();
      });
      input.addEventListener("focus", () => input.select());
      const unit = document.createElement("span");
      unit.textContent = "€";
      money.append(input, unit);
      li.append(label, money);
      ul.appendChild(li);
    }
    wrap.append(h, ul);
    root.appendChild(wrap);
  }
  syncInputs();
}

function syncInputs() {
  for (const it of ITEMS) {
    const v = state.budget[it.id] || 0;
    $(`in-${it.id}`).value = v ? String(v) : "";
  }
}

function buildPeriods() {
  const months = state.data.months;
  const last = months.length - 1;
  const presets = [
    { label: "1 an", start: last - 12 },
    { label: "Depuis 2020", start: months.indexOf("2020-01") },
    { label: "Depuis 2015", start: 0 },
  ].filter((p) => p.start >= 0);

  const box = $("periods");
  for (const p of presets) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = p.label;
    b.dataset.start = p.start;
    b.addEventListener("click", () => { state.start = p.start; render(); });
    box.appendChild(b);
  }

  const select = $("start-month");
  for (let i = last - 1; i >= 0; i--) {
    const o = document.createElement("option");
    o.value = i;
    o.textContent = monthLabel(months[i]);
    select.appendChild(o);
  }
  select.addEventListener("change", () => { state.start = Number(select.value); render(); });
}

function updateHero() {
  const { months, official } = state.data;
  const from = months.indexOf("2020-01");
  if (from < 0) return;
  const rise = official.values.at(-1) / official.values[from] - 1;
  $("hero-title").textContent = `Les prix ont augmenté de ${pct.format(rise).replace("+", "")} depuis 2020. Et les vôtres\u00a0?`;
}

function render() {
  const { data } = state;
  const last = data.months.length - 1;
  const r = personalInflation(data, ITEMS, state.budget, state.start, last);

  for (const b of $("profiles").children) b.setAttribute("aria-pressed", String(b.dataset.id === state.profile));
  for (const b of $("periods").children) b.setAttribute("aria-pressed", String(Number(b.dataset.start) === state.start));
  $("start-month").value = String(state.start);

  const total = ITEMS.reduce((s, it) => s + (state.budget[it.id] || 0), 0);
  $("total").textContent = euro.format(total);

  const off = data.official.values;
  const franceRate = off[last] / off[state.start] - 1;
  $("france").textContent = pct.format(franceRate);

  if (!r) {
    $("you").textContent = "–";
    $("verdict").textContent = "Entrez au moins une dépense pour voir votre inflation.";
    $("chart").textContent = "";
    $("drivers").innerHTML = '<li class="drivers-empty">Votre budget est vide.</li>';
    return;
  }

  $("you").textContent = pct.format(r.rate);
  renderVerdict(r, total);
  drawChart($("chart"), {
    months: data.months.slice(state.start, last + 1),
    you: r.series,
    france: r.officialSeries,
    monthLabel,
  });
  $("chart-caption").textContent = `Évolution des prix, base 100 en ${monthLabel(data.months[state.start])}`;
  renderDrivers(r);
}

function renderVerdict(r, total) {
  const gap = (r.rate - r.official) * 100;
  const since = monthLabel(state.data.months[state.start]);
  const box = $("verdict");
  box.textContent = "";

  let lead;
  if (Math.abs(gap) < 0.3) lead = `Depuis ${since}, vos prix ont augmenté comme ceux de la moyenne des Français.`;
  else if (gap > 0) lead = `Depuis ${since}, vos prix ont augmenté de ${pts.format(gap).replace("+", "")} point${Math.abs(gap) >= 2 ? "s" : ""} de plus que la moyenne.`;
  else lead = `Depuis ${since}, vos prix ont augmenté de ${pts.format(-gap).replace("+", "")} point${Math.abs(gap) >= 2 ? "s" : ""} de moins que la moyenne.`;

  const then = total / (1 + r.rate);
  const strong = document.createElement("span");
  strong.textContent = lead + " ";
  const rest = document.createElement("span");
  rest.className = "muted";
  rest.textContent = `Votre budget de ${euro.format(total)} aurait coûté ${euro.format(then)} à l'époque.`;
  box.append(strong, rest);
}

function renderDrivers(r) {
  const list = $("drivers");
  list.textContent = "";
  const values = r.contributions.map((c) => c.points);
  const minNeg = Math.min(0, ...values);
  const span = Math.max(0, ...values) - minNeg || 1;
  const zero = (-minNeg / span) * 100;

  for (const c of r.contributions) {
    const li = document.createElement("li");
    li.className = "driver";

    const name = document.createElement("div");
    name.className = "driver-name";
    name.textContent = c.label;
    const small = document.createElement("small");
    small.textContent = `${Math.round(c.share * 100)} % du budget, prix ${pct.format(c.change)}`;
    name.appendChild(small);

    const track = document.createElement("div");
    track.className = "driver-track";
    const bar = document.createElement("div");
    bar.className = "driver-bar" + (c.points < 0 ? " down" : "");
    const width = (Math.abs(c.points) / span) * 100;
    bar.style.left = `${c.points < 0 ? zero - width : zero}%`;
    bar.style.width = `${Math.max(width, 0.6)}%`;
    track.appendChild(bar);

    const val = document.createElement("div");
    val.className = "driver-points";
    val.textContent = `${pts.format(c.points * 100)} pt`;

    li.append(name, track, val);
    list.appendChild(li);
  }
}

let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => state.data && render(), 150);
});

init().catch((err) => {
  document.querySelector(".layout").innerHTML =
    `<p class="verdict">Impossible de charger les données de prix. Ouvrez la page depuis un serveur web, par exemple avec <code>python -m http.server</code>.</p>`;
  console.error(err);
});
