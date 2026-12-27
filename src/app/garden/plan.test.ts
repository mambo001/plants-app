import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { toCrop } from "../crops.ts";
import type { Plant } from "../types.ts";
import {
  describeNext,
  fromDay,
  harvestStatus,
  listTasks,
  makeTimeline,
  readGarden,
  suggestCrops,
  summarize,
  toDay,
  type Planting,
} from "./plan.ts";

const plant: Plant = JSON.parse(
  readFileSync(new URL("../../../public/plants.json", import.meta.url), "utf8"),
)[0];
const crop = (title: string, changes: Partial<Plant>) =>
  toCrop({ ...plant, otherNames: undefined, title, ...changes });

const kangkong = crop("Kangkong", { daysToHarvest: "45–60" });
const radish = crop("Radish", {
  daysToHarvest: "22–35",
  fertilizerNeeds: "Light; compost at sowing",
  companionPlants: "Lettuce,Carrot",
});
const pechay = crop("Bok Choy / Pechay", {
  daysToHarvest: "50–85",
  fertilizerNeeds: "Moderate; balanced feed every 4–6 weeks",
  companionPlants: "Onion,Carrot",
  otherNames: ["Pechay (Chinese Cabbage)"],
});
const lettuce = crop("Lettuce", { daysToHarvest: "45–60" });
const carrot = crop("Carrot", { daysToHarvest: "60–80" });
const onion = crop("Onion", { planting: "Jun–Sep" });
const rosemary = crop("Rosemary", { daysToHarvest: "365" });
const crops = [kangkong, radish, pechay, lettuce, carrot, onion, rosemary];

/** Dates have a space that does not break, see `longDate`. */
const plain = (text: string) => text.replaceAll("\u00a0", " ");

const today = new Date(2026, 11, 27);
const planting = (plant: string, sown: string, more = {}): Planting => ({
  id: plant,
  plant,
  sown,
  ...more,
});
const read = (...plantings: Planting[]) =>
  readGarden(plantings, crops, today).garden;
const tasks = (...plantings: Planting[]) =>
  listTasks(read(...plantings), today).thisWeek.map(
    ({ title, detail, isDone }) => [title, plain(detail), isDone],
  );
const statuses = (garden: ReturnType<typeof read>) =>
  garden.map((item) => [item.crop.name, plain(harvestStatus(item, today))]);

test("days are kept as the day on the calendar here", () => {
  assert.equal(toDay(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
  assert.deepEqual(fromDay("2026-01-05"), new Date(2026, 0, 5));
});

test("the garden is in the order of harvest", () => {
  const garden = read(
    planting("Radish", "2026-12-12"),
    planting("Kangkong", "2026-11-10"),
  );
  assert.deepEqual(statuses(garden), [
    ["Kangkong", "Ready now"],
    ["Radish", "From 3 Jan"],
  ]);
  assert.equal(summarize(garden), "1 ready to pick, 1 growing");
});

test("a crop that was picked is no longer ready, and goes last", () => {
  const garden = read(
    planting("Kangkong", "2026-11-10", { picked: ["2026-12-26"] }),
    planting("Radish", "2026-12-12"),
  );
  assert.deepEqual(statuses(garden), [
    ["Radish", "From 3 Jan"],
    ["Kangkong", "Picked 26 Dec"],
  ]);
  assert.equal(summarize(garden), "1 growing, 1 picked");
});

test("a plant that was renamed stays in the garden, a removed one is told", () => {
  const { garden, unknown } = readGarden(
    [
      planting("Pechay (Chinese Cabbage)", "2026-12-01"),
      planting("Dragon Fruit", "2026-12-01"),
    ],
    crops,
    today,
  );
  assert.deepEqual(garden.map((item) => item.crop.name), ["Bok Choy"]);
  assert.deepEqual(unknown.map((item) => item.plant), ["Dragon Fruit"]);
});

test("asks to pick what is ready and to feed what is due", () => {
  assert.deepEqual(
    tasks(
      planting("Kangkong", "2026-11-10"),
      planting("Radish", "2026-12-12"), // ready in 7 days, next week
      planting("Bok Choy / Pechay", "2026-11-20"),
    ),
    [
      ["Pick the kangkong", "Ready since 25 Dec, pick by 9 Jan", false],
      ["Feed the bok choy", "Balanced feed, due by 1 Jan", false],
    ],
  );
  assert.deepEqual(tasks(planting("Radish", "2026-12-11")), [
    ["Pick the radish", "Ready from 2 Jan, pick by 15 Jan", false],
  ]);
});

test("does not give a date that has passed as the last day to pick", () => {
  assert.deepEqual(tasks(planting("Kangkong", "2026-10-01")), [
    ["Pick the kangkong", "Ready since 15 Nov", false],
  ]);
});

test("a tick stays for the day, picking does not come back, feeding does", () => {
  const picked = (...days: string[]) =>
    tasks(planting("Kangkong", "2026-11-10", { picked: days }));
  assert.equal(picked("2026-12-27")[0][2], true);
  assert.deepEqual(picked("2026-12-26"), []);

  const fed = (...days: string[]) =>
    tasks(planting("Bok Choy / Pechay", "2026-11-20", { fed: days })).map(
      ([title, detail, isDone]) => `${title}: ${detail}, ${isDone}`,
    );
  assert.deepEqual(fed("2026-12-27"), [
    "Feed the bok choy: Balanced feed, due by 1 Jan, true",
  ]);
  assert.deepEqual(fed("2026-12-26"), []);
  assert.deepEqual(fed("2026-11-14"), [
    "Feed the bok choy: Balanced feed, was due 26 Dec, false",
  ]);
});

test("names what comes next when there is nothing this week", () => {
  const { thisWeek, later } = listTasks(
    read(planting("Radish", "2026-12-20")),
    today,
  );
  assert.deepEqual(thisWeek, []);
  assert.equal(
    plain(describeNext(later[0], today)),
    "Next: pick the radish from 11 January.",
  );
});

test("gives the year for what is about a year away", () => {
  const garden = read(planting("Rosemary", "2026-12-27"));
  assert.deepEqual(statuses(garden), [["Rosemary", "From 27 Dec 2027"]]);
  const { later } = listTasks(garden, today);
  assert.equal(
    plain(describeNext(later[0], today)),
    "Next: pick the rosemary from 27 December 2027.",
  );
  assert.deepEqual(tasks(planting("Radish", "2025-10-01")), [
    ["Pick the radish", "Ready since 23 Oct 2025", false],
  ]);
});

test("suggests companions that can be sown now and are not there yet", () => {
  const garden = read(
    planting("Radish", "2026-12-12"),
    planting("Bok Choy / Pechay", "2026-11-20"),
  );
  const suggest = (garden: ReturnType<typeof read>) =>
    suggestCrops(garden, crops, today).map(({ crop, goesWith }) => [
      crop.name,
      goesWith,
    ]);
  assert.deepEqual(suggest(garden), [
    ["Lettuce", ["radish"]],
    ["Carrot", ["radish", "bok choy"]],
  ]);
  assert.deepEqual(suggest([]), []);
});

test("the timeline starts last month and keeps everything on it", () => {
  const { months, at } = makeTimeline(today, 4);
  assert.deepEqual(months.map(toDay), [
    "2026-11-01",
    "2026-12-01",
    "2027-01-01",
    "2027-02-01",
  ]);
  assert.equal(at(new Date(2026, 9, 1)), 0);
  assert.equal(at(new Date(2027, 2, 1)), 100);
  assert.equal(Math.round(at(today) * 10) / 10, 46.7); // as on the design
});
