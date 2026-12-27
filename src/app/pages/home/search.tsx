import { useState, type SyntheticEvent } from "react";
import {
  TextField,
  Autocomplete,
  Card,
  Typography,
  Stack,
  Skeleton,
  Box,
} from "@mui/material";
import Fuse from "fuse.js";

import type { Plant } from "../../types";
import { PlantCard } from "./plant-card";
import { useSearchParams } from "react-router";

export function HomeSearch(props: { options: Plant[] }) {
  const autocompleteOptions = props.options.map((option) => option.title);
  // Every name is searched on its own, so a plant ranks by its best match.
  const names = props.options.flatMap((plant) =>
    [plant.title, ...(plant.otherNames ?? [])].map((name) => ({ name, plant }))
  );
  const fuse = new Fuse(names, {
    keys: ["name"],
    includeScore: true,
    shouldSort: true,
    threshold: 0.4,
  });
  const search = (text: string) => [
    ...new Set(fuse.search(text).map(({ item }) => item.plant)),
  ];
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("search");

  const [result, setResult] = useState<Plant[]>(() => {
    if (query) {
      return search(query);
    }
    return [];
  });
  const [searchValue, setSearchValue] = useState<string | null>(query || null);
  const [searchInputValue, setSearchInputValue] = useState<string | null>(
    query || ""
  );

  const handleInputChange = (
    _: SyntheticEvent<Element, Event>,
    value: string
  ) => {
    if (value === "") {
      setResult([]);
    }
    setSearchInputValue(value);
    setSearchParams({ search: value });
    setResult(search(value || ""));
  };

  const handleOnChange = (
    _: SyntheticEvent<Element, Event>,
    value: string | null
  ) => {
    setSearchValue(value);
    setResult(search(value || ""));
  };

  const renderResults = () => {
    if (searchInputValue === null || searchInputValue === "") {
      return (
        <Typography variant="body2">
          Start typing to search for plants
        </Typography>
      );
    }
    if (result.length === 0) {
      return <Typography>No results found</Typography>;
    }
    return result.map((plant) => (
      <PlantCard
        key={plant.title}
        title={plant.title}
        lifecycle={plant.lifecycle}
        sun={plant.sun}
        water={plant.water}
        season={plant.season}
        planting={plant.planting}
        soil={plant.soil}
      />
    ));
  };

  const renderAutocomplete = () =>
    props.options.length > 0 ? (
      <Autocomplete
        freeSolo
        options={autocompleteOptions}
        onInputChange={handleInputChange}
        value={searchValue}
        onChange={handleOnChange}
        renderInput={(params) => (
          <TextField {...params} label="example: Cilantro" />
        )}
      />
    ) : (
      <Skeleton variant="rectangular" height={56} />
    );

  return (
    <Card
      variant="outlined"
      sx={{
        padding: 2,
      }}
    >
      <Stack gap={2}>
        <Typography variant="h4" gutterBottom>
          Search plants
        </Typography>
        {renderAutocomplete()}
        <Box>
          <Typography variant="h6" color="textSecondary" gutterBottom>
            Results
          </Typography>
          <Stack
            gap={2}
            direction={"row"}
            sx={{
              flexWrap: "wrap",
            }}
          >
            {renderResults()}
          </Stack>
        </Box>
      </Stack>
    </Card>
  );
}
