import { useState } from "react";
import { Box, Button, Snackbar, Typography } from "@mui/material";
import { Link } from "react-router";

import { Content, WideHeader } from "../../components/green-header";
import { useCrops } from "../../context";
import {
  listTasks,
  makeTimeline,
  readGarden,
  suggestCrops,
  summarize,
  type GardenCrop,
  type Planting,
} from "../../garden/plan";
import {
  canSave,
  mayForget,
  removePlanting,
  restorePlanting,
  sowToday,
  useGarden,
} from "../../garden/store";
import { useScreen, useToday } from "../../hooks";
import { colors, PAGE_MARGIN } from "../../theme";
import { EditDialog } from "./edit-dialog";
import { Tasks } from "./tasks";
import { GrowingChart, SuggestionChart } from "./timeline";

function describeSaving(): string {
  if (!canSave) {
    return "This browser does not let the app save your garden. It will be gone when you close the page.";
  }
  const text = "Your garden is saved on this device only.";
  return mayForget
    ? `${text} This browser may delete it after a week without a visit. To keep it, add the app to your Home Screen (on a Mac, to the Dock) and plant from there.`
    : text;
}

/** What the person planted: what to do this week and when it is ready. */
export function Garden() {
  const crops = useCrops();
  const today = useToday();
  const isWide = useScreen() !== "phone";
  const { garden, unknown } = readGarden(useGarden(), crops, today);
  const suggestions = isWide ? suggestCrops(garden, crops, today) : [];
  const timeline = makeTimeline(today, isWide ? 6 : 4);

  const [edited, setEdited] = useState<GardenCrop>();
  const [message, setMessage] = useState({ id: 0, text: "", undo: () => {} });
  const [showsMessage, setShowsMessage] = useState(false);

  const tell = (text: string, undo: () => void) => {
    // With a new id, the time it is shown starts again.
    setMessage(({ id }) => ({ id: id + 1, text, undo }));
    setShowsMessage(true);
  };

  const remove = (planting: Planting, name: string) => {
    removePlanting(planting.id);
    setEdited(undefined);
    tell(`${name} removed`, () => restorePlanting(planting));
  };

  const isEmpty = garden.length === 0 && unknown.length === 0;
  return (
    <>
      <title>My garden | Plants</title>
      {isWide && <WideHeader />}
      <Content
        as="main"
        sx={{
          display: "flex",
          flexDirection: "column",
          gap: "26px",
          width: "100%",
          px: { xs: "20px", sm: PAGE_MARGIN },
          py: { xs: "22px", sm: "28px", md: "38px" },
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 3,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "baseline", gap: "20px" }}>
            <Typography
              variant="h1"
              sx={{ fontSize: { xs: "2.125rem", sm: "2.875rem", md: "3.75rem" } }}
            >
              My garden
            </Typography>
            {isWide && (
              <Typography
                role="status"
                color="text.secondary"
                sx={{ fontSize: { sm: "1.0625rem", md: "1.1875rem" } }}
              >
                {summarize(garden)}
              </Typography>
            )}
          </Box>
          {isWide && !isEmpty && (
            <Button variant="contained" component={Link} to="/">
              Add a plant
            </Button>
          )}
        </Box>

        {isEmpty && (
          <Box sx={{ display: "grid", gap: 1.5, justifyItems: "start" }}>
            <Typography variant="h2">Nothing planted yet</Typography>
            <Typography color="text.secondary" sx={{ maxWidth: 460 }}>
              Open a plant and choose “I planted this today”. You will see here
              when it is ready to pick.
            </Typography>
            <Button variant="contained" component={Link} to={isWide ? "/" : "/plants"}>
              Find a plant
            </Button>
          </Box>
        )}

        {garden.length > 0 && (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "minmax(0, 1fr)",
                md: "minmax(0, 1fr) 320px",
              },
              alignItems: "start",
              gap: { xs: "26px", sm: "24px", md: "28px" },
            }}
          >
            <Box component="section" sx={{ order: { md: 1 } }}>
              <Typography variant="h2" sx={{ mb: "10px" }}>
                This week
              </Typography>
              <Tasks {...listTasks(garden, today)} today={today} />
            </Box>
            <Box
              component="section"
              aria-label="Growing"
              sx={{
                "--name": { xs: "0px", sm: "190px", md: "216px" },
                "--status": { xs: "0px", sm: "180px" },
                p: { sm: "20px 22px 22px", md: "22px 28px 24px" },
                borderRadius: "16px",
                bgcolor: { sm: "background.paper" },
              }}
            >
              {!isWide && (
                <Box sx={{ mb: 1.5 }}>
                  <Typography variant="h2">Growing</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Thin line is growing. Thick bar is ready to pick.
                  </Typography>
                </Box>
              )}
              <GrowingChart
                garden={garden}
                timeline={timeline}
                today={today}
                onEdit={setEdited}
              />
              {suggestions.length > 0 && (
                <SuggestionChart
                  suggestions={suggestions}
                  timeline={timeline}
                  today={today}
                  onSow={({ title, name }) => {
                    const planting = sowToday(title);
                    tell(`${name} added`, () => removePlanting(planting.id));
                  }}
                />
              )}
              {isWide && (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ pt: "14px", borderTop: `1px solid ${colors.line}` }}
                >
                  A line is growing and a bar is ready to pick.
                  {suggestions.length > 0 &&
                    " Dashed and outlined is what you would get by sowing today."}
                </Typography>
              )}
            </Box>
          </Box>
        )}

        {unknown.map((planting) => (
          <Box
            key={planting.id}
            sx={{ display: "flex", alignItems: "center", gap: 2 }}
          >
            <Typography sx={{ flex: 1 }}>
              <strong>{planting.plant}</strong> is no longer in the guide.
            </Typography>
            <Button onClick={() => remove(planting, planting.plant)}>
              Remove
            </Button>
          </Box>
        ))}

        {!isWide && !isEmpty && (
          <Button
            variant="outlined"
            component={Link}
            to="/plants"
            sx={{ minHeight: 52, fontSize: "1.0625rem" }}
          >
            Add a plant
          </Button>
        )}
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ maxWidth: 640 }}
        >
          {describeSaving()}
        </Typography>
      </Content>

      {edited && (
        <EditDialog
          item={edited}
          today={today}
          onClose={() => setEdited(undefined)}
          onRemove={() => remove(edited.planting, edited.crop.name)}
        />
      )}
      <Snackbar
        key={message.id}
        open={showsMessage}
        message={message.text}
        autoHideDuration={8000}
        onClose={(_, reason) => reason === "timeout" && setShowsMessage(false)}
        action={
          <Button
            sx={{ minHeight: 40, color: colors.lime, "--focus": colors.lime }}
            onClick={() => {
              message.undo();
              setShowsMessage(false);
            }}
          >
            Undo
          </Button>
        }
        sx={{ bottom: { xs: 88, sm: 24 } }}
      />
    </>
  );
}
