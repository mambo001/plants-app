import { Box, Button, Typography } from "@mui/material";

interface EmptyListProps {
  /** What was searched for. */
  text: string;
  /** The title when nothing was searched for. */
  title: string;
  help: string;
  resetLabel: string;
  onReset: () => void;
}

export function EmptyList(props: EmptyListProps) {
  const text = props.text.trim();
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        gap: 1.5,
        py: 4,
      }}
    >
      <Typography variant="h2">
        {text ? `No match for “${text}”` : props.title}
      </Typography>
      <Typography color="text.secondary">
        {text
          ? "Try a shorter word, the English or Filipino name, or fewer filters."
          : props.help}
      </Typography>
      <Button variant="contained" onClick={props.onReset}>
        {props.resetLabel}
      </Button>
    </Box>
  );
}
