import { Box, styled } from "@mui/material";

import { MONTHS, shortMonth } from "../crops";
import { colors } from "../theme";
import { HiddenText } from "./hidden-text";

const Column = styled("div")({
  position: "relative",
  flex: "1 1 0",
  minWidth: 0,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "flex-end",
  padding: 0,
  border: 0,
  borderRadius: 6,
  background: "transparent",
  color: "inherit",
  font: "inherit",
  "button&": { cursor: "pointer" },
});

/**
 * The months whose number is printed above the bar: the picked one, and each
 * one that clearly differs from the last number before it.
 */
function findLabels(months: number[], counts: number[], selected: number) {
  const step = Math.max(...counts) * 0.1;
  const labels = new Set([selected]);
  let printed = Infinity;
  for (const month of months) {
    if (Math.abs(counts[month] - printed) > step) {
      labels.add(month);
      printed = counts[month];
    }
  }
  return labels;
}

interface MonthChartProps {
  /** Plants that can be sown in each month, January first. */
  counts: number[];
  currentMonth: number;
  selected: number;
  /** Makes every month a button. */
  onPick?: (month: number) => void;
}

/** Plants you can sow each month, starting with the current one. */
export function MonthChart(props: MonthChartProps) {
  const { counts, currentMonth, selected, onPick } = props;
  const months = MONTHS.map((_, i) => (currentMonth + i) % 12);
  const labels = findLabels(months, counts, selected);
  const most = Math.max(...counts);
  const describe = (month: number) => `${MONTHS[month]}: ${counts[month]} plants`;

  const title = "Plants you can sow each month.";
  return (
    <Box
      role={onPick ? "group" : "img"}
      aria-label={
        onPick
          ? `${title} Pick a month to see its plants.`
          : `${title} ${months.map(describe).join(". ")}.`
      }
      sx={{
        "--bar": { xs: "112px", sm: "80px", md: "118px" },
        display: "flex",
        flexDirection: "column",
        gap: { xs: "10px", sm: "6px", md: "10px" },
      }}
    >
      <Box sx={{ fontSize: { xs: "0.875rem", sm: "0.9375rem" }, fontWeight: 600 }}>
        {onPick ? `${title} Pick one to see them.` : title.replace(".", "")}
      </Box>
      <Box sx={{ display: "flex", gap: { xs: "6px", sm: "4px" } }}>
        {months.map((month) => {
          const isSelected = month === selected;
          return (
            <Column
              key={month}
              as={onPick ? "button" : "div"}
              title={describe(month)}
              {...(onPick && {
                type: "button",
                "aria-pressed": isSelected,
                onClick: () => onPick(month),
              })}
            >
              <Box
                sx={{
                  width: "100%",
                  maxWidth: { sm: 24 },
                  height: "calc(var(--bar) + 1.5rem)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "flex-end",
                  alignItems: "center",
                  gap: "5px",
                }}
              >
                {labels.has(month) ? (
                  <Box
                    component="span"
                    sx={{
                      typography: { xs: "caption", sm: "body2" },
                      fontSize: { xs: "min(0.8125rem, 3.9vw)" },
                      fontStretch: { xs: "85%", sm: "100%" },
                      fontVariantNumeric: "tabular-nums",
                      whiteSpace: "nowrap",
                    }}
                    style={{ fontWeight: 650 }}
                  >
                    {counts[month]}
                    <HiddenText> plants</HiddenText>
                  </Box>
                ) : (
                  <HiddenText>{counts[month]} plants</HiddenText>
                )}
                <Box
                  sx={{
                    width: "100%",
                    borderRadius: "4px 4px 0 0",
                    bgcolor: isSelected ? colors.paper : colors.lime,
                  }}
                  style={{ height: `calc(var(--bar) * ${counts[month] / most})` }}
                />
              </Box>
              <Box
                sx={{
                  pt: "5px",
                  typography: { xs: "caption", sm: "body2" },
                  fontSize: { xs: "min(0.8125rem, 3.9vw)" },
                  fontStretch: { xs: "78%", sm: "86%" },
                  whiteSpace: "nowrap",
                }}
                style={{ fontWeight: isSelected ? 750 : 450 }}
              >
                {shortMonth(month)}
              </Box>
            </Column>
          );
        })}
      </Box>
    </Box>
  );
}
