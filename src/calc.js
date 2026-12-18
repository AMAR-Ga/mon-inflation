// Calculs purs, sans lien avec la page : testés dans tests/calc.test.js.

/**
 * Indice d'un poste du budget : moyenne des indices INSEE de ses postes COICOP,
 * pondérée par les pondérations officielles. Renvoie un tableau aligné sur data.months.
 */
export function itemIndex(data, codes) {
  const total = codes.reduce((s, c) => s + data.series[c].weight, 0);
  const n = data.months.length;
  const out = new Array(n).fill(0);
  for (const c of codes) {
    const { weight, values } = data.series[c];
    for (let t = 0; t < n; t++) out[t] += (weight / total) * values[t];
  }
  return out;
}

/** Budget du ménage moyen : les pondérations INSEE, ramenées à un total en euros. */
export function averageBudget(data, items, total = 2000) {
  const weights = Object.fromEntries(
    items.map((it) => [it.id, it.codes.reduce((s, c) => s + data.series[c].weight, 0)]),
  );
  const sum = Object.values(weights).reduce((a, b) => a + b, 0);
  return Object.fromEntries(items.map((it) => [it.id, Math.round((weights[it.id] / sum) * total)]));
}

/**
 * Inflation personnelle entre deux mois (indices start et end de data.months).
 * Méthode : panier fixe (indice de Laspeyres). Chaque dépense pèse sa part du budget,
 * et chaque poste évolue comme son indice INSEE.
 *
 * Renvoie { rate, official, series, officialSeries, contributions } où
 * - rate et official sont des taux (0.1 = +10 %),
 * - series et officialSeries valent 100 au mois de départ,
 * - contributions donne, par poste, sa part (en points) de l'inflation personnelle.
 */
export function personalInflation(data, items, budget, start, end) {
  const total = items.reduce((s, it) => s + Math.max(0, budget[it.id] || 0), 0);
  if (total <= 0 || start >= end) return null;

  const span = end - start + 1;
  const series = new Array(span).fill(0);
  const contributions = [];

  for (const it of items) {
    const share = Math.max(0, budget[it.id] || 0) / total;
    if (share === 0) continue;
    const idx = itemIndex(data, it.codes);
    const base = idx[start];
    for (let k = 0; k < span; k++) series[k] += share * (idx[start + k] / base) * 100;
    const change = idx[end] / base - 1;
    contributions.push({ id: it.id, label: it.label, share, change, points: share * change });
  }

  const off = data.official.values;
  const officialSeries = Array.from({ length: span }, (_, k) => (off[start + k] / off[start]) * 100);

  contributions.sort((a, b) => b.points - a.points);
  return {
    rate: series[span - 1] / 100 - 1,
    official: off[end] / off[start] - 1,
    series,
    officialSeries,
    contributions,
    total,
  };
}

/** Taux annuel moyen équivalent à une hausse totale sur un nombre de mois. */
export function annualized(rate, months) {
  if (months <= 0) return 0;
  return Math.pow(1 + rate, 12 / months) - 1;
}
