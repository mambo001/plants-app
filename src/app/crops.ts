import type { Plant } from "./types";

/** A plant of the guide, with its cells read into values the screens use. */
export interface Crop extends Plant {
  /** The first part of the title, such as "Bitter Gourd". */
  name: string;
  /** The rest of the title, such as "Ampalaya". */
  alias: string;
  /** Whether it can be sown in each month, January first. */
  openMonths: boolean[];
  /** Days from sowing to harvest, quickest and slowest. */
  days: [number, number];
}

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const shortMonth = (month: number) => MONTHS[month % 12].slice(0, 3);

/** Reads "Any month", "Nov–Feb" or "Oct–Feb, May–Sep". */
function readMonths(planting: string): boolean[] {
  if (planting === "Any month") return MONTHS.map(() => true);

  const isOpen = MONTHS.map(() => false);
  for (const range of planting.split(", ")) {
    const [first, last = first] = range
      .split("–")
      .map((name) => MONTHS.findIndex((month) => month.startsWith(name)));
    const length = ((last - first + 12) % 12) + 1;
    for (let i = 0; i < length; i++) isOpen[(first + i) % 12] = true;
  }
  return isOpen;
}

/** Reads "60", "55–65" or "120–180+". */
function readDays(daysToHarvest: string): [number, number] {
  const [, min, max = min] = /^(\d+)(?:–(\d+))?/.exec(daysToHarvest) ?? [];
  return [Number(min), Number(max)];
}

export function toCrop(plant: Plant): Crop {
  // "Bitter Gourd / Ampalaya" or "Arugula (Rocket)"
  const parts = /^(.+?)(?: \/ | \()(.+?)\)?$/.exec(plant.title);
  return {
    ...plant,
    name: parts?.[1] ?? plant.title,
    alias: parts?.[2] ?? "",
    openMonths: readMonths(plant.planting),
    days: readDays(plant.daysToHarvest),
  };
}

/** Finds a plant by its title, or by a title it had before. */
export function findCrop(crops: Crop[], title: string): Crop | undefined {
  return (
    crops.find((crop) => crop.title === title) ??
    crops.find((crop) => crop.otherNames?.includes(title))
  );
}

/** The address of a plant. It has its title, as it always had. */
export const plantPath = (crop: Crop) =>
  `/plant/${encodeURIComponent(crop.title)}`;

/** "Full Sun to Partial Shade" to "Full sun to partial shade". */
export const sentenceCase = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();

/** "leaves, stems and seeds" */
export const joinWords = (words: string[]) =>
  words.length > 1
    ? `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`
    : words.join();
