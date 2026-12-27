export interface Plant {
  title: string;
  /** Names people may search for, and titles this plant had before. */
  otherNames?: string[];
  season: string;
  lifecycle: string;
  sun: string;
  water: string;
  soil: string;
  spacing: string;
  planting: string;
  edibleParts: string;
  notes: string;
  fertilizerNeeds: string;
  companionPlants: string;
  potSize: string;
  difficulty: string;
  daysToHarvest: string;
}
