import { useMemo, useSyncExternalStore } from "react";
import { useMediaQuery, type Theme } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router";

import { MONTHS, toCrop, type Crop } from "./crops";
import type { ListQuery } from "./search";
import type { Plant } from "./types";

const toCrops = (plants: Plant[]): Crop[] => plants.map(toCrop);

export function useCropsQuery() {
  return useQuery({
    queryKey: ["plants"],
    queryFn: async (): Promise<Plant[]> => {
      // Copied from the sheet by scripts/update-plants.ts, shipped with the app.
      const response = await fetch(`${import.meta.env.BASE_URL}plants.json`);
      if (!response.ok) {
        throw new Error("Failed to fetch plants data");
      }
      return response.json();
    },
    select: toCrops,
    staleTime: Infinity, // only a new version of the app changes the list
  });
}

const startOfToday = () => new Date().setHours(0, 0, 0, 0);

function onReturn(callback: () => void) {
  document.addEventListener("visibilitychange", callback);
  return () => document.removeEventListener("visibilitychange", callback);
}

/** Today, also when the app was left open and is looked at again days later. */
export function useToday(): Date {
  const time = useSyncExternalStore(onReturn, startOfToday);
  return useMemo(() => new Date(time), [time]);
}

const fromTablet = (theme: Theme) => theme.breakpoints.up("sm");
const fromComputer = (theme: Theme) => theme.breakpoints.up("md");

export function useScreen(): "phone" | "tablet" | "computer" {
  const isWide = useMediaQuery(fromTablet, { noSsr: true });
  const isComputer = useMediaQuery(fromComputer, { noSsr: true });
  return isComputer ? "computer" : isWide ? "tablet" : "phone";
}

export type ListParam =
  | "search"
  | "month"
  | "until"
  | "filter"
  | "sort"
  | "show";

/**
 * What the list shows. It lives in the address, so that going back and sharing
 * a link bring back the same list.
 */
export function useListQuery() {
  const [params, setParams] = useSearchParams();

  const query: ListQuery = {
    text: params.get("search") ?? "",
    filters: params.get("filter")?.split(",") ?? [],
    until: params.get("until") ?? undefined,
    sort: params.get("sort") ?? "fast",
  };
  const picked = params.get("month");
  const month = picked
    ? MONTHS.findIndex((name) => name.toLowerCase().startsWith(picked))
    : -1;

  /** Changes some of the values, an empty one is left out of the address. */
  const update = (changes: Partial<Record<ListParam, string>>) => {
    const next = new URLSearchParams(params);
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    // Synchronous, or the cursor jumps while someone types in the search field.
    setParams(next, { replace: true, preventScrollReset: true, flushSync: true });
  };

  return {
    query,
    month: month === -1 ? undefined : month,
    /** False while only the first rows are shown. */
    showsAll: params.get("show") === "all",
    update,
  };
}
