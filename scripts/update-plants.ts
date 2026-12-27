// Copies the plant list from the Google Sheet into public/plants.json, which
// ships with the app. Run it with: npm run update:plants
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";

import type { Plant } from "../src/app/types.ts";
import { checkPlants } from "./check-plants.ts";

const SHEET_URL =
  "https://script.google.com/macros/s/AKfycbw6C1-xZLrziotpT7o7qIX5lvJUHcuVPC2wuHW7s-uxYLyzJmE7g09QyaTWVP-6VVEc/exec";
const FILE = new URL("../public/plants.json", import.meta.url);

async function readSheet(): Promise<unknown> {
  const response = await fetch(SHEET_URL, {
    signal: AbortSignal.timeout(60_000),
  });
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    // Apps Script answers with a web page when something is wrong.
    throw new Error(
      `The sheet did not return data (status ${response.status}). Open ${SHEET_URL} to see why.`,
    );
  }
}

function describeChanges(before: Plant[], after: Plant[]): string[] {
  const old = new Map(before.map((plant) => [plant.title, plant]));
  const removed = new Set(old.keys());
  const lines = after.flatMap((plant) => {
    const { title, otherNames = [] } = plant;
    const merged = otherNames.filter((name) => removed.delete(name));
    const names = merged.length > 0 ? ` (was ${merged.join(", ")})` : "";

    const was = old.get(title);
    if (!was) return `added ${title}${names}`;
    removed.delete(title);
    const cells = (Object.keys({ ...was, ...plant }) as (keyof Plant)[])
      .filter((column) => String(plant[column]) !== String(was[column]))
      .map((column) => `${column} "${was[column] ?? ""}" to "${plant[column] ?? ""}"`);
    return cells.length > 0 ? `changed ${title}: ${cells.join("; ")}` : [];
  });
  return [...lines, ...[...removed].map((title) => `removed ${title}`)];
}

const before: Plant[] = JSON.parse(readFileSync(FILE, "utf8"));
const { plants, problems } = checkPlants(
  await readSheet(),
  before,
  process.argv.includes("--allow-removals") ? Infinity : undefined,
);
writeFileSync(FILE, `${JSON.stringify(plants, null, 2)}\n`);

const changes = describeChanges(before, plants);
const report = [
  `${plants.length} plants, ${changes.length} changed since the last update.`,
  ...changes.map((line) => `- ${line}`),
  ...(problems.length > 0 ? ["", "Rows to fix in the sheet:"] : []),
  ...problems.map((line) => `- ${line}`),
].join("\n");
console.log(report);
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${report}\n`);
}
