import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import type { Plant } from "../src/app/types.ts";
import { checkPlants } from "./check-plants.ts";

const shipped: Plant[] = JSON.parse(
  readFileSync(new URL("../public/plants.json", import.meta.url), "utf8"),
);

const okra: Plant = {
  title: "Okra",
  season: "Year-Round",
  lifecycle: "Annual",
  sun: "Full Sun",
  water: "Moderate",
  soil: "Loamy Soil",
  spacing: "30–45 cm",
  planting: "Any month",
  edibleParts: "Pods",
  notes: "Common green okra.",
  fertilizerNeeds: "Moderate; compost",
  companionPlants: "Peppers,Basil",
  potSize: "30–45 cm pot",
  difficulty: "Easy",
  daysToHarvest: "55–65",
};
const talong: Plant = { ...okra, title: "Talong" };

test("the list that ships with the app passes unchanged", () => {
  assert.deepEqual(checkPlants(shipped, shipped), {
    plants: shipped,
    problems: [],
  });
});

test("a typo keeps the last good version and does not hold up other rows", () => {
  const { plants, problems } = checkPlants(
    [
      { ...okra, sun: "Ful Sun", water: "High" },
      { ...talong, planting: "Oct–Feb, May–Sep" },
    ],
    [okra, talong],
  );
  assert.deepEqual(plants, [
    okra,
    { ...talong, planting: "Oct–Feb, May–Sep" },
  ]);
  assert.equal(problems.length, 1);
  assert.match(problems[0], /^Okra: sun is "Ful Sun".*kept the last good/);
});

test("a new row stays out until every cell is filled in", () => {
  const sitaw = { ...okra, title: "Sitaw", planting: "", spacing: " " };
  const { plants, problems } = checkPlants([okra, sitaw], [okra]);
  assert.deepEqual(plants, [okra]);
  assert.match(
    problems[0],
    /^Sitaw: spacing is empty; planting is empty \(left out/,
  );
});

test("a plant that is in the sheet twice is used once", () => {
  const { plants, problems } = checkPlants(
    [okra, { ...okra, notes: "again" }],
    [okra],
  );
  assert.deepEqual(plants, [okra]);
  assert.match(problems[0], /^Okra: is in the sheet twice/);
});

test("numbers, stray spaces and hyphens are tidied, blank rows skipped", () => {
  const { plants, problems } = checkPlants(
    [
      { ...okra, daysToHarvest: 365, notes: "  Two  spaces " },
      { ...talong, daysToHarvest: "240 - 300", planting: "Nov-Feb" },
      Object.fromEntries(Object.keys(okra).map((column) => [column, ""])),
    ],
    [],
  );
  assert.deepEqual(problems, []);
  assert.deepEqual(plants, [
    { ...okra, daysToHarvest: "365", notes: "Two spaces" },
    { ...talong, daysToHarvest: "240–300", planting: "Nov–Feb" },
  ]);
});

test("a range that Google Sheets turned into a date is caught", () => {
  const { problems } = checkPlants(
    [{ ...okra, daysToHarvest: "2026-10-11T16:00:00.000Z" }, talong],
    [okra, talong],
  );
  assert.match(problems[0], /daysToHarvest is "2026/);
});

test("a sheet that looks wrong as a whole changes nothing", () => {
  const renamed = shipped.map(({ lifecycle, ...rest }) => ({
    ...rest,
    "life cycle": lifecycle,
  }));
  assert.throws(() => checkPlants(renamed, shipped), /no "lifecycle" column/);
  assert.throws(() => checkPlants([], shipped), /did not return any plants/);
  assert.throws(
    () => checkPlants({ error: "x" }, shipped),
    /did not return any plants/,
  );
});

test("rows merged into one crop keep their old names", () => {
  const pods = ["A", "B", "C", "D", "E", "F"].map((type) => ({
    ...okra,
    title: `Okra (${type})`,
  }));
  const { plants, problems } = checkPlants(
    [
      { ...okra, otherNames: ` ${pods.map(({ title }) => title).join(" ,")}, ` },
      { ...talong, otherNames: "", source: "https://example.com", checked: true },
    ],
    pods,
  );
  assert.deepEqual(problems, []);
  assert.deepEqual(plants, [
    { ...okra, otherNames: pods.map(({ title }) => title) },
    talong,
  ]);
});

test("many plants gone at once needs a person to confirm", () => {
  const withoutLast = (count: number) => shipped.slice(0, -count);

  assert.equal(
    checkPlants(withoutLast(5), shipped).plants.length,
    shipped.length - 5,
  );
  assert.throws(
    () => checkPlants(withoutLast(6), shipped),
    /^Error: 6 plants are no longer in the sheet, such as .*--allow-removals/,
  );
  assert.equal(
    checkPlants(withoutLast(60), shipped, Infinity).plants.length,
    shipped.length - 60,
  );
});
