import type { PropsWithChildren, ReactNode } from "react";
import { Box, Button, IconButton, Typography, styled } from "@mui/material";
import { Link } from "react-router";

import { addDays, shortDate, yearIfFar } from "../../calendar";
import { EditIcon } from "../../components/icons";
import {
  joinWords,
  MONTHS,
  plantPath,
  shortMonth,
  type Crop,
} from "../../crops";
import {
  harvestStatus,
  type GardenCrop,
  type makeTimeline,
  type Suggestion,
} from "../../garden/plan";
import { colors } from "../../theme";

type Timeline = ReturnType<typeof makeTimeline>;

/*
 * On a phone the months run over the full width, with the name above each bar.
 * On wide screens they lie between the names and the status, whose widths are
 * set by the section around the charts (--name and --status).
 */
const place = (percent: number) =>
  `calc(var(--name) + (100% - var(--name) - var(--status)) * ${percent / 100})`;

const Row = styled("li")(({ theme }) => ({
  position: "relative",
  display: "flex",
  flexWrap: "wrap",
  gap: "8px 12px",
  alignItems: "center",
  padding: "12px 0 14px",
  borderTop: `1px solid ${colors.line}`,
  overflowWrap: "break-word",
  ".bar": { order: 1, position: "relative", width: "100%", height: 14 },
  // Large text: the status goes below the name before a word has to break.
  ".name": { flexGrow: 1, width: "min-content" },
  ".name > *": { width: "fit-content" },
  ".status": { marginLeft: "auto" },
  // Covers the line of today behind it.
  ".name > *, .status": { backgroundColor: colors.ground },
  [theme.breakpoints.up("sm")]: {
    display: "grid",
    gridTemplateColumns: "var(--name) minmax(0, 1fr) var(--status)",
    gap: 0,
    minHeight: 64,
    padding: "8px 0",
    ".bar": { gridColumn: 2, gridRow: 1, height: 16 },
    ".name": { width: "auto", paddingRight: 12 },
    ".status": { gridColumn: 3 },
    ".name > *, .status": { backgroundColor: "transparent" },
  },
}));

interface ChartProps extends PropsWithChildren {
  timeline: Timeline;
  today: Date;
  /** Where the line of today starts. */
  lineTop: number | { xs: string; sm: string };
}

function Chart({ timeline, today, lineTop, children }: ChartProps) {
  return (
    <>
      <Box
        aria-hidden="true"
        sx={{
          position: "absolute",
          top: lineTop,
          bottom: 0,
          width: 2,
          ml: "-1px",
          bgcolor: colors.ink,
        }}
        style={{ left: place(timeline.at(today)) }}
      />
      <Box component="ul" sx={{ m: 0, p: 0, listStyle: "none" }}>
        {children}
      </Box>
    </>
  );
}

function Months({ timeline, today }: { timeline: Timeline; today: Date }) {
  return (
    <Box
      aria-hidden="true"
      sx={{
        position: "relative",
        height: "2.75rem",
        typography: { xs: "caption", sm: "body2" },
        color: "text.secondary",
        "& > *": { position: "absolute" },
      }}
    >
      <Box
        component="strong"
        sx={{ transform: "translateX(-50%)", color: "text.primary" }}
        style={{ left: place(timeline.at(today)) }}
      >
        Today
      </Box>
      {timeline.months.map((month) => (
        <Box
          key={month.getTime()}
          component="span"
          sx={{ top: "1.25rem" }}
          style={{ left: place(timeline.at(month)) }}
        >
          {shortMonth(month.getMonth())}
        </Box>
      ))}
    </Box>
  );
}

interface BarProps {
  timeline: Timeline;
  label: string;
  sown: Date;
  from: Date;
  to: Date;
  /** Drawn as an outline, for a crop that is not sown yet. */
  isIdea?: boolean;
}

/** A thin line while the crop grows, then a thick bar while it can be picked. */
function Bar({ timeline, label, sown, from, to, isIdea }: BarProps) {
  const [start, ready, end] = [sown, from, to].map(timeline.at);
  return (
    <div className="bar" role="img" aria-label={label} title={label}>
      <Box
        sx={{
          position: "absolute",
          top: "50%",
          mt: isIdea ? "-1.5px" : "-2px",
          borderTop: isIdea
            ? `3px dashed ${colors.leaf}`
            : `4px solid ${colors.leaf}`,
        }}
        style={{ left: `${start}%`, width: `${ready - start}%` }}
      />
      {ready < 100 && (
        <Box
          sx={{
            position: "absolute",
            top: 0,
            bottom: 0,
            minWidth: 4,
            borderRadius: "4px",
            border: `2px solid ${colors.green}`,
            bgcolor: isIdea ? colors.paper : colors.green,
          }}
          style={{ left: `${ready}%`, width: `${end - ready}%` }}
        />
      )}
    </div>
  );
}

function CropName(props: { crop: Crop; children?: ReactNode }) {
  return (
    <div className="name">
      <Typography
        variant="subtitle1"
        component={Link}
        to={plantPath(props.crop)}
        state={{ back: "My garden" }}
        sx={{
          display: "block",
          pr: "6px",
          textDecoration: "none",
          "&, &:hover": { color: "text.primary" },
          "&:hover": { textDecoration: "underline" },
        }}
      >
        {props.crop.name}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ pr: "6px" }}>
        {props.children}
      </Typography>
    </div>
  );
}

interface GrowingChartProps {
  garden: GardenCrop[];
  timeline: Timeline;
  today: Date;
  onEdit: (item: GardenCrop) => void;
}

/** Every crop in the garden, from the day it was sown to its harvest. */
export function GrowingChart(props: GrowingChartProps) {
  const { garden, timeline, today, onEdit } = props;
  return (
    <Box sx={{ position: "relative" }}>
      <Months timeline={timeline} today={today} />
      <Chart timeline={timeline} today={today} lineTop={{ xs: "1.125rem", sm: "2.75rem" }}>
        {garden.map((item) => {
          const { crop, planting, sown, from, to, isReady } = item;
          return (
            <Row key={planting.id}>
              <CropName crop={crop}>Sown {shortDate(sown, today)}</CropName>
              <Bar
                timeline={timeline}
                label={`${crop.name}: sown ${shortDate(sown, today)}, harvest ${shortDate(from, today)} to ${shortDate(to, today)}`}
                sown={sown}
                from={from}
                to={isReady && to < today ? today : to}
              />
              <Box
                className="status"
                sx={{ display: "flex", alignItems: "center", my: "-11px", pl: "6px" }}
              >
                <Typography component="span" sx={{ fontWeight: isReady ? 700 : 450 }}>
                  {harvestStatus(item, today)}
                </Typography>
                <IconButton
                  aria-label={`Edit ${crop.name}`}
                  onClick={() => onEdit(item)}
                  sx={{ width: 44, height: 44, mr: "-12px", color: "primary.main" }}
                >
                  <EditIcon />
                </IconButton>
              </Box>
            </Row>
          );
        })}
      </Chart>
    </Box>
  );
}

interface SuggestionChartProps {
  suggestions: Suggestion[];
  timeline: Timeline;
  today: Date;
  onSow: (crop: Crop) => void;
}

/** What to sow next, drawn as if it were sown today. */
export function SuggestionChart(props: SuggestionChartProps) {
  const { suggestions, timeline, today, onSow } = props;
  const last = addDays(
    today,
    Math.max(...suggestions.map(({ crop }) => crop.days[1])),
  );
  return (
    <>
      <Box sx={{ p: "26px 0 14px", borderTop: `1px solid ${colors.line}` }}>
        <Typography variant="h2">Sow next</Typography>
        <Typography color="text.secondary">
          These grow well with what you already have, and keep you picking into{" "}
          {MONTHS[last.getMonth()]}
          {yearIfFar(last, today)}.
        </Typography>
      </Box>
      <Box sx={{ position: "relative" }}>
        <Chart timeline={timeline} today={today} lineTop={0}>
          {suggestions.map(({ crop, goesWith }) => {
            const [from, to] = crop.days.map((days) => addDays(today, days));
            return (
              <Row key={crop.title}>
                <CropName crop={crop}>
                  Goes with your {joinWords(goesWith)}
                </CropName>
                <Bar
                  timeline={timeline}
                  label={`${crop.name} sown today: harvest ${shortDate(from, today)} to ${shortDate(to, today)}`}
                  sown={today}
                  from={from}
                  to={to}
                  isIdea
                />
                <Button
                  className="status"
                  variant="outlined"
                  onClick={() => onSow(crop)}
                  aria-label={`Sow today: ${crop.name}`}
                  sx={{ minHeight: 44, px: 2, fontWeight: 650 }}
                >
                  Sow today
                </Button>
              </Row>
            );
          })}
        </Chart>
      </Box>
    </>
  );
}
