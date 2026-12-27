import { useQuery } from "@tanstack/react-query";

import type { Plant } from "./types";

export function usePlants() {
  return useQuery<Plant[]>({
    queryKey: ["plants"],
    queryFn: async () => {
      // Copied from the sheet by scripts/update-plants.ts, shipped with the app.
      const response = await fetch(`${import.meta.env.BASE_URL}plants.json`);
      if (!response.ok) {
        throw new Error("Failed to fetch plants data");
      }
      return response.json();
    },
    staleTime: Infinity, // only a new version of the app changes the list
  });
}

export function usePlant(plantId: string) {
  const { data: plants } = usePlants();
  return plants?.find((plant) => plant.title === plantId);
}
