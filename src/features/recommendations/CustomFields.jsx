/* eslint-disable react/prop-types */
import { useState } from "react";
import { IconButton, InputAdornment, Stack, TextField, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";

import { t } from "../../i18n";

/** Lo que mide un dedo. */
const TOUCH = 44;

/** "Otro": duración y potencia a mano, para lo que no está en la lista. */
export function CustomFields({ id, hours, maxHours, onHoursChange, powerKw, onPowerChange }) {
  const [powerText, setPowerText] = useState(() => String(powerKw).replace(".", ","));

  const handlePowerChange = (event) => {
    const text = event.target.value;
    setPowerText(text);
    const parsed = parseFloat(text.replace(",", "."));
    if (Number.isFinite(parsed) && parsed > 0) onPowerChange(parsed);
  };

  return (
    <Stack id={id} direction="row" spacing={2} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mt: 2 }}>
      <Stack direction="row" spacing={1.5} alignItems="center">
        <Typography variant="body2" color="text.secondary" id="hours-label">
          {t("tips.when.duration")}
        </Typography>
        <Stack
          direction="row"
          alignItems="center"
          role="group"
          aria-labelledby="hours-label"
          sx={{ border: 1, borderColor: "divider", borderRadius: 2 }}
        >
          <IconButton
            size="small"
            aria-label={t("tips.when.lessHour")}
            disabled={hours <= 1}
            onClick={() => onHoursChange(Math.max(1, hours - 1))}
            sx={{ borderRadius: 2, width: TOUCH, height: TOUCH }}
          >
            <RemoveIcon fontSize="small" />
          </IconButton>
          <Typography className="tabular" aria-live="polite" sx={{ fontWeight: 700, minWidth: 48, textAlign: "center" }}>
            {hours} h
          </Typography>
          <IconButton
            size="small"
            aria-label={t("tips.when.moreHour")}
            disabled={hours >= maxHours}
            onClick={() => onHoursChange(Math.min(maxHours, hours + 1))}
            sx={{ borderRadius: 2, width: TOUCH, height: TOUCH }}
          >
            <AddIcon fontSize="small" />
          </IconButton>
        </Stack>
      </Stack>
      <TextField
        label={t("tips.when.power")}
        size="small"
        value={powerText}
        onChange={handlePowerChange}
        sx={{ width: 130, "& .MuiInputBase-root": { height: TOUCH } }}
        inputProps={{ inputMode: "decimal", "aria-label": t("tips.when.powerAria") }}
        InputProps={{ endAdornment: <InputAdornment position="end">kW</InputAdornment> }}
      />
    </Stack>
  );
}

export default CustomFields;
