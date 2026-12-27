import { InputBase, styled } from "@mui/material";

import { colors } from "../theme";

/** A text field in the look of the design. */
export const Field = styled(InputBase)({
  width: "100%",
  height: 50,
  padding: "0 14px",
  gap: 12,
  border: `1px solid ${colors.fieldBorder}`,
  borderRadius: 14,
  backgroundColor: colors.paper,
  color: colors.soft,
  "&.Mui-focused": { outline: "3px solid var(--focus)", outlineOffset: 2 },
  input: {
    color: colors.ink,
    "&::placeholder": { color: colors.soft, opacity: 1 },
    "&:focus-visible": { outline: 0 },
  },
});
