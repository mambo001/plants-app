import type { Plant } from "../src/app/types.ts";

const MONTH = "(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)";
const MONTHS = `${MONTH}(–${MONTH})?`;

/** Says what is wrong with a cell, or nothing when it is fine. */
type Rule = (value: string) => string | undefined;

const anyText: Rule = () => undefined;

const oneOf =
  (...allowed: string[]): Rule =>
  (value) =>
    allowed.includes(value) ? undefined : `use ${allowed.join(" / ")}`;

const matches =
  (pattern: string, example: string): Rule =>
  (value) =>
    new RegExp(`^(${pattern})$`).test(value) ? undefined : `use ${example}`;

const RULES: Record<keyof Plant, Rule> = {
  title: anyText,
  season: anyText,
  lifecycle: anyText,
  sun: oneOf(
    "Full Sun",
    "Partial Shade",
    "Full Sun to Partial Shade",
    "Partial Shade to Full Sun",
  ),
  water: oneOf("Low", "Low to Moderate", "Moderate", "High"),
  soil: anyText,
  spacing: anyText,
  planting: matches(
    `Any month|${MONTHS}(, ${MONTHS})*`,
    '"Any month", "Nov–Feb" or "Oct–Feb, May–Sep"',
  ),
  edibleParts: anyText,
  notes: anyText,
  fertilizerNeeds: anyText,
  companionPlants: anyText,
  potSize: anyText,
  difficulty: oneOf("Easy", "Moderate", "Hard"),
  daysToHarvest: matches(
    "\\d+(–\\d+)?\\+?( \\(.+\\))?",
    '"60", "55–65" or "120–180+"',
  ),
};

const COLUMNS = Object.keys(RULES) as (keyof Plant)[];

/** Every cell as tidy text. Ranges typed with a hyphen get the usual dash. */
function readRow(row: Record<string, unknown>): Plant {
  const cells = COLUMNS.map((column) => {
    const text = String(row[column] ?? "")
      .replace(/\s+/g, " ")
      .trim();
    const isRange = column === "planting" || column === "daysToHarvest";
    return [column, isRange ? text.replace(/ ?[-–] ?/g, "–") : text];
  });
  return Object.fromEntries(cells);
}

function findProblems(plant: Plant): string[] {
  return COLUMNS.flatMap((column) => {
    const value = plant[column];
    if (value === "") return `${column} is empty`;
    const fix = RULES[column](value);
    return fix ? `${column} is "${value}", ${fix}` : [];
  });
}

/**
 * Turns the rows of the sheet into the list the app ships with.
 *
 * A row with a problem keeps its last good version, or stays out if it is new,
 * so one unfinished row does not hold up the others. Throws when the sheet as a
 * whole looks wrong.
 */
export function checkPlants(rows: unknown, lastGood: Plant[]) {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error("The sheet did not return any plants.");
  }
  for (const column of COLUMNS) {
    if (!rows.some((row) => column in row)) {
      throw new Error(
        `The sheet has no "${column}" column. Was its header renamed?`,
      );
    }
  }

  const plants = new Map<string, Plant>();
  const problems: string[] = [];

  rows.forEach((row, index) => {
    const plant = readRow(row);
    if (COLUMNS.every((column) => plant[column] === "")) return;

    const name = plant.title || `Row ${index + 1} of the list`;
    if (plants.has(plant.title)) {
      problems.push(`${name}: is in the sheet twice, used the first one`);
      return;
    }

    const found = findProblems(plant);
    if (found.length === 0) {
      plants.set(plant.title, plant);
      return;
    }
    const previous = lastGood.find(({ title }) => title === plant.title);
    if (previous) plants.set(previous.title, previous);
    problems.push(
      `${name}: ${found.join("; ")} (${previous ? "kept the last good version" : "left out for now"})`,
    );
  });

  if (plants.size < lastGood.length / 2) {
    throw new Error(
      `Only ${plants.size} of ${lastGood.length} plants came through. ${problems[0] ?? ""}`,
    );
  }
  return { plants: [...plants.values()], problems };
}
