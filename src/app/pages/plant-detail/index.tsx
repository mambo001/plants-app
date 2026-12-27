import { Box, Button, ButtonBase, Typography } from "@mui/material";
import { Link, useLocation, useNavigate, useParams } from "react-router";

import { planCrop } from "../../calendar";
import { Companions } from "../../components/companions";
import { GreenHeader } from "../../components/green-header";
import { BackIcon } from "../../components/icons";
import { PlantedButton } from "../../components/planted-button";
import { YearCalendar } from "../../components/year-calendar";
import { useCrops } from "../../context";
import { findCrop, joinWords, sentenceCase, type Crop } from "../../crops";
import { useToday } from "../../hooks";
import { colors } from "../../theme";

/** The screen of one plant on a phone. */
export function PlantDetail() {
  const { plantId = "" } = useParams();
  const crop = findCrop(useCrops(), plantId);

  return (
    <>
      <title>{`${crop?.name ?? plantId} | Plants`}</title>
      <GreenHeader
        sx={{
          p: "10px 20px 24px",
          display: "flex",
          flexDirection: "column",
          gap: "20px",
        }}
      >
        <BackLink />
        {crop ? (
          <PlantTop crop={crop} />
        ) : (
          <Typography variant="h1">{plantId}</Typography>
        )}
      </GreenHeader>
      <Box
        component="main"
        sx={{
          p: "24px 20px",
          display: "flex",
          flexDirection: "column",
          gap: "28px",
        }}
      >
        {crop ? <PlantInfo crop={crop} /> : <NotFound />}
      </Box>
    </>
  );
}

/** Goes back to the screen this plant was opened from. */
function BackLink() {
  const navigate = useNavigate();
  const back: string | undefined = useLocation().state?.back;
  return (
    <ButtonBase
      component={Link}
      to="/plants"
      onClick={(event) => {
        if (!back) return;
        event.preventDefault();
        navigate(-1);
      }}
      sx={{
        alignSelf: "flex-start",
        gap: 1,
        minHeight: 44,
        typography: "body1",
        fontWeight: 600,
        "&, &:hover": { color: "inherit" },
      }}
    >
      <BackIcon />
      {back ?? "All plants"}
    </ButtonBase>
  );
}

const LEVELS: Record<string, string> = {
  Easy: "Easy",
  Moderate: "Moderately easy",
  Hard: "Hard",
};

/** "Ampalaya. Moderately easy annual, grown for its fruit and leaves." */
function describe(crop: Crop): string {
  const parts = joinWords(crop.edibleParts.toLowerCase().split(", "));
  const kind = `${LEVELS[crop.difficulty]} ${crop.lifecycle.toLowerCase()}`;
  return `${crop.alias && `${crop.alias}. `}${kind}, grown for its ${parts}.`;
}

function PlantTop({ crop }: { crop: Crop }) {
  const today = useToday();
  const plan = planCrop(crop, today.getMonth(), today);
  return (
    <>
      <Box sx={{ display: "flex", flexDirection: "column", gap: "4px" }}>
        <Typography variant="h1">{crop.name}</Typography>
        <Typography
          sx={{ fontSize: "1.125rem", lineHeight: "1.5rem", color: colors.cream }}
        >
          {describe(crop)}
        </Typography>
      </Box>
      <Typography
        sx={{
          fontSize: "1.4375rem",
          lineHeight: "1.8125rem",
          fontWeight: 650,
          fontStretch: "94%",
          textWrap: "balance",
        }}
      >
        {plan.text}
      </Typography>
      <YearCalendar crop={crop} plan={plan} today={today} isLarge />
      <PlantedButton crop={crop} isOnGreen />
    </>
  );
}

function PlantInfo({ crop }: { crop: Crop }) {
  const needs = [
    ["Time", `${crop.daysToHarvest} days`],
    ["Light", sentenceCase(crop.sun)],
    ["Water", sentenceCase(crop.water)],
    ["Pot", crop.potSize],
    ["Spacing", crop.spacing],
    ["Soil", sentenceCase(crop.soil)],
    ["Feeding", crop.fertilizerNeeds],
  ];
  return (
    <>
      <section>
        <Typography variant="h2">What it needs</Typography>
        <Box
          component="dl"
          sx={{
            m: "6px 0 0",
            "& > div": {
              display: "grid",
              gridTemplateColumns: "92px minmax(0, 1fr)",
              gap: 1.5,
              py: 1.5,
            },
            "& > div + div": { borderTop: `1px solid ${colors.line}` },
            dt: { color: "text.secondary" },
            dd: { m: 0, fontWeight: 600 },
          }}
        >
          {needs.map(([label, value]) => (
            <Typography key={label} component="div">
              <dt>{label}</dt>
              <dd>{value}</dd>
            </Typography>
          ))}
        </Box>
      </section>
      <section>
        <Typography variant="h2" sx={{ mb: 1.5 }}>
          Grows well with
        </Typography>
        <Companions crop={crop} state={{ back: crop.name }} />
      </section>
      <section>
        <Typography variant="h2" sx={{ mb: "6px" }}>
          Notes
        </Typography>
        <Typography>{crop.notes}</Typography>
      </section>
    </>
  );
}

function NotFound() {
  return (
    <>
      <Typography>This plant is not in the guide.</Typography>
      <Button
        variant="outlined"
        component={Link}
        to="/plants"
        sx={{ alignSelf: "flex-start" }}
      >
        Search plants
      </Button>
    </>
  );
}
