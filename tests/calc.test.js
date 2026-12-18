import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ITEMS, GROUPS } from "../src/categories.js";
import { itemIndex, averageBudget, personalInflation, annualized } from "../src/calc.js";

const data = JSON.parse(readFileSync(new URL("../data/ipc.json", import.meta.url)));
const last = data.months.length - 1;

test("les postes du budget couvrent tout le panier INSEE, sans doublon", () => {
  const codes = ITEMS.flatMap((it) => it.codes);
  assert.equal(new Set(codes).size, codes.length);
  assert.deepEqual([...codes].sort(), Object.keys(data.series).sort());
  assert.equal(GROUPS.length, 4);
});

test("un budget consacré à un seul poste suit exactement son indice", () => {
  const budget = { carburant: 100 };
  const r = personalInflation(data, ITEMS, budget, 0, last);
  const v = data.series["0722"].values;
  assert.ok(Math.abs(r.rate - (v[last] / v[0] - 1)) < 1e-12);
});

test("le ménage moyen retrouve l'inflation officielle à moins d'un point près", () => {
  const budget = averageBudget(data, ITEMS);
  for (const start of [0, data.months.indexOf("2020-01"), last - 12]) {
    const r = personalInflation(data, ITEMS, budget, start, last);
    assert.ok(Math.abs(r.rate - r.official) < 0.01, `écart trop grand depuis ${data.months[start]}`);
  }
});

test("les contributions s'additionnent pour donner l'inflation personnelle", () => {
  const budget = averageBudget(data, ITEMS);
  const r = personalInflation(data, ITEMS, budget, 0, last);
  const sum = r.contributions.reduce((s, c) => s + c.points, 0);
  assert.ok(Math.abs(sum - r.rate) < 1e-12);
});

test("multiplier le budget par deux ne change pas l'inflation", () => {
  const a = { loyer: 500, courses: 300, carburant: 100 };
  const b = { loyer: 1000, courses: 600, carburant: 200 };
  const ra = personalInflation(data, ITEMS, a, 0, last).rate;
  const rb = personalInflation(data, ITEMS, b, 0, last).rate;
  assert.ok(Math.abs(ra - rb) < 1e-12);
});

test("un budget vide ou une période inversée ne donnent pas de résultat", () => {
  assert.equal(personalInflation(data, ITEMS, {}, 0, last), null);
  assert.equal(personalInflation(data, ITEMS, { loyer: 1 }, last, 0), null);
});

test("indice composite : moyenne pondérée des indices", () => {
  const idx = itemIndex(data, ["043", "044"]);
  const [a, b] = [data.series["043"], data.series["044"]];
  const expected = (a.weight * a.values[5] + b.weight * b.values[5]) / (a.weight + b.weight);
  assert.ok(Math.abs(idx[5] - expected) < 1e-9);
});

test("annualisation", () => {
  assert.ok(Math.abs(annualized(0.21, 24) - 0.1) < 1e-9);
});
