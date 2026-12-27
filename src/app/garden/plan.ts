import { addDays, longDate, shortDate } from "../calendar.ts";
import { findCrop, sentenceCase, type Crop } from "../crops.ts";
import { findCompanions } from "../search.ts";

/** One sowing, as kept on this device. Days are written as "2026-12-27". */
export interface Planting {
  id: string;
  /** The title of the plant. */
  plant: string;
  sown: string;
  fed?: string[];
  picked?: string[];
}

export function toDay(date: Date): string {
  const [year, month, day] = [
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate(),
  ].map((part) => String(part).padStart(2, "0"));
  return `${year}-${month}-${day}`;
}

export function fromDay(day: string): Date {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date);
}

/** A sowing with what the guide says about it. */
export interface GardenCrop {
  planting: Planting;
  crop: Crop;
  sown: Date;
  from: Date;
  to: Date;
  /** The last day it was picked. */
  picked?: Date;
  /** It can be picked, and was not yet. */
  isReady: boolean;
}

/**
 * The garden in the order of harvest, with what was picked at the end, and
 * plants the guide does not have.
 */
export function readGarden(plantings: Planting[], crops: Crop[], today: Date) {
  const garden: GardenCrop[] = [];
  const unknown: Planting[] = [];
  for (const planting of plantings) {
    const crop = findCrop(crops, planting.plant);
    if (!crop) {
      unknown.push(planting);
      continue;
    }
    const sown = fromDay(planting.sown);
    const from = addDays(sown, crop.days[0]);
    const to = addDays(sown, crop.days[1]);
    const lastPick = planting.picked?.[planting.picked.length - 1];
    const picked = lastPick ? fromDay(lastPick) : undefined;
    const isReady = !picked && from <= today;
    garden.push({ planting, crop, sown, from, to, picked, isReady });
  }
  garden.sort(
    (a, b) =>
      Number(Boolean(a.picked)) - Number(Boolean(b.picked)) ||
      a.from.getTime() - b.from.getTime(),
  );
  return { garden, unknown };
}

/** "1 ready to pick, 3 growing, 1 picked" */
export function summarize(garden: GardenCrop[]): string {
  const ready = garden.filter(({ isReady }) => isReady).length;
  const picked = garden.filter((item) => item.picked).length;
  const growing = garden.length - ready - picked;
  return [
    ready > 0 && `${ready} ready to pick`,
    growing > 0 && `${growing} growing`,
    picked > 0 && `${picked} picked`,
  ]
    .filter(Boolean)
    .join(", ");
}

/** "Ready now", "From 3 Jan", "From 27 Dec 2029" or "Picked 2 Jan". */
export function harvestStatus(item: GardenCrop, today: Date): string {
  const { from, picked, isReady } = item;
  if (picked) return `Picked ${shortDate(picked, today)}`;
  return isReady ? "Ready now" : `From ${shortDate(from, today)}`;
}

/** Reads "Moderate; compost or liquid feed every 4–6 weeks". */
function readFeeding(fertilizerNeeds: string) {
  const [, what, min, max = min] =
    /^(?:.*; )?(.+) every (\d+)(?:–(\d+))? weeks/.exec(fertilizerNeeds) ?? [];
  if (!what) return undefined;
  return { what, days: [Number(min) * 7, Number(max) * 7] };
}

export interface Task {
  planting: Planting;
  /** The days of the planting that a tick is added to. */
  kind: "fed" | "picked";
  /** "Feed the bok choy" */
  title: string;
  detail: string;
  /** When it can first be done. */
  start: Date;
  /** When it should be done. */
  due: Date;
  isDone: boolean;
}

function pickTask({ planting, crop, from, to }: GardenCrop, today: Date): Task {
  const since = `Ready ${from > today ? "from" : "since"} ${shortDate(from, today)}`;
  const isLate = to < today;
  return {
    planting,
    kind: "picked",
    title: `Pick the ${crop.name.toLowerCase()}`,
    detail: isLate ? since : `${since}, pick by ${shortDate(to, today)}`,
    start: from,
    due: from,
    isDone: false,
  };
}

function feedTask({ planting, crop }: GardenCrop, today: Date): Task | undefined {
  const feeding = readFeeding(crop.fertilizerNeeds);
  if (!feeding) return undefined;

  const before = planting.fed?.filter((day) => day !== toDay(today)) ?? [];
  const last = fromDay(before[before.length - 1] ?? planting.sown);
  const due = addDays(last, feeding.days[1]);
  return {
    planting,
    kind: "fed",
    title: `Feed the ${crop.name.toLowerCase()}`,
    detail: `${sentenceCase(feeding.what)}, ${due < today ? "was due" : "due by"} ${shortDate(due, today)}`,
    start: addDays(last, feeding.days[0]),
    due,
    isDone: false,
  };
}

/**
 * What to do in the garden, first things first. A task that is ticked today
 * stays until tomorrow, so that the tick can be taken back.
 */
export function listTasks(garden: GardenCrop[], today: Date) {
  const weekEnd = addDays(today, 6);
  const tasks = garden
    .flatMap((item) => [pickTask(item, today), feedTask(item, today)])
    .filter((task) => task !== undefined)
    .map((task) => ({
      ...task,
      isDone: task.planting[task.kind]?.includes(toDay(today)) ?? false,
    }))
    // Picking is asked once, feeding comes back.
    .filter(
      ({ kind, planting, isDone }) =>
        kind === "fed" || isDone || !planting.picked?.length,
    )
    .sort((a, b) => a.due.getTime() - b.due.getTime());

  return {
    thisWeek: tasks.filter(({ start }) => start <= weekEnd),
    later: tasks.filter(({ start }) => start > weekEnd),
  };
}

/** "Next: pick the radish from 3 January." */
export const describeNext = ({ title, start }: Task, today: Date) =>
  `Next: ${title.charAt(0).toLowerCase()}${title.slice(1)} from ${longDate(start, today)}.`;

export interface Suggestion {
  crop: Crop;
  /** The names of the crops in the garden that it grows well with. */
  goesWith: string[];
}

/** Crops to sow now that grow well with the garden, quickest harvest first. */
export function suggestCrops(
  garden: GardenCrop[],
  crops: Crop[],
  today: Date,
): Suggestion[] {
  const growing = new Set(garden.map(({ crop }) => crop));
  const found = new Map<Crop, string[]>();
  for (const { name, companionPlants } of growing) {
    const companions = new Set(
      companionPlants.split(",").flatMap((label) => findCompanions(crops, label)),
    );
    for (const companion of companions) {
      if (growing.has(companion)) continue;
      if (!companion.openMonths[today.getMonth()]) continue;
      found.set(companion, [...(found.get(companion) ?? []), name.toLowerCase()]);
    }
  }
  const byHarvest = (a: Suggestion, b: Suggestion) =>
    a.crop.days[0] - b.crop.days[0];
  return [...found]
    .map(([crop, goesWith]) => ({ crop, goesWith }))
    .sort((a, b) => b.goesWith.length - a.goesWith.length || byHarvest(a, b))
    .slice(0, 3)
    .sort(byHarvest);
}

const DAY = 24 * 60 * 60 * 1000;

/** A row of months from the previous one, to draw the garden on. */
export function makeTimeline(today: Date, months: number) {
  const starts = Array.from(
    { length: months + 1 },
    (_, i) => new Date(today.getFullYear(), today.getMonth() - 1 + i, 1),
  );
  const daysTo = (date: Date) =>
    Math.round((date.getTime() - starts[0].getTime()) / DAY);
  const length = daysTo(starts[months]);
  return {
    months: starts.slice(0, months),
    /** Where a day is, from 0 to 100. Days outside are put on the edge. */
    at: (date: Date) =>
      Math.min(Math.max((daysTo(date) / length) * 100, 0), 100),
  };
}
