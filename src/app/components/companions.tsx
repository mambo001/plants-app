import { Box, Typography, styled } from "@mui/material";
import { Link } from "react-router";

import { useCrops } from "../context";
import { plantPath, type Crop } from "../crops";
import { findCompanions } from "../search";
import { colors } from "../theme";

const Chip = styled(Link)({
  display: "flex",
  alignItems: "center",
  minHeight: 46,
  padding: "0 16px",
  borderRadius: 12,
  border: `1px solid ${colors.border}`,
  backgroundColor: colors.paper,
  fontWeight: 600,
  textDecoration: "none",
  "&, &:hover": { color: colors.ink },
});

/** The list of all matches for a name, in the month that is picked. */
function searchPath(label: string, search: string): string {
  const params = new URLSearchParams(search);
  params.set("search", label);
  // These could hide the companions.
  params.delete("filter");
  params.delete("until");
  return `/plants?${params}`;
}

interface CompanionsProps {
  crop: Crop;
  /** The search part of the address, to keep the list beside it as it is. */
  search?: string;
  state?: unknown;
  preventScrollReset?: boolean;
}

/** Links to the plants a crop grows well with. */
export function Companions({ crop, search = "", ...link }: CompanionsProps) {
  const crops = useCrops();
  const companions = crop.companionPlants.split(",").map((text) => {
    const label = text.trim();
    return { label, found: findCompanions(crops, label) };
  });
  const linked = companions.filter(({ found }) => found.length > 0);
  const others = companions.filter(({ found }) => found.length === 0);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      {linked.length > 0 && (
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
          {linked.map(({ label, found }) => (
            <Chip
              key={label}
              to={
                found.length === 1
                  ? plantPath(found[0]) + search
                  : searchPath(label, search)
              }
              {...link}
            >
              {label}
            </Chip>
          ))}
        </Box>
      )}
      {others.length > 0 && (
        <Typography>
          {linked.length > 0 && "Also: "}
          {others.map(({ label }) => label).join(", ")}
        </Typography>
      )}
    </Box>
  );
}
