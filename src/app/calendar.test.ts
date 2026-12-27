import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import {
  describeMonth,
  groupByClosing,
  harvestBars,
  monthsLeft,
  planCrop,
} from "./calendar.ts";
import { MONTHS, toCrop } from "./crops.ts";
import type { Plant } from "./types.ts";

const shipped: Plant[] = JSON.parse(
  readFileSync(new URL("../../public/plants.json", import.meta.url), "utf8"),
);
const crop = (planting: string, daysToHarvest = "50–85") =>
  toCrop({ ...shipped[0], planting, daysToHarvest });

/** Dates have a space that does not break, see `longDate`. */
const plain = (text: string) => text.replaceAll("\u00a0", " ");

const DECEMBER = 11;
const today = new Date(2026, DECEMBER, 27);

test("every plant that ships with the app has months and days", () => {
  for (const { title, openMonths, days } of shipped.map(toCrop)) {
    assert.ok(openMonths.includes(true), title);
    assert.ok(days[0] > 0 && days[1] >= days[0], title);
  }
});

test("a title is split into a name and the rest", () => {
  const names = ["Bitter Gourd / Ampalaya", "Arugula (Rocket)", "Thyme"]
    .map((title) => toCrop({ ...shipped[0], title }))
    .map(({ name, alias }) => [name, alias]);
  assert.deepEqual(names, [
    ["Bitter Gourd", "Ampalaya"],
    ["Arugula", "Rocket"],
    ["Thyme", ""],
  ]);
});

test("counts the months left in a window, also over the new year", () => {
  const left = (planting: string) =>
    [DECEMBER, 1, 2, 5].map((month) => monthsLeft(crop(planting), month));
  assert.deepEqual(left("Nov–Feb"), [3, 1, 0, 0]);
  assert.deepEqual(left("Oct–Feb, May–Sep"), [3, 1, 0, 9]);
  assert.deepEqual(left("Dec"), [1, 0, 0, 0]);
  assert.deepEqual(left("Any month"), [12, 12, 12, 12]);
});

test("groups the crops by when they close, soonest first", () => {
  const crops = ["Any month", "Dec–Mar", "Nov–Feb", "Jun–Sep", "Dec–Feb"];
  const groups = groupByClosing(crops.map((c) => crop(c)), DECEMBER);
  assert.deepEqual(
    groups.map(({ left, crops }) => [left, crops.map((c) => c.planting)]),
    [
      [3, ["Nov–Feb", "Dec–Feb"]],
      [4, ["Dec–Mar"]],
      [12, ["Any month"]],
    ],
  );
});

test("describes the current month and any other month", () => {
  const crops = ["Any month", "Dec–Mar", "Nov–Feb"].map((c) => crop(c));
  const describe = (month: number) => describeMonth(crops, month, today);
  assert.equal(
    describe(DECEMBER),
    "3 of 3 plants can be sown now. 1 of them closes before March.",
  );
  assert.equal(
    describe(1),
    "3 of 3 plants can be sown in February. For 1 of them it is the last month.",
  );
  assert.equal(describe(5), "1 of 3 plants can be sown in June.");
});

test("plans a crop that can be sown today", () => {
  const plan = planCrop(crop("Nov–Feb"), DECEMBER, today);
  assert.equal(
    plain(plan.text),
    "Sow today, harvest from 15 February to 22 March",
  );
  assert.equal(plan.start, "15\u00a0Feb");
  assert.equal(plain(plan.range), "15 Feb to 22 Mar");
});

test("plans a crop for another month, and for the next month it opens", () => {
  const march = planCrop(crop("Dec–Mar", "60"), 2, today);
  assert.equal(plain(march.text), "Sow 1 March, harvest from 30 April");

  const closed = planCrop(crop("Jun–Sep", "60–75"), DECEMBER, today);
  assert.equal(
    plain(closed.text),
    "Sow from 1 June, harvest from 31 July to 15 August",
  );
  assert.equal(closed.start, "Sow in Jun");
  assert.deepEqual(closed.sow, new Date(2027, 5, 1));
});

test("gives slow crops in years, without a harvest date", () => {
  const plan = (days: string) => planCrop(crop("Any month", days), DECEMBER, today);
  assert.equal(plan("365").text, "Sow today, harvest after 1 year");
  assert.equal(plan("1095–1825").start, "3 to 5 years");
  assert.deepEqual(
    harvestBars(crop("Any month", "365"), plan("365"), today),
    [],
  );
});

test("a harvest that runs past the calendar continues at its beginning", () => {
  const late = crop("Any month", "300–350");
  const bars = harvestBars(late, planCrop(late, DECEMBER, today), today);
  assert.equal(bars.length, 2);
  assert.equal(bars[0].end, 12);
  assert.equal(bars[1].start, 0);
});

test("every plant has a clean plan in every month", () => {
  for (const plant of shipped.map(toCrop)) {
    MONTHS.forEach((_, month) => {
      const plan = planCrop(plant, month, today);
      assert.ok(plan.sow >= today, plant.title);
      assert.doesNotMatch(JSON.stringify(plan), /undefined|NaN|null/);
      for (const { start, end } of harvestBars(plant, plan, today)) {
        assert.ok(start >= 0 && end > start && end <= 12, plant.title);
      }
    });
  }
});
