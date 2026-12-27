import { Box, ButtonBase, Typography, styled } from "@mui/material";

import type { useListQuery } from "../hooks";
import { MONTHS } from "../crops";
import { FILTERS, SORTS } from "../search";
import { colors } from "../theme";
import { Field } from "./field";
import { SearchIcon } from "./icons";

const Chip = styled(ButtonBase)(({ theme }) => ({
  ...theme.typography.button,
  minHeight: 44,
  padding: "0 14px",
  borderRadius: 12,
  border: `1px solid ${colors.border}`,
  backgroundColor: colors.paper,
  fontSize: "0.9375rem",
  fontWeight: 600,
  "&[aria-pressed=true]": {
    borderColor: colors.green,
    backgroundColor: colors.green,
    color: colors.paper,
  },
}));

interface ControlProps {
  list: ReturnType<typeof useListQuery>;
}

export function SearchField(props: ControlProps & { autoFocus?: boolean }) {
  const { query, update } = props.list;
  return (
    <Field
      type="search"
      value={query.text}
      onChange={(event) => update({ search: event.target.value })}
      onKeyDown={({ key, target }) => {
        // Closes the keyboard of a phone, the results are already there.
        if (key === "Enter") (target as HTMLElement).blur();
      }}
      autoFocus={props.autoFocus}
      placeholder="Try kamatis, talong or okra"
      startAdornment={<SearchIcon />}
      inputProps={{
        "aria-label": "Search plants",
        enterKeyHint: "search",
        // Phones would turn "talong" into an English word.
        autoCorrect: "off",
        autoCapitalize: "none",
        spellCheck: false,
      }}
    />
  );
}

/** "Sow before March" or "Sow any month", from the `until` in a link. */
function untilLabel(until: string) {
  const month = MONTHS.findIndex((name) => name.toLowerCase().startsWith(until));
  return month === -1 ? "Sow any month" : `Sow before ${MONTHS[(month + 1) % 12]}`;
}

export function FilterChips(props: ControlProps & { hidden?: string[] }) {
  const { query, update } = props.list;
  const { filters, until } = query;

  return (
    <Box
      role="group"
      aria-label="Filters"
      sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}
    >
      {until && (
        <Chip aria-pressed onClick={() => update({ until: "" })}>
          {untilLabel(until)}
        </Chip>
      )}
      {FILTERS.map(({ id, label }) => {
        const isOn = filters.includes(id);
        if (props.hidden?.includes(id) && !isOn) return null;
        const next = isOn ? filters.filter((f) => f !== id) : [...filters, id];
        return (
          <Chip
            key={id}
            aria-pressed={isOn}
            onClick={() => update({ filter: next.join() })}
          >
            {label}
          </Chip>
        );
      })}
    </Box>
  );
}

interface CountAndSortProps extends ControlProps {
  count: number;
  isExact: boolean;
}

export function CountAndSort(props: CountAndSortProps) {
  const { count, isExact, list } = props;
  const plants = count === 1 ? "1 plant" : `${count} plants`;
  return (
    <Box
      sx={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        columnGap: 1.5,
      }}
    >
      <Typography role="status" sx={{ fontWeight: 700 }}>
        {isExact || count === 0 ? plants : `No exact match, ${count} similar`}
      </Typography>
      <Box
        component="label"
        sx={{ ml: "auto", whiteSpace: "nowrap", color: "text.secondary" }}
      >
        Sort
        <Box
          component="select"
          value={list.query.sort}
          onChange={(event) => list.update({ sort: event.target.value })}
          sx={{
            minHeight: 44,
            ml: 1,
            border: 0,
            borderRadius: 1,
            bgcolor: "transparent",
            color: "text.primary",
            font: "inherit", // iPhones zoom in on a field under 16px
            fontWeight: 600,
          }}
        >
          {SORTS.map(({ id, label }) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </Box>
      </Box>
    </Box>
  );
}
