import { Box } from "@mui/material";

import { MONTHS, type Crop } from "../crops";
import { colors } from "../theme";

/** What the strip lies on: the page, a white card, or a green area. */
export type Surface = "ground" | "paper" | "green";

const GAP = 3;
const CELL = 100 / 12;

/** The twelve cells drawn as one background, a long list has many strips. */
function drawCells(isOpen: boolean[], surface: Surface): string {
  const [open, shut] =
    surface === "green"
      ? [colors.lime, colors.greenShut]
      : [colors.leaf, colors.shut];
  const cells = isOpen.map(
    (value, i) => `${value ? open : shut} ${i * CELL}% ${(i + 1) * CELL}%`,
  );
  const gapStart = `calc(${CELL}% - ${GAP}px)`;
  return [
    `repeating-linear-gradient(90deg, transparent 0 ${gapStart}, ${colors[surface]} ${gapStart} ${CELL}%)`,
    `linear-gradient(90deg, ${cells.join(", ")})`,
  ].join(", ");
}

interface MonthStripProps {
  crop: Crop;
  currentMonth: number;
  surface: Surface;
  height: number;
}

/** Twelve months from the current one, green where the crop can be sown. */
export function MonthStrip(props: MonthStripProps) {
  const { crop, currentMonth, surface, height } = props;
  const isOpen = MONTHS.map((_, i) => crop.openMonths[(currentMonth + i) % 12]);
  return (
    <span
      role="img"
      aria-label={`Sow ${crop.planting === "Any month" ? "any month" : crop.planting.replaceAll("–", " to ")}`}
      style={{
        display: "block",
        height,
        marginRight: -GAP, // the gap after the last cell
        background: drawCells(isOpen, surface),
      }}
    />
  );
}

/** "D J F M", the heads of the strips below it. */
export function MonthLetters(props: { currentMonth: number }) {
  return (
    <Box
      aria-hidden="true"
      sx={{
        display: "grid",
        gridTemplateColumns: "repeat(12, minmax(0, 1fr))",
        textAlign: "center",
        "& :first-of-type": { fontWeight: 700, color: "text.primary" },
      }}
    >
      {MONTHS.map((_, i) => (
        <span key={i}>{MONTHS[(props.currentMonth + i) % 12][0]}</span>
      ))}
    </Box>
  );
}
