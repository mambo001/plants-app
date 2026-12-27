import { Box, CssBaseline, ThemeProvider } from "@mui/material";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createHashRouter,
  Navigate,
  Outlet,
  ScrollRestoration,
} from "react-router";
import { RouterProvider } from "react-router/dom";

import { BottomNav } from "./components/nav";
import { CropsProvider } from "./context";
import { useScreen } from "./hooks";
import { AllPlants } from "./pages/all-plants";
import { Calendar } from "./pages/calendar";
import { Garden } from "./pages/garden";
import { PlantDetail } from "./pages/plant-detail";
import { ThisMonth } from "./pages/this-month";
import { appTheme } from "./theme";

const queryClient = new QueryClient();

function Shell() {
  const isPhone = useScreen() === "phone";
  return (
    <Box sx={{ minHeight: "100dvh", display: "flex", flexDirection: "column" }}>
      <Outlet />
      {isPhone && <BottomNav />}
      <ScrollRestoration />
    </Box>
  );
}

/** Three screens on a phone. Wider screens show them as one. */
function Guide() {
  return useScreen() === "phone" ? <Outlet /> : <Calendar />;
}

const router = createHashRouter([
  {
    element: <Shell />,
    children: [
      {
        element: <Guide />,
        children: [
          { index: true, element: <ThisMonth /> },
          { path: "plants", element: <AllPlants /> },
          { path: "plant/:plantId", element: <PlantDetail /> },
        ],
      },
      { path: "garden", element: <Garden /> },
      { path: "*", element: <Navigate replace to="/" /> },
    ],
  },
]);

export default function App() {
  return (
    <ThemeProvider theme={appTheme}>
      <CssBaseline />
      <QueryClientProvider client={queryClient}>
        <CropsProvider>
          <RouterProvider router={router} />
        </CropsProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
