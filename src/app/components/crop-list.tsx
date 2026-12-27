import { memo } from "react";
import { Box, styled } from "@mui/material";
import { Link } from "react-router";

import { planCrop } from "../calendar";
import { plantPath, sentenceCase, type Crop } from "../crops";
import { colors } from "../theme";
import { MonthLetters, MonthStrip } from "./month-strip";

const Row = styled(Link)(({ theme }) => ({
  display: "flex",
  flexDirection: "column",
  gap: 9,
  // Wider than its text, so that a picked row gets a margin around it.
  margin: "0 -12px",
  padding: "12px 12px 14px",
  borderRadius: 12,
  color: colors.ink,
  textDecoration: "none",
  "&:hover": { color: colors.ink, ".name": { textDecoration: "underline" } },
  "&:focus-visible": { outlineOffset: -3 },
  ".top": { display: "flex", justifyContent: "space-between", gap: 14 },
  ".name": theme.typography.subtitle1,
  ".alias": { fontSize: "0.9375rem", color: colors.soft },
  ".meta": {
    ...theme.typography.body2,
    display: "block",
    marginTop: 2,
    color: colors.soft,
  },
  ".start": { flex: "none", fontSize: "1.0625rem", fontWeight: 650 },
  "&[aria-current]": {
    backgroundColor: colors.green,
    "--focus": colors.paper,
    "&, &:hover": { color: colors.paper },
    ".alias, .meta": { color: colors.cream },
  },
}));

/** "Easy, full sun, 30 cm pot" */
const summary = (crop: Crop) =>
  sentenceCase([crop.difficulty, crop.sun, crop.potSize].join(", "));

interface CropRowProps {
  crop: Crop;
  month: number;
  today: Date;
  to: string;
  isSelected: boolean;
  state?: unknown;
  preventScrollReset?: boolean;
}

const CropRow = memo(function CropRow(props: CropRowProps) {
  const { crop, month, today, to, isSelected, state } = props;
  return (
    <Row
      to={to}
      state={state}
      preventScrollReset={props.preventScrollReset}
      aria-current={isSelected ? "true" : undefined}
    >
      <span className="top">
        <span>
          <strong className="name">{crop.name}</strong>{" "}
          <span className="alias">{crop.alias}</span>
          <span className="meta">{summary(crop)}</span>
        </span>
        <span className="start">{planCrop(crop, month, today).start}</span>
      </span>
      <MonthStrip
        crop={crop}
        currentMonth={today.getMonth()}
        surface={isSelected ? "green" : "ground"}
        height={8}
      />
    </Row>
  );
});

interface CropListProps {
  crops: Crop[];
  /** The month the dates are for. */
  month: number;
  today: Date;
  selected?: Crop;
  /** Added to every link, to keep the list as it is. */
  search?: string;
  state?: unknown;
  preventScrollReset?: boolean;
}

export function CropList(props: CropListProps) {
  const { crops, month, today, selected, search = "", ...link } = props;
  return (
    <>
      <Box
        sx={{
          position: "sticky",
          top: 0,
          zIndex: 1,
          p: "10px 0 6px",
          display: "flex",
          flexDirection: "column",
          gap: "4px",
          bgcolor: "background.default",
          typography: "caption",
          color: "text.secondary",
        }}
      >
        <Box sx={{ display: "flex", justifyContent: "space-between" }}>
          <span>Green months are open for sowing</span>
          <span>Harvest from</span>
        </Box>
        <MonthLetters currentMonth={today.getMonth()} />
      </Box>
      <Box
        component="ul"
        sx={{
          m: 0,
          p: 0,
          listStyle: "none",
          "& > li": { borderTop: `1px solid ${colors.line}` },
        }}
      >
        {crops.map((crop) => (
          <li key={crop.title}>
            <CropRow
              crop={crop}
              month={month}
              today={today}
              to={plantPath(crop) + search}
              isSelected={crop === selected}
              {...link}
            />
          </li>
        ))}
      </Box>
    </>
  );
}
