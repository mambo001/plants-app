import { Box, Button, Typography } from "@mui/material";
import { Link } from "react-router";

import { longDate } from "../calendar";
import type { Crop } from "../crops";
import { fromDay, toDay } from "../garden/plan";
import { removePlanting, sowToday, useGarden } from "../garden/store";
import { useToday } from "../hooks";
import { colors } from "../theme";

/** Adds the plant to My garden. */
export function PlantedButton(props: { crop: Crop; isOnGreen?: boolean }) {
  const { crop, isOnGreen } = props;
  const today = useToday();
  const day = toDay(today);
  const mine = useGarden().filter(
    ({ plant }) => plant === crop.title || crop.otherNames?.includes(plant),
  );
  const added = mine.find(({ sown }) => sown === day);
  const earlier = mine.filter(({ sown }) => sown < day);
  const last = earlier[earlier.length - 1];

  return (
    <Box role="status" sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      {added ? (
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            minHeight: isOnGreen ? 52 : 48,
            p: "0 8px 0 16px",
            borderRadius: 1,
            bgcolor: isOnGreen ? colors.greenDark : colors.tint,
            a: { fontWeight: 650, color: isOnGreen ? "inherit" : undefined },
          }}
        >
          <Link to="/garden">Added to My garden</Link>
          <Button
            onClick={() => removePlanting(added.id)}
            sx={{
              minHeight: 44,
              px: 1.5,
              fontWeight: 600,
              color: isOnGreen ? colors.cream : colors.greenDark,
            }}
          >
            Undo
          </Button>
        </Box>
      ) : (
        <Button
          variant="contained"
          onClick={() => sowToday(crop.title)}
          sx={
            isOnGreen
              ? {
                  minHeight: 52,
                  bgcolor: colors.paper,
                  color: colors.greenDark,
                  "&:hover": { bgcolor: colors.cream },
                }
              : undefined
          }
        >
          I planted this today
        </Button>
      )}
      {last && (
        <Typography
          variant="body2"
          sx={{ a: { color: isOnGreen ? "inherit" : undefined } }}
        >
          In <Link to="/garden">My garden</Link>, sown{" "}
          {longDate(fromDay(last.sown), today)}
        </Typography>
      )}
    </Box>
  );
}
