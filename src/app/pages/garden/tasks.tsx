import { Box, Typography } from "@mui/material";

import { describeNext, type Task } from "../../garden/plan";
import { toggleTask } from "../../garden/store";
import { colors } from "../../theme";

/** What to do this week, or what comes next when there is nothing. */
export function Tasks(props: {
  thisWeek: Task[];
  later: Task[];
  today: Date;
}) {
  const { thisWeek, later, today } = props;
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "minmax(0, 1fr)",
          sm: "repeat(2, minmax(0, 1fr))",
          md: "minmax(0, 1fr)",
        },
        columnGap: "28px",
        p: { xs: "4px 16px", sm: "4px 18px" },
        borderRadius: "16px",
        bgcolor: colors.green,
        color: colors.paper,
        "--focus": colors.paper,
        "& > label + label": {
          borderTop: { xs: `1px solid ${colors.greenLine}`, sm: 0 },
        },
      }}
    >
      {thisWeek.map((task) => (
        <Box
          key={task.planting.id + task.kind}
          component="label"
          sx={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
            minHeight: 68,
            py: 1,
            cursor: "pointer",
          }}
        >
          <Box
            component="input"
            type="checkbox"
            checked={task.isDone}
            onChange={() => toggleTask(task)}
            sx={{
              flex: "none",
              width: 24,
              height: 24,
              m: 0,
              accentColor: colors.lime,
            }}
          />
          <span>
            <Typography
              variant="subtitle1"
              component="strong"
              sx={{
                display: "block",
                textDecoration: task.isDone ? "line-through" : "none",
              }}
            >
              {task.title}
            </Typography>
            <Typography variant="body2" component="span" sx={{ color: colors.cream }}>
              {task.detail}
            </Typography>
          </span>
        </Box>
      ))}
      {thisWeek.length === 0 && (
        <Typography sx={{ py: "14px", gridColumn: "1 / -1" }}>
          Nothing to do this week.
          {later.length > 0 && ` ${describeNext(later[0], today)}`}
        </Typography>
      )}
    </Box>
  );
}
