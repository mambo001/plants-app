import { useQuery } from "@tanstack/react-query";

import type { Plant } from "./types";
import { API_URL } from "../environment";

// Raise the version when the Plant type changes, so old copies are not read.
const SAVED_PLANTS_KEY = "plants-app.plants.v1";

/** The last list this device loaded, so the app opens at once and works offline. */
function readSavedPlants(): Plant[] | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVED_PLANTS_KEY) ?? "null");
    return Array.isArray(saved) ? saved : undefined;
  } catch {
    return undefined;
  }
}

function savePlants(plants: Plant[]) {
  try {
    localStorage.setItem(SAVED_PLANTS_KEY, JSON.stringify(plants));
  } catch {
    // Storage is full or blocked. The app still works while online.
  }
}

export function usePlants() {
  return useQuery<Plant[]>({
    queryKey: ["plants"],
    queryFn: async () => {
      const response = await fetch(API_URL);
      if (!response.ok) {
        throw new Error("Failed to fetch plants data");
      }
      const plants = await response.json();
      if (!Array.isArray(plants)) {
        throw new Error("Unexpected plants data");
      }
      savePlants(plants);
      return plants;
    },
    initialData: readSavedPlants,
    initialDataUpdatedAt: 0, // refresh the saved list every time the app opens
    staleTime: 1000 * 60 * 60, // 1 hour
  });
}

export function usePlant(plantId: string) {
  const { data: plants } = usePlants();
  return plants?.find((plant) => plant.title === plantId);
}
