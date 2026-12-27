import { styled } from "@mui/material";

/** Text that only screen readers get. */
export const HiddenText = styled("span")({
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
});
