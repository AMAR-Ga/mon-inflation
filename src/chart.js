// Graphique en SVG, sans bibliothèque : deux courbes en base 100.

const NS = "http://www.w3.org/2000/svg";
const PAD = { top: 12, right: 92, bottom: 26, left: 34 };

function el(name, attrs = {}, parent) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (parent) parent.appendChild(node);
  return node;
}

function niceStep(range) {
  const raw = range / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw);
}

const fmt = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1, minimumFractionDigits: 1 });

export function drawChart(container, { months, you, france, monthLabel }) {
  const W = Math.max(280, Math.round(container.clientWidth || 520));
  const H = W < 440 ? 200 : 240;
  container.textContent = "";
  const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img" });
  svg.setAttribute("aria-label", `Vos prix passent de 100 à ${fmt.format(you.at(-1))}, ceux de la France à ${fmt.format(france.at(-1))}.`);

  const all = you.concat(france);
  let lo = Math.min(...all), hi = Math.max(...all);
  const step = niceStep(Math.max(hi - lo, 2));
  lo = Math.floor(lo / step) * step;
  hi = Math.ceil(hi / step) * step;

  const n = months.length;
  const x = (i) => PAD.left + (i / (n - 1)) * (W - PAD.left - PAD.right);
  const y = (v) => PAD.top + (1 - (v - lo) / (hi - lo)) * (H - PAD.top - PAD.bottom);

  const grid = el("g", { class: "grid" }, svg);
  const axis = el("g", { class: "axis" }, svg);
  for (let v = lo; v <= hi + 1e-9; v += step) {
    el("line", { x1: PAD.left, x2: W - PAD.right, y1: y(v), y2: y(v) }, grid);
    const t = el("text", { x: PAD.left - 8, y: y(v) + 4, "text-anchor": "end" }, axis);
    t.textContent = Math.round(v);
  }

  // Repères en années : au plus 7 étiquettes.
  const januaries = months.map((m, i) => [m, i]).filter(([m]) => m.endsWith("-01"));
  const every = Math.ceil(januaries.length / (W < 440 ? 4 : 7)) || 1;
  const ticks = januaries.length >= 2 ? januaries.filter((_, k) => k % every === 0)
    : [[months[0], 0], [months[n - 1], n - 1]];
  for (const [m, i] of ticks) {
    const t = el("text", { x: x(i), y: H - 6, "text-anchor": "middle" }, axis);
    t.textContent = januaries.length >= 2 ? m.slice(0, 4) : monthLabel(m, true);
  }

  const path = (vals) => vals.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  el("path", { class: "line line-france", d: path(france) }, svg);
  el("path", { class: "line line-you", d: path(you) }, svg);

  // Étiquettes directes en bout de courbe, écartées si elles se chevauchent.
  let yy = y(you.at(-1)), yf = y(france.at(-1));
  if (Math.abs(yy - yf) < 15) {
    const mid = (yy + yf) / 2, up = yy <= yf ? -1 : 1;
    yy = mid + up * 7.5; yf = mid - up * 7.5;
  }
  const lx = W - PAD.right + 8;
  const ly = el("text", { class: "end-label", x: lx, y: yy + 4, fill: "var(--you)" }, svg);
  ly.textContent = `Vous ${fmt.format(you.at(-1))}`;
  const lf = el("text", { class: "end-label", x: lx, y: yf + 4, fill: "var(--france)" }, svg);
  lf.textContent = `France ${fmt.format(france.at(-1))}`;

  // Curseur au survol : le mois et les deux valeurs.
  const cursor = el("g", { class: "cursor", visibility: "hidden" }, svg);
  const vline = el("line", { y1: PAD.top, y2: H - PAD.bottom }, cursor);
  const dotY = el("circle", { r: 4.5, fill: "var(--you)" }, cursor);
  const dotF = el("circle", { r: 4, fill: "var(--france)" }, cursor);
  const tip = el("text", { class: "tip", y: PAD.top + 4 }, cursor);

  const hit = el("rect", { x: PAD.left, y: 0, width: W - PAD.left - PAD.right, height: H, fill: "transparent" }, svg);
  const move = (evt) => {
    const box = svg.getBoundingClientRect();
    const px = ((evt.clientX - box.left) / box.width) * W;
    const i = Math.max(0, Math.min(n - 1, Math.round(((px - PAD.left) / (W - PAD.left - PAD.right)) * (n - 1))));
    const cx = x(i);
    vline.setAttribute("x1", cx); vline.setAttribute("x2", cx);
    dotY.setAttribute("cx", cx); dotY.setAttribute("cy", y(you[i]));
    dotF.setAttribute("cx", cx); dotF.setAttribute("cy", y(france[i]));
    tip.textContent = `${monthLabel(months[i])}  ·  vous ${fmt.format(you[i])}  ·  France ${fmt.format(france[i])}`;
    const anchorRight = cx > W / 2;
    tip.setAttribute("x", anchorRight ? cx - 8 : cx + 8);
    tip.setAttribute("text-anchor", anchorRight ? "end" : "start");
    cursor.setAttribute("visibility", "visible");
  };
  hit.addEventListener("pointermove", move);
  hit.addEventListener("pointerdown", move);
  hit.addEventListener("pointerleave", () => cursor.setAttribute("visibility", "hidden"));

  container.appendChild(svg);
}
