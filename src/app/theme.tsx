import { createTheme } from "@mui/material";

/** The colors of the design, by what they are used for. */
export const colors = {
  ink: "#1d2b21",
  soft: "#4a5a4d", // text that matters less
  ground: "#f6f8f2",
  paper: "#ffffff",

  green: "#386641",
  greenDark: "#27472e",
  greenShut: "#4d7855", // a closed month on green
  greenLine: "#5c8564",
  cream: "#f7f0de", // softer text on green
  lime: "#a7c957",
  leaf: "#6a994e", // an open month
  tint: "#e3ecd9",

  shut: "#d3dccc", // a closed month
  line: "#dde4d8",
  lineStrong: "#c9d3c4",
  border: "#aebbaa",
  fieldBorder: "#7b8a77",
};

/** Sizes follow the font size people set in their browser. */
const rem = (px: number) => `${px / 16}rem`;

export const appTheme = createTheme({
  // Phones, tablets from sm, computers from md.
  breakpoints: { values: { xs: 0, sm: 720, md: 1100, lg: 1360, xl: 1536 } },
  palette: {
    primary: { main: colors.green, dark: colors.greenDark },
    secondary: { main: colors.leaf },
    text: { primary: colors.ink, secondary: colors.soft },
    background: { default: colors.ground, paper: colors.paper },
    divider: colors.line,
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: "'Archivo Variable', Arial, sans-serif",
    h1: {
      fontSize: rem(50),
      lineHeight: 1,
      fontWeight: 750,
      fontStretch: "84%",
      letterSpacing: "-0.01em",
    },
    h2: {
      fontSize: rem(22),
      lineHeight: rem(28),
      fontWeight: 700,
      fontStretch: "90%",
      letterSpacing: 0,
    },
    h3: {
      fontSize: rem(17),
      lineHeight: rem(22),
      fontWeight: 700,
      letterSpacing: 0,
    },
    subtitle1: {
      fontSize: rem(18),
      lineHeight: rem(22),
      fontWeight: 650,
      letterSpacing: 0,
    },
    body1: { fontSize: rem(16), lineHeight: rem(22), letterSpacing: 0 },
    body2: { fontSize: rem(14), lineHeight: rem(18), letterSpacing: 0 },
    caption: { fontSize: rem(13), lineHeight: rem(16), letterSpacing: 0 },
    button: {
      fontSize: rem(16),
      lineHeight: rem(22),
      fontWeight: 700,
      letterSpacing: 0,
      textTransform: "none",
    },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        a: { color: colors.green },
        "a:hover": { color: colors.greenDark },
        ":focus-visible": {
          outline: `3px solid ${colors.green}`,
          outlineOffset: 2,
        },
      },
    },
    MuiButtonBase: { defaultProps: { disableRipple: true } },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { minHeight: 48, padding: "0 22px" },
        outlined: { borderWidth: 1.5, borderColor: colors.green },
      },
    },
  },
});
