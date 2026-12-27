import type { ReactNode } from "react";
import { Box, ButtonBase, Typography, styled } from "@mui/material";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";

import {
  countByMonth,
  describeMonth,
  groupByClosing,
  planCrop,
} from "../../calendar";
import { GreenHeader } from "../../components/green-header";
import { SearchIcon } from "../../components/icons";
import { MonthChart } from "../../components/month-chart";
import { useCrops } from "../../context";
import { MONTHS, plantPath, sentenceCase, type Crop } from "../../crops";
import { useToday } from "../../hooks";
import { closingId, listCrops } from "../../search";
import { colors } from "../../theme";

type Group = ReturnType<typeof groupByClosing>[number];

const groupTitle = ({ left }: Group, month: number) =>
  left === 12 ? "Sow any month" : `Sow before ${MONTHS[(month + left) % 12]}`;

const groupPath = ({ crops }: Group, month: number) =>
  `/plants?until=${closingId(crops[0], month)}`;

/** How many plants to show before the rest is only counted. */
const ENOUGH = 4;

/** The first screen on a phone: what to sow now, most urgent first. */
export function ThisMonth() {
  const crops = useCrops();
  const today = useToday();
  const [params] = useSearchParams();
  const month = today.getMonth();

  // Links to a search from before the redesign.
  if (params.get("search")) {
    return <Navigate replace to={`/plants?${params}`} />;
  }

  const groups = groupByClosing(crops, month);
  const isFull = groups.map((_, i) => {
    const before = groups.slice(0, i).flatMap((group) => group.crops);
    return before.length >= ENOUGH;
  });
  const listed = groups.filter((_, i) => !isFull[i]);
  const counted = groups.filter((_, i) => isFull[i]);

  return (
    <>
      <title>Plants</title>
      <GreenHeader
        sx={{
          p: "28px 20px 18px",
          display: "flex",
          flexDirection: "column",
          gap: "20px",
        }}
      >
        <Box sx={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <Typography variant="h1">{MONTHS[month]}</Typography>
          <Typography sx={{ color: colors.cream }}>
            {describeMonth(crops, month, today)}
          </Typography>
        </Box>
        <MonthChart
          counts={countByMonth(crops)}
          currentMonth={month}
          selected={month}
        />
      </GreenHeader>
      <Box
        component="main"
        sx={{
          p: "18px 20px 20px",
          display: "flex",
          flexDirection: "column",
          gap: "22px",
        }}
      >
        <SearchLink />
        {listed.map((group) => (
          <GroupSection key={group.left} group={group} today={today} />
        ))}
        {counted.length > 0 && (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              gap: 1.5,
            }}
          >
            {counted.map((group) => (
              <GroupCount key={group.left} to={groupPath(group, month)}>
                <Typography
                  component="strong"
                  variant="h2"
                  sx={{ fontSize: "1.625rem", lineHeight: "1.875rem" }}
                >
                  {group.crops.length}
                </Typography>
                {groupTitle(group, month)}
              </GroupCount>
            ))}
          </Box>
        )}
      </Box>
    </>
  );
}

/** Looks like the search field and opens the real one. */
function SearchLink() {
  const navigate = useNavigate();
  return (
    <ButtonBase
      component={Link}
      to="/plants"
      onClick={(event) => {
        event.preventDefault();
        // Synchronous, phones only open the keyboard during the tap.
        navigate("/plants", { state: { search: true }, flushSync: true });
      }}
      sx={{
        justifyContent: "flex-start",
        gap: 1.5,
        minHeight: 52,
        p: "8px 16px",
        bgcolor: "background.paper",
        border: `1px solid ${colors.border}`,
        borderRadius: "14px",
        typography: "body1",
        color: "text.secondary",
      }}
    >
      <SearchIcon />
      Search in English or Filipino
    </ButtonBase>
  );
}

const Row = styled(Link)(({ theme }) => ({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  minHeight: 62,
  padding: "8px 0",
  textDecoration: "none",
  "&, &:hover": { color: colors.ink },
  "&:hover strong": { textDecoration: "underline" },
  strong: theme.typography.subtitle1,
  ".alias": { fontSize: "0.9375rem", color: colors.soft },
  ".meta": {
    ...theme.typography.body2,
    display: "block",
    color: colors.soft,
  },
  ".start": { ...theme.typography.subtitle1, whiteSpace: "nowrap" },
}));

const FROM_HERE = { back: "This month" };

function GroupSection({ group, today }: { group: Group; today: Date }) {
  const month = today.getMonth();
  const quickest = listCrops(
    group.crops,
    { text: "", filters: [], sort: "fast" },
    month,
  ).crops.slice(0, ENOUGH);

  return (
    <section>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1.5,
          minHeight: 44,
        }}
      >
        <Typography variant="h2">{groupTitle(group, month)}</Typography>
        {group.crops.length > ENOUGH && (
          <ButtonBase
            component={Link}
            to={groupPath(group, month)}
            sx={{
              minHeight: 44,
              typography: "body1",
              fontWeight: 600,
              color: "primary.main",
              textDecoration: "underline",
            }}
          >
            See all {group.crops.length}
          </ButtonBase>
        )}
      </Box>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          p: "2px 0 8px",
          borderBottom: `1px solid ${colors.lineStrong}`,
          typography: "body2",
          color: "text.secondary",
        }}
      >
        <span>Quickest first</span>
        <span>Harvest from</span>
      </Box>
      <Box
        component="ul"
        sx={{
          m: 0,
          p: 0,
          listStyle: "none",
          "li + li": { borderTop: `1px solid ${colors.line}` },
        }}
      >
        {quickest.map((crop) => (
          <li key={crop.title}>
            <Row to={plantPath(crop)} state={FROM_HERE}>
              <span>
                <strong>{crop.name}</strong>{" "}
                <span className="alias">{crop.alias}</span>
                <span className="meta">{growingNote(crop)}</span>
              </span>
              <span className="start">{planCrop(crop, month, today).start}</span>
            </Row>
          </li>
        ))}
      </Box>
    </section>
  );
}

/** "Full sun, 20 cm pot" */
const growingNote = (crop: Crop) => sentenceCase(`${crop.sun}, ${crop.potSize}`);

function GroupCount(props: { to: string; children: ReactNode }) {
  return (
    <ButtonBase
      component={Link}
      to={props.to}
      sx={{
        flexDirection: "column",
        alignItems: "flex-start",
        gap: "2px",
        p: "14px 16px",
        bgcolor: "background.paper",
        borderRadius: "14px",
        typography: "body1",
        fontSize: "0.9375rem",
        "&, &:hover": { color: "text.primary" },
      }}
    >
      {props.children}
    </ButtonBase>
  );
}
