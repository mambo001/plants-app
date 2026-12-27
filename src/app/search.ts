import Fuse from "fuse.js";

import { closesSoon, monthsLeft } from "./calendar.ts";
import { shortMonth, type Crop } from "./crops.ts";

/** The words of a name without accents, capitals and the "s" of a plural. */
const words = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map((word) => (word.length > 3 ? word.replace(/s$/, "") : word));

const isSame = (a: string, b: string) => words(a).join() === words(b).join();

/** Every separate name of a crop: "Bitter Gourd", "Ampalaya", "Balsam Pear". */
const namesOf = (crop: Crop) =>
  [crop.title, ...(crop.otherNames ?? [])]
    .flatMap((title) => title.split(/ \/ | \(|\)/))
    .filter(Boolean);

/**
 * How well a crop fits a search, lowest is best. The whole name comes first,
 * then a word of the name, of the rest of the title, of its other names, and
 * last the start of a longer word. Undefined when a word is nowhere.
 */
function scoreCrop(crop: Crop, text: string): number | undefined {
  if (isSame(crop.name, text) || isSame(crop.alias, text)) return -1;

  const names = [[crop.name], [crop.alias], crop.otherNames ?? []].map(
    (group) => group.flatMap(words),
  );
  let score = 0;
  for (const word of words(text)) {
    const place = names.findIndex((group) => group.includes(word));
    if (place >= 0) score += place;
    else if (names.flat().some((name) => name.startsWith(word)))
      score += names.length;
    else return undefined;
  }
  return score;
}

/** Crops with all the words in their names, best match first. */
function findByWords(crops: Crop[], text: string): Crop[] {
  if (words(text).length === 0) return crops;
  return crops
    .map((crop) => ({ crop, score: scoreCrop(crop, text) }))
    .filter((match) => match.score !== undefined)
    .sort((a, b) => a.score! - b.score!)
    .map(({ crop }) => crop);
}

/** Crops with a similar name, for typos. */
function findSimilar(crops: Crop[], text: string): Crop[] {
  const names = crops.flatMap((crop) =>
    namesOf(crop).map((name) => ({ name, crop })),
  );
  const fuse = new Fuse(names, { keys: ["name"], threshold: 0.35 });
  return [...new Set(fuse.search(text).map(({ item }) => item.crop))];
}

/** The smallest pot it grows in, in centimeters. */
const potSize = (crop: Crop) =>
  Number(/(\d+)(?:–\d+)?\+? cm/.exec(crop.potSize)?.[1] ?? Infinity);

export const FILTERS: {
  id: string;
  label: string;
  test: (crop: Crop, month: number) => boolean;
}[] = [
  { id: "soon", label: "Closes soon", test: closesSoon },
  { id: "easy", label: "Easy", test: (crop) => crop.difficulty === "Easy" },
  {
    id: "shade",
    label: "Shade OK",
    test: (crop) => crop.sun.includes("Partial Shade"),
  },
  { id: "pot", label: "Small pot", test: (crop) => potSize(crop) <= 30 },
  { id: "fast", label: "Under 60 days", test: (crop) => crop.days[0] < 60 },
];

export const SORTS = [
  { id: "fast", label: "Fastest harvest" },
  { id: "closing", label: "Closing first" },
  { id: "az", label: "A to Z" },
];

function compare(sort: string, month: number) {
  const byName = (a: Crop, b: Crop) => a.title.localeCompare(b.title);
  if (sort === "az") return byName;

  // Crops that cannot be sown yet go last.
  const wait = (crop: Crop) => (crop.openMonths[month] ? 0 : 1);
  const byHarvest = (a: Crop, b: Crop) =>
    wait(a) - wait(b) ||
    a.days[0] - b.days[0] ||
    a.days[1] - b.days[1] ||
    byName(a, b);
  if (sort !== "closing") return byHarvest;

  return (a: Crop, b: Crop) =>
    wait(a) - wait(b) ||
    monthsLeft(a, month) - monthsLeft(b, month) ||
    byHarvest(a, b);
}

/** The month a crop closes in, as used in links: "feb", or "any". */
export function closingId(crop: Crop, month: number): string | undefined {
  const left = monthsLeft(crop, month);
  if (left === 0) return undefined;
  return left === 12 ? "any" : shortMonth(month + left - 1).toLowerCase();
}

export interface ListQuery {
  text: string;
  filters: string[];
  /** Only crops that close in this month, see `closingId`. */
  until?: string;
  sort: string;
}

/** The crops to list for a search, and whether they really have those words. */
export function listCrops(crops: Crop[], query: ListQuery, month: number) {
  const sorted = [...crops].sort(compare(query.sort, month));
  const exact = findByWords(sorted, query.text);
  const isExact = exact.length > 0;
  const filters = FILTERS.filter(({ id }) => query.filters.includes(id));

  return {
    isExact,
    crops: (isExact ? exact : findSimilar(sorted, query.text)).filter(
      (crop) =>
        filters.every(({ test }) => test(crop, month)) &&
        (!query.until || closingId(crop, month) === query.until),
    ),
  };
}

/** The crops meant by a name in the companions column, such as "Beans". */
export function findCompanions(crops: Crop[], label: string): Crop[] {
  const named =
    crops.find((crop) => isSame(crop.name, label)) ??
    crops.find((crop) => namesOf(crop).some((name) => isSame(name, label)));
  if (named) return [named];

  return crops.filter((crop) => {
    const all = namesOf(crop).flatMap(words);
    return words(label).every((word) => all.includes(word));
  });
}
