import { useState } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from "@mui/material";

import { Field } from "../../components/field";
import { toDay, type GardenCrop } from "../../garden/plan";
import { changePlanting } from "../../garden/store";

interface EditDialogProps {
  item: GardenCrop;
  today: Date;
  onClose: () => void;
  onRemove: () => void;
}

/** Corrects the day a crop was sown, or takes it out of the garden. */
export function EditDialog(props: EditDialogProps) {
  const { item, today, onClose, onRemove } = props;
  const [sown, setSown] = useState(item.planting.sown);
  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      slotProps={{ paper: { sx: { mx: 2, width: "calc(100% - 32px)" } } }}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          changePlanting(item.planting.id, { sown });
          onClose();
        }}
      >
        <DialogTitle variant="h2">{item.crop.name}</DialogTitle>
        <DialogContent>
          <Typography component="label">
            Sown on
            <Field
              type="date"
              required
              value={sown}
              onChange={(event) => setSown(event.target.value)}
              // Without a first day, "26" is taken as the year 26.
              inputProps={{ min: "2000-01-01", max: toDay(today) }}
              sx={{ mt: "6px" }}
            />
          </Typography>
        </DialogContent>
        <DialogActions sx={{ flexWrap: "wrap", rowGap: 1, p: "8px 24px 20px" }}>
          <Button onClick={onRemove} sx={{ mr: "auto", px: 0 }}>
            Remove
          </Button>
          <Button onClick={onClose} sx={{ px: 1.5 }}>
            Cancel
          </Button>
          <Button type="submit" variant="contained">
            Save
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
