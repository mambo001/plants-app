import { Box, Button, Skeleton, Typography } from "@mui/material";

import { GreenHeader } from "./green-header";

/** The outline of a screen while the plants load. */
export function Loading() {
  return (
    <Box role="status" aria-label="Loading the plants">
      <GreenHeader sx={{ height: { xs: 358, sm: 308 } }} />
      <Box sx={{ p: "18px 20px", display: "grid", gap: 1.5 }}>
        {[0, 1, 2, 3, 4].map((row) => (
          <Skeleton key={row} variant="rounded" height={56} />
        ))}
      </Box>
    </Box>
  );
}

export function LoadError(props: { onRetry: () => void }) {
  return (
    <Box
      role="alert"
      sx={{ p: "48px 20px", display: "grid", gap: 1.5, justifyItems: "start" }}
    >
      <Typography variant="h2" component="h1">
        The plant list did not load
      </Typography>
      <Typography color="text.secondary">
        Check your connection and try again.
      </Typography>
      <Button variant="contained" onClick={props.onRetry}>
        Try again
      </Button>
    </Box>
  );
}
