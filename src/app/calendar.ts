import { MONTHS, shortMonth, type Crop } from "./crops.ts";

export const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

/** From this many days on, a date needs its year. */
const ALMOST_A_YEAR = 330;

/** " 2027" when a day is about a year or more away from today, or nothing. */
export function yearIfFar(date: Date, today: Date): string {
  const isFar =
    date > addDays(today, ALMOST_A_YEAR) || date < addDays(today, -ALMOST_A_YEAR);
  return isFar ? `\u00a0${date.getFullYear()}` : "";
}

/**
 * "15 February", with a space that keeps it on one line. Given today, it has
 * the year when that is needed.
 */
export const longDate = (date: Date, today = date) =>
  `${date.getDate()}\u00a0${MONTHS[date.getMonth()]}${yearIfFar(date, today)}`;

/** "15 Feb", as `longDate`. */
export const shortDate = (date: Date, today = date) =>
  `${date.getDate()}\u00a0${shortMonth(date.getMonth())}${yearIfFar(date, today)}`;

/** Months the crop can still be sown, this one included: 0 to 12. */
export function monthsLeft(crop: Crop, month: number): number {
  const closed = MONTHS.findIndex((_, i) => !crop.openMonths[(month + i) % 12]);
  return closed === -1 ? 12 : closed;
}

/** Months until the crop can be sown, 0 when it can be sown now. */
function monthsToWait(crop: Crop, month: number): number {
  return Math.max(
    0,
    MONTHS.findIndex((_, i) => crop.openMonths[(month + i) % 12]),
  );
}

/** How many crops can be sown in each month, January first. */
export const countByMonth = (crops: Crop[]) =>
  MONTHS.map((_, month) => crops.filter((c) => c.openMonths[month]).length);

/** The crops that can be sown in a month, the ones that close first on top. */
export function groupByClosing(crops: Crop[], month: number) {
  const groups = new Map<number, Crop[]>();
  for (const crop of crops) {
    const left = monthsLeft(crop, month);
    if (left > 0) groups.set(left, [...(groups.get(left) ?? []), crop]);
  }
  return [...groups]
    .sort(([a], [b]) => a - b)
    .map(([left, group]) => ({ left, crops: group }));
}

/** Closes within three months: this one and the next two. */
export function closesSoon(crop: Crop, month: number): boolean {
  const left = monthsLeft(crop, month);
  return left > 0 && left <= 3;
}

/** "79 of 80 plants can be sown now. 29 of them close before March." */
export function describeMonth(crops: Crop[], month: number, today: Date) {
  const isNow = month === today.getMonth();
  const open = crops.filter((crop) => crop.openMonths[month]);
  const text = `${open.length} of ${crops.length} plants can be sown ${isNow ? "now" : `in ${MONTHS[month]}`}.`;

  if (isNow) {
    const soon = open.filter((crop) => closesSoon(crop, month)).length;
    if (soon === 0) return text;
    return `${text} ${soon} of them ${soon === 1 ? "closes" : "close"} before ${MONTHS[(month + 3) % 12]}.`;
  }
  const last = open.filter((crop) => monthsLeft(crop, month) === 1).length;
  return last > 0 ? `${text} For ${last} of them it is the last month.` : text;
}

/** Slow crops are given in years, a date would look too exact. */
const isSlow = (crop: Crop) => crop.days[0] >= ALMOST_A_YEAR;

function yearsText(crop: Crop): string {
  const [min, max] = crop.days.map((days) => Math.round(days / 365));
  if (min !== max) return `${min} to ${max} years`;
  return min === 1 ? "1 year" : `${min} years`;
}

/** What to do with a crop in a month: when to sow it and when to pick it. */
export interface Plan {
  /** Can be sown in that month. */
  isOpen: boolean;
  /** Today, the first of that month, or the first of the next open month. */
  sow: Date;
  from: Date;
  to: Date;
  /** "Sow today, harvest from 15 February to 22 March" */
  text: string;
  /** "15 Feb", for lists. */
  start: string;
  /** "15 Feb to 22 Mar", for tables. */
  range: string;
}

export function planCrop(crop: Crop, month: number, today: Date): Plan {
  const wait = monthsToWait(crop, month);
  const isOpen = wait === 0;
  const isNow = isOpen && month === today.getMonth();
  const monthsAhead = ((month - today.getMonth() + 12) % 12) + wait;
  const sow = isNow
    ? today
    : new Date(today.getFullYear(), today.getMonth() + monthsAhead, 1);
  const from = addDays(sow, crop.days[0]);
  const to = addDays(sow, crop.days[1]);

  const slow = isSlow(crop);
  const years = yearsText(crop);
  const sowText = isNow
    ? "Sow today"
    : `Sow ${isOpen ? "" : "from "}${longDate(sow)}`;
  const end = crop.days[1] > crop.days[0];
  const harvestText = slow
    ? `after ${years}`
    : `from ${longDate(from)}${end ? ` to ${longDate(to)}` : ""}`;

  return {
    isOpen,
    sow,
    from,
    to,
    text: `${sowText}, harvest ${harvestText}`,
    start: !isOpen
      ? `Sow in ${shortMonth(sow.getMonth())}`
      : slow
        ? years
        : shortDate(from),
    range: !isOpen
      ? `Sow in ${MONTHS[sow.getMonth()]}`
      : slow
        ? `After ${years}`
        : `${shortDate(from)}${end ? ` to ${shortDate(to)}` : ""}`,
  };
}

/** Months since the start of the current month, 1.5 is the middle of the next. */
function monthPosition(date: Date, today: Date): number {
  const months =
    (date.getFullYear() - today.getFullYear()) * 12 +
    date.getMonth() -
    today.getMonth();
  const length = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  return months + (date.getDate() - 1) / length;
}

/**
 * Where the harvest falls on a calendar of twelve months that starts with the
 * current one. A harvest that runs past its end continues at the beginning.
 */
export function harvestBars(crop: Crop, plan: Plan, today: Date) {
  if (isSlow(crop)) return [];
  const from = monthPosition(plan.from, today);
  const length = Math.max(monthPosition(plan.to, today) - from, 0.15);
  const start = from % 12;
  const bars = [{ start, end: Math.min(start + length, 12) }];
  if (start + length > 12) bars.push({ start: 0, end: start + length - 12 });
  return bars;
}
