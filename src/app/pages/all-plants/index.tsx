import { Box, Typography } from "@mui/material";
import { useLocation, useNavigationType } from "react-router";

import { CropList } from "../../components/crop-list";
import { EmptyList } from "../../components/empty-list";
import {
  CountAndSort,
  FilterChips,
  SearchField,
} from "../../components/list-controls";
import { useCrops } from "../../context";
import { useListQuery, useToday } from "../../hooks";
import { listCrops } from "../../search";
import { colors } from "../../theme";

const FROM_HERE = { back: "All plants" };

/** The list of all plants on a phone. */
export function AllPlants() {
  const allCrops = useCrops();
  const today = useToday();
  const list = useListQuery();
  const { crops, isExact } = listCrops(allCrops, list.query, today.getMonth());

  // Opened by tapping the search field of the first screen, not by going back.
  const { state } = useLocation();
  const isNew = useNavigationType() === "PUSH";

  return (
    <Box component="main" sx={{ p: "22px 20px 16px" }}>
      <title>All plants | Plants</title>
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          borderBottom: `1px solid ${colors.lineStrong}`,
          mx: "-20px",
          px: "20px",
        }}
      >
        <Typography
          variant="h1"
          sx={{
            fontSize: "2.125rem",
            lineHeight: "2.375rem",
            fontStretch: "86%",
          }}
        >
          All plants
        </Typography>
        <SearchField list={list} autoFocus={isNew && state?.search} />
        <FilterChips list={list} />
        <CountAndSort list={list} count={crops.length} isExact={isExact} />
      </Box>
      {crops.length > 0 ? (
        <CropList
          crops={crops}
          month={today.getMonth()}
          today={today}
          state={FROM_HERE}
        />
      ) : (
        <EmptyList
          text={list.query.text}
          title="Nothing fits all of those"
          help="Remove a filter to see more plants."
          resetLabel={`Show all ${allCrops.length} plants`}
          onReset={() => list.update({ search: "", filter: "", until: "" })}
        />
      )}
    </Box>
  );
}
