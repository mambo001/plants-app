import { Box, Typography } from "@mui/material";

import { planCrop } from "../../calendar";
import { Companions } from "../../components/companions";
import { PlantedButton } from "../../components/planted-button";
import { YearCalendar } from "../../components/year-calendar";
import { sentenceCase, type Crop } from "../../crops";

interface PlantPanelProps {
  /** Missing when the address names a plant the guide does not have. */
  crop?: Crop;
  name?: string;
  month: number;
  today: Date;
  /** The search part of the address, to keep the list as it is. */
  search: string;
}

/** One plant, beside the list. It scrolls by itself when it is long. */
export function PlantPanel(props: PlantPanelProps) {
  const { crop, name, month, today, search } = props;
  return (
    <Box
      sx={{
        position: { sm: "sticky", md: "static" },
        top: 0,
        maxHeight: { sm: "100dvh", md: "calc(100dvh - 32px)" },
        overflowY: "auto",
        p: { sm: "24px 28px", md: "26px 26px 28px" },
        display: "flex",
        flexDirection: "column",
        gap: { sm: "18px", md: "20px" },
      }}
    >
      <div>
        <Typography
          variant="h1"
          component="h2"
          sx={{ fontSize: "2.375rem", lineHeight: "2.5625rem" }}
        >
          {crop?.name ?? name}
        </Typography>
        <Typography color="text.secondary" sx={{ mt: "4px" }}>
          {crop ? crop.alias : "This plant is not in the guide."}
        </Typography>
      </div>
      {crop && (
        <PanelInfo crop={crop} month={month} today={today} search={search} />
      )}
    </Box>
  );
}

function PanelInfo(props: PlantPanelProps & { crop: Crop }) {
  const { crop, month, today, search } = props;
  const plan = planCrop(crop, month, today);
  const facts = [
    ["Level", crop.difficulty],
    ["Part you eat", sentenceCase(crop.edibleParts)],
    ["Light", sentenceCase(crop.sun)],
    ["Water", sentenceCase(crop.water)],
    ["Pot", crop.potSize],
    ["Spacing", crop.spacing],
    ["Soil", sentenceCase(crop.soil)],
    ["Feeding", crop.fertilizerNeeds],
    ["Time", `${crop.daysToHarvest} days`],
    ["Lifecycle", crop.lifecycle],
  ];
  return (
    <>
      <Typography
        role="status"
        sx={{
          fontSize: "1.3125rem",
          lineHeight: "1.6875rem",
          fontWeight: 650,
          fontStretch: "94%",
          textWrap: "balance",
        }}
      >
        {plan.text}
      </Typography>
      <YearCalendar crop={crop} plan={plan} today={today} />
      <PlantedButton crop={crop} />
      <Box
        component="dl"
        sx={{
          m: 0,
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: "14px 20px",
          dt: { typography: "body2", color: "text.secondary" },
          dd: { m: 0, typography: "body1", fontWeight: 600 },
        }}
      >
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </Box>
      <div>
        <Typography variant="h3" sx={{ mb: 1 }}>
          Grows well with
        </Typography>
        <Companions crop={crop} search={search} preventScrollReset />
      </div>
      <Typography color="text.secondary">
        {crop.notes}
      </Typography>
    </>
  );
}
