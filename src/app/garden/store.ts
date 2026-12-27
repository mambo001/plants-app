import { useSyncExternalStore } from "react";

import { toDay, type Planting, type Task } from "./plan";

const KEY = "plants-app.garden";

/** False when the browser blocks storage: the garden then ends with the page. */
export let canSave = true;

/**
 * Safari, and every other browser on an iPhone or iPad, deletes what a page
 * saved after seven days without a visit. An installed app keeps it, but starts
 * with a garden of its own.
 */
export const mayForget =
  navigator.vendor.startsWith("Apple") &&
  !window.matchMedia("(display-mode: standalone)").matches;

function load(): Planting[] {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    canSave = error instanceof SyntaxError; // broken text can be replaced
    return [];
  }
}

let plantings = load();
const listeners = new Set<() => void>();

function show(next: Planting[]) {
  plantings = next;
  listeners.forEach((listener) => listener());
}

function save(next: Planting[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
    canSave = true;
  } catch {
    canSave = false;
  }
  show(next);
}

// The garden was changed in another tab.
window.addEventListener("storage", ({ key }) => {
  if (key === KEY || key === null) show(load());
});

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** What the person planted. It is kept on this device only. */
export const useGarden = () =>
  useSyncExternalStore(subscribe, () => plantings);

export function sowToday(plant: string): Planting {
  const planting = {
    id: Date.now().toString(36),
    plant,
    sown: toDay(new Date()),
  };
  save([...plantings, planting]);
  return planting;
}

export const changePlanting = (id: string, changes: Partial<Planting>) =>
  save(plantings.map((p) => (p.id === id ? { ...p, ...changes } : p)));

export const removePlanting = (id: string) =>
  save(plantings.filter((p) => p.id !== id));

export const restorePlanting = (planting: Planting) =>
  save([...plantings, planting]);

/** Ticks a task for today, or takes the tick back. */
export function toggleTask({ planting, kind, isDone }: Task) {
  const days = planting[kind] ?? [];
  changePlanting(planting.id, {
    [kind]: isDone ? days.slice(0, -1) : [...days, toDay(new Date())],
  });
}
