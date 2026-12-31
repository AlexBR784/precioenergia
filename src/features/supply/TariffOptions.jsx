/* eslint-disable react/prop-types */
import { Box, ButtonBase, Typography } from "@mui/material";
import RadioButtonCheckedIcon from "@mui/icons-material/RadioButtonChecked";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";

import { TARIFF_OPTIONS } from "./supplyData";
import { t } from "../../i18n";
import { rich } from "../../i18n/rich";

/** Las tres tarifas, cada una con su explicación a la vista. `value`, la que se ha dicho, o `null`. */
export function TariffOptions({ value, onChange }) {
  return (
    <Box
      role="radiogroup"
      aria-label={t("supply.tariffGroup")}
      sx={{ display: "grid", gap: 1, gridTemplateColumns: { xs: "1fr", sm: "repeat(3, minmax(0, 1fr))" } }}
    >
      {TARIFF_OPTIONS.map((option) => {
        const checked = option.value === value;
        const Icon = checked ? RadioButtonCheckedIcon : RadioButtonUncheckedIcon;
        return (
          <ButtonBase
            key={option.value}
            role="radio"
            aria-checked={checked}
            onClick={() => onChange(option.value)}
            sx={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "flex-start",
              gap: 1.25,
              p: 1.5,
              textAlign: "left",
              borderRadius: 2,
              border: 1,
              borderColor: checked ? "text.primary" : "divider",
              "&:hover": { borderColor: checked ? "text.primary" : "text.secondary" },
            }}
          >
            <Icon sx={{ fontSize: 20, mt: "1px", color: checked ? "text.primary" : "text.secondary" }} aria-hidden="true" />
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {option.title}
              </Typography>
              <Typography variant="caption" color="text.secondary" component="p">
                {option.body}
              </Typography>
            </Box>
          </ButtonBase>
        );
      })}
    </Box>
  );
}

/** Cómo saber qué tarifa se tiene, mirando la factura. */
export function TariffHelp() {
  return (
    <Typography variant="body2" color="text.secondary" component="p">
      {rich(t("supply.help", { strong: (text) => <strong>{text}</strong> }))}
    </Typography>
  );
}
