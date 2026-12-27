import type { MouseEvent } from "react";
import { Box, styled } from "@mui/material";
import { Link } from "react-router";

import { planCrop, shortDate } from "../../calendar";
import { HiddenText } from "../../components/hidden-text";
import { MonthLetters, MonthStrip } from "../../components/month-strip";
import { plantPath, sentenceCase, type Crop } from "../../crops";
import { colors } from "../../theme";

const Table = styled("table")(({ theme }) => ({
  width: "100%",
  tableLayout: "fixed",
  borderSpacing: 0,
  textAlign: "left",
  "th, td": { padding: "4px 12px", borderBottom: `1px solid ${colors.line}` },
  "th:first-of-type": { paddingLeft: 20 },
  "td:last-of-type, thead th:last-of-type": { paddingRight: 20 },
  thead: {
    ...theme.typography.body2,
    color: colors.soft,
    th: {
      fontWeight: 600,
      padding: "12px 12px 8px",
      borderColor: colors.lineStrong,
    },
  },
  "tbody th": { fontWeight: 400 },
  "tbody tr": { height: 63, cursor: "pointer" },
  "tbody tr:last-of-type > *": { borderBottom: 0 },
  "tbody tr:hover .name": { textDecoration: "underline" },
  a: {
    display: "block",
    textDecoration: "none",
    "&, &:hover": { color: "inherit" },
  },
  ".name": { ...theme.typography.subtitle1, fontSize: "1.0625rem" },
  ".alias": {
    ...theme.typography.body2,
    display: "block",
    color: colors.soft,
  },
  ".range": { fontWeight: 600, fontVariantNumeric: "tabular-nums" },
  "tr[aria-current]": {
    backgroundColor: colors.green,
    color: colors.paper,
    "--focus": colors.paper,
    ".alias": { color: colors.cream },
  },
}));

/**
 * The whole row opens the plant. A link that is stretched over the row would
 * cover the page in Safari, where a row cannot hold it.
 */
function followLink(event: MouseEvent<HTMLTableRowElement>) {
  if ((event.target as Element).closest("a")) return;
  event.currentTarget.querySelector("a")?.click();
}

interface CropTableProps {
  crops: Crop[];
  month: number;
  today: Date;
  selected?: Crop;
  /** Added to every link, to keep the list as it is. */
  search: string;
}

/** The plants of a month, one per row. */
export function CropTable(props: CropTableProps) {
  const { crops, month, today, selected, search } = props;
  const isNow = month === today.getMonth();
  const start = isNow ? "today" : shortDate(new Date(today.getFullYear(), month));
  return (
    <Box sx={{ overflow: "clip", borderRadius: "16px", bgcolor: colors.paper }}>
      <Table>
        <colgroup>
          <col style={{ width: "28%" }} />
          <col style={{ width: "34%" }} />
          <col style={{ width: "20%" }} />
          <col style={{ width: "18%" }} />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">Plant</th>
            <th scope="col">
              <HiddenText>Months to sow</HiddenText>
              <MonthLetters currentMonth={today.getMonth()} />
            </th>
            <th scope="col">Sow {start}, harvest</th>
            <th scope="col">Light</th>
          </tr>
        </thead>
        <tbody>
          {crops.map((crop) => {
            const isSelected = crop === selected;
            return (
              <tr
                key={crop.title}
                aria-current={isSelected || undefined}
                onClick={followLink}
              >
                <th scope="row">
                  <Link to={plantPath(crop) + search} preventScrollReset>
                    <strong className="name">{crop.name}</strong>
                    <span className="alias">{crop.alias}</span>
                  </Link>
                </th>
                <td>
                  <MonthStrip
                    crop={crop}
                    currentMonth={today.getMonth()}
                    surface={isSelected ? "green" : "paper"}
                    height={14}
                  />
                </td>
                <td className="range">{planCrop(crop, month, today).range}</td>
                <td>{sentenceCase(crop.sun)}</td>
              </tr>
            );
          })}
        </tbody>
      </Table>
    </Box>
  );
}
