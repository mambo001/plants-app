import { Box, ButtonBase, Typography } from "@mui/material";
import { Link, useLocation } from "react-router";

import { colors } from "../theme";
import { CalendarIcon, ListIcon, SproutIcon } from "./icons";

const PHONE_SCREENS = [
  { to: "/", label: "This month", icon: <CalendarIcon /> },
  { to: "/plants", label: "All plants", icon: <ListIcon /> },
  { to: "/garden", label: "My garden", icon: <SproutIcon /> },
];

/** The bar at the bottom of the phone screens. */
export function BottomNav() {
  const { pathname } = useLocation();
  // A plant belongs to the list of all plants.
  const current = pathname.startsWith("/plant") ? "/plants" : pathname;

  return (
    <Box
      component="nav"
      aria-label="Main"
      sx={{
        position: "sticky",
        bottom: 0,
        zIndex: "appBar",
        mt: "auto",
        display: "grid",
        gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
        p: "6px 8px 10px",
        bgcolor: "background.paper",
        borderTop: `1px solid ${colors.lineStrong}`,
      }}
    >
      {PHONE_SCREENS.map(({ to, label, icon }) => (
        <ButtonBase
          key={to}
          component={Link}
          to={to}
          aria-current={to === current ? "page" : undefined}
          sx={{
            flexDirection: "column",
            gap: "4px",
            minHeight: 52,
            borderRadius: 1,
            typography: "caption",
            fontWeight: 500,
            color: "text.secondary",
            "&[aria-current]": { fontWeight: 700, color: "primary.main" },
          }}
        >
          {icon}
          {label}
        </ButtonBase>
      ))}
    </Box>
  );
}

const WIDE_SCREENS = [
  { to: "/", label: "Calendar" },
  { to: "/garden", label: "My garden" },
];

/** The links at the top of the screens for tablets and computers. */
export function TopNav() {
  const { pathname } = useLocation();
  const current = pathname === "/garden" ? "/garden" : "/";

  return (
    <Box
      component="nav"
      aria-label="Main"
      sx={{ display: "flex", alignItems: "center", gap: "28px", py: "10px" }}
    >
      <Typography
        component="span"
        sx={{ mr: "12px", fontSize: "1.25rem", fontWeight: 750, fontStretch: "88%" }}
      >
        Plants
      </Typography>
      {WIDE_SCREENS.map(({ to, label }) => (
        <ButtonBase
          key={to}
          component={Link}
          to={to}
          aria-current={to === current ? "page" : undefined}
          sx={{
            minHeight: 44,
            typography: "body1",
            fontWeight: 500,
            color: "inherit",
            "&:hover": { color: "inherit" },
            "&[aria-current]": {
              fontWeight: 700,
              textDecoration: "underline",
              textDecorationThickness: 2,
              textUnderlineOffset: 7,
            },
          }}
        >
          {label}
        </ButtonBase>
      ))}
    </Box>
  );
}
