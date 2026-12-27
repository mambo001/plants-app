import type { PropsWithChildren } from "react";
import { styled } from "@mui/material";

import { colors, PAGE_MARGIN } from "../theme";
import { TopNav } from "./nav";

/** The green top of a screen. */
export const GreenHeader = styled("header")({
  backgroundColor: colors.green,
  color: colors.paper,
  "--focus": colors.paper,
});

/** Keeps the content of a wide screen in the middle. */
export const Content = styled("div")({
  maxWidth: 1440,
  margin: "0 auto",
  padding: `0 ${PAGE_MARGIN}`,
});

/** The green top of the screens for tablets and computers. */
export function WideHeader(props: PropsWithChildren) {
  return (
    <GreenHeader>
      <Content>
        <TopNav />
        {props.children}
      </Content>
    </GreenHeader>
  );
}
