import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { toCrop } from "./crops.ts";
import { closingId, findCompanions, listCrops } from "./search.ts";
import type { Plant } from "./types.ts";

const plant: Plant = JSON.parse(
  readFileSync(new URL("../../public/plants.json", import.meta.url), "utf8"),
)[0];
const crop = (title: string, changes: Partial<Plant> = {}) =>
  toCrop({ ...plant, otherNames: undefined, title, ...changes });

const kamote = crop("Sweet Potato / Kamote", { daysToHarvest: "90–150" });
const spinach = crop("Spinach", {
  daysToHarvest: "45–60",
  otherNames: ["Spinach (Local / Talbos ng Kamote Type)"],
});
const chili = crop("Hot Pepper / Sili", { daysToHarvest: "70–90" });
const labuyo = crop("Bird's Eye Chili / Siling Labuyo");
const basil = crop("Basil / Balanoy", { planting: "Any month" });
const crops = [spinach, kamote, labuyo, chili, basil];

const DECEMBER = 11;
const list = (changes: Partial<Parameters<typeof listCrops>[1]>) => {
  const query = { text: "", filters: [], sort: "fast", ...changes };
  const { crops: found, isExact } = listCrops(crops, query, DECEMBER);
  return { names: found.map(({ name }) => name), isExact };
};

test("finds the English and the Filipino name, best match first", () => {
  assert.deepEqual(list({ text: "kamote" }).names, ["Sweet Potato", "Spinach"]);
  assert.deepEqual(list({ text: "sili" }).names, [
    "Hot Pepper",
    "Bird's Eye Chili",
  ]);
  assert.deepEqual(list({ text: "LABUYO chi" }).names, ["Bird's Eye Chili"]);
});

test("the whole name comes before longer names, plurals are the same word", () => {
  const onions = [crop("Bunching Onion / Leek"), crop("Onion / Sibuyas")];
  const found = (text: string) =>
    listCrops(onions, { text, filters: [], sort: "az" }, DECEMBER).crops.map(
      ({ name }) => name,
    );
  assert.deepEqual(found("onions"), ["Onion", "Bunching Onion"]);
  assert.deepEqual(found("sibuyas"), ["Onion"]);
});

test("falls back to similar names, and says so", () => {
  assert.deepEqual(list({ text: "kamotte" }), {
    names: ["Sweet Potato", "Spinach"],
    isExact: false,
  });
  assert.deepEqual(list({ text: "xyz" }), { names: [], isExact: false });
  assert.equal(list({ text: " " }).names.length, crops.length);
});

test("filters do not turn a real match into a similar one", () => {
  const result = list({ text: "kamote", filters: ["fast"] });
  assert.deepEqual(result, { names: ["Spinach"], isExact: true });
});

test("sorts by harvest, by closing month and by name", () => {
  const some = [
    crop("Closed", { planting: "Jun–Sep", daysToHarvest: "20" }),
    crop("Slow", { planting: "Nov–Feb", daysToHarvest: "90" }),
    crop("Quick / Mabilis", { planting: "Any month", daysToHarvest: "30" }),
  ];
  const sorted = (sort: string) =>
    listCrops(some, { text: "", filters: [], sort }, DECEMBER).crops.map(
      ({ name }) => name,
    );
  assert.deepEqual(sorted("fast"), ["Quick", "Slow", "Closed"]);
  assert.deepEqual(sorted("closing"), ["Slow", "Quick", "Closed"]);
  assert.deepEqual(sorted("az"), ["Closed", "Quick", "Slow"]);
});

test("names the month a crop closes in, for links", () => {
  const until = (planting: string) =>
    closingId(crop("Okra", { planting }), DECEMBER);
  assert.equal(until("Nov–Feb"), "feb");
  assert.equal(until("Any month"), "any");
  assert.equal(until("Jun–Sep"), undefined);
});

test("finds the companions a plant names", () => {
  const garden = [
    crop("Beetroot / Remolatsa"),
    crop("Onion / Sibuyas"),
    crop("Bunching Onion / Sibuyas Dahon"),
    crop("Napa Cabbage", { otherNames: ["Cabbage (Chinese / Napa)"] }),
    crop("Cabbage / Repolyo"),
    crop("Sweet Corn / Mais"),
    crop("Rosemary"),
    crop("Mung Bean / Monggo"),
    crop("Fava Bean / Broad Bean"),
    crop("Squash / Kalabasa", { otherNames: ["Pumpkin (Winter Squash)"] }),
  ];
  const named = (label: string) =>
    findCompanions(garden, label).map(({ name }) => name);
  assert.deepEqual(named("Onion"), ["Onion"]);
  assert.deepEqual(named("Cabbage"), ["Cabbage"]);
  assert.deepEqual(named("Corn"), ["Sweet Corn"]);
  assert.deepEqual(named("Pumpkin"), ["Squash"]);
  assert.deepEqual(named("Beans"), ["Mung Bean", "Fava Bean"]);
  assert.deepEqual(named("Roses"), []); // not rosemary
  assert.deepEqual(named("Shade crops under tree"), []);
});
