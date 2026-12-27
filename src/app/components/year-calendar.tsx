import { Box } from "@mui/material";

import { harvestBars, type Plan } from "../calendar";
import { MONTHS, shortMonth, type Crop } from "../crops";
import { colors } from "../theme";
import { MonthLetters } from "./month-strip";

interface YearCalendarProps {
  crop: Crop;
  plan: Plan;
  today: Date;
  /** The large version on the green top of the plant screen. */
  isLarge?: boolean;
}

/** When to sow and when to harvest, on twelve months from the current one. */
export function YearCalendar({ crop, plan, today, isLarge }: YearCalendarProps) {
  const months = MONTHS.map((_, i) => (today.getMonth() + i) % 12);
  const open = months.filter((month) => crop.openMonths[month]);
  const look = isLarge
    ? {
        open: colors.lime,
        shut: colors.greenShut,
        track: colors.greenShut,
        bar: colors.paper,
        height: 18,
      }
    : {
        open: colors.leaf,
        shut: colors.shut,
        track: colors.line,
        bar: colors.green,
        height: 14,
      };

  return (
    <Box
      component="figure"
      role="img"
      aria-label={`Year calendar. Sow in ${open.length === 12 ? "any month" : open.map((month) => MONTHS[month]).join(", ")}. ${plan.text}.`}
      sx={{
        m: 0,
        display: "grid",
        gridTemplateColumns: isLarge ? "1fr" : "auto minmax(0, 1fr)",
        gap: isLarge ? "6px" : "8px 13px",
        alignItems: "center",
        typography: isLarge ? "caption" : "body2",
        color: isLarge ? "inherit" : "text.secondary",
        "& > span": { fontWeight: isLarge ? 600 : 400, whiteSpace: "nowrap" },
      }}
    >
      <span>Sow</span>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(12, minmax(0, 1fr))",
          gap: "3px",
          height: look.height,
          "& > div": { borderRadius: "3px" },
        }}
      >
        {months.map((month) => (
          <div
            key={month}
            style={{ background: crop.openMonths[month] ? look.open : look.shut }}
          />
        ))}
      </Box>
      <Box component="span" sx={{ mt: isLarge ? "6px" : 0 }}>
        Harvest
      </Box>
      <Box
        sx={{
          position: "relative",
          height: look.height,
          borderRadius: "3px",
          bgcolor: look.track,
        }}
      >
        {harvestBars(crop, plan, today).map(({ start, end }) => (
          <Box
            key={start}
            sx={{
              position: "absolute",
              top: 0,
              bottom: 0,
              borderRadius: "3px",
              bgcolor: look.bar,
            }}
            style={{
              left: `${(start / 12) * 100}%`,
              width: `${((end - start) / 12) * 100}%`,
            }}
          />
        ))}
      </Box>
      {isLarge ? (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(12, minmax(0, 1fr))",
            gap: "3px",
            textAlign: "center",
            fontSize: "min(0.8125rem, 3.9vw)",
            fontStretch: "78%",
            whiteSpace: "nowrap",
            "& :first-of-type": { fontWeight: 700 },
          }}
        >
          {months.map((month) => (
            <span key={month}>{shortMonth(month)}</span>
          ))}
        </Box>
      ) : (
        <Box sx={{ gridColumn: 2 }}>
          <MonthLetters currentMonth={today.getMonth()} />
        </Box>
      )}
    </Box>
  );
}
