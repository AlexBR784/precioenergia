/* eslint-disable react/prop-types */
import { Box, Stack, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";

import BoltMascot from "../../components/BoltMascot";
import { FUELS, MAIN_FUELS } from "./fuelData";
import PlacePicker from "./PlacePicker";
import { t } from "../../i18n";

const OTHER = "other";

/**
 * Primera visita: dos preguntas y directo al resultado. Antes se veían siete
 * controles y ningún precio, y había que saber por dónde empezar.
 */
export function FuelWelcome({ fuel, onFuelChange, onOtherFuel, ...picker }) {
  return (
    <Box
      component="section"
      aria-labelledby="fuel-welcome-heading"
      sx={{ display: "grid", gap: 6, alignItems: "center", gridTemplateColumns: { xs: "1fr", md: "minmax(0, 560px) 1fr" } }}
    >
      <Stack spacing={3}>
        <Box>
          <Typography variant="h1" component="h2" id="fuel-welcome-heading" sx={{ fontSize: { xs: "1.5rem", sm: "1.75rem" }, lineHeight: 1.2, textWrap: "balance" }}>
            {t("fuel.welcome.title")}
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            {t("fuel.welcome.body")}
          </Typography>
        </Box>

        <Box>
          <Typography variant="h3" component="h3" id="welcome-fuel" sx={{ mb: 1 }}>
            {t("fuel.welcome.fuel")}
          </Typography>
          <ToggleButtonGroup
            exclusive
            fullWidth
            aria-labelledby="welcome-fuel"
            value={MAIN_FUELS.includes(fuel) ? fuel : OTHER}
            onChange={(_, value) => {
              if (value === OTHER || (value === null && !MAIN_FUELS.includes(fuel))) onOtherFuel();
              else if (value) onFuelChange(value);
            }}
            sx={{ "& .MuiToggleButton-root": { minHeight: 48, px: 1, lineHeight: 1.2 } }}
          >
            {MAIN_FUELS.map((key) => (
              <ToggleButton key={key} value={key}>
                {FUELS[key].label}
              </ToggleButton>
            ))}
            <ToggleButton value={OTHER}>
              {MAIN_FUELS.includes(fuel) ? t("fuel.welcome.otherFuel") : FUELS[fuel].label}
            </ToggleButton>
          </ToggleButtonGroup>
        </Box>

        <Box>
          <Typography variant="h3" component="h3" sx={{ mb: 1 }}>
            {t("fuel.welcome.place")}
          </Typography>
          <PlacePicker {...picker} />
        </Box>
      </Stack>

      <Box sx={{ display: { xs: "none", md: "grid" }, placeItems: "center" }}>
        <BoltMascot pose="pointing" size={180} />
      </Box>
    </Box>
  );
}

export default FuelWelcome;
