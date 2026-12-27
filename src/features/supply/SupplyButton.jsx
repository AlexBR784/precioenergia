/* eslint-disable react/prop-types */
import { useState } from "react";
import { Box, ButtonBase, Typography } from "@mui/material";
import TuneIcon from "@mui/icons-material/TuneOutlined";

import { REGIONS } from "../../data/spain";
import { useEnergyPrefs } from "../../hooks/useEnergyPrefs";
import SupplyDialog from "./SupplyDialog";
import { tariffLabel } from "./supplyData";
import { t } from "../../i18n";
import Hint from "../../guide/Hint";

/**
 * Acceso a "Mi suministro", con lo elegido a la vista ("PVPC · con impuestos").
 *
 * `bar`: en la barra de arriba de Precios y Consejos basta con el nombre (en el
 * móvil, el icono), porque junto al precio ya se dice si lleva impuestos.
 *
 * `hint`: enseñar aquí las pistas de los impuestos y de "Mi suministro" (solo
 * en Precios, que es donde se ve primero), si aún no se ha tocado lo que explican.
 */
export function SupplyButton({ bar = false, hint = false }) {
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState(null);
  const { prefs, region } = useEnergyPrefs();

  const summary = [
    tariffLabel(prefs.tariff),
    prefs.withTaxes ? t("supply.withTaxes") : t("supply.withoutTaxes"),
    region !== "peninsula" ? REGIONS[region].label : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const button = { ref: setAnchor, onClick: () => setOpen(true), "aria-haspopup": "dialog" };

  return (
    <>
      {bar ? (
        <ButtonBase
          {...button}
          aria-label={`${t("supply.button")}: ${summary}`}
          title={t("supply.button")}
          sx={{
            gap: 1,
            minWidth: 44,
            minHeight: 44,
            flexShrink: 0,
            justifyContent: "flex-end",
            fontFamily: "inherit",
            fontSize: "1rem",
            color: "text.secondary",
            "&:hover": { color: "text.primary" },
          }}
        >
          <TuneIcon sx={{ fontSize: 20 }} aria-hidden="true" />
          <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
            {t("supply.button")}
          </Box>
        </ButtonBase>
      ) : (
        <ButtonBase
          {...button}
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            minHeight: 44,
            px: 1.5,
            borderRadius: 999,
            border: 1,
            borderColor: "divider",
            textAlign: "left",
            "&:hover": { borderColor: "text.secondary" },
          }}
        >
          <TuneIcon fontSize="small" sx={{ color: "text.secondary" }} aria-hidden="true" />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: 600, lineHeight: 1.2 }}>
              {t("supply.button")}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap component="p" sx={{ lineHeight: 1.2 }}>
              {summary}
            </Typography>
          </Box>
        </ButtonBase>
      )}
      <SupplyDialog open={open} onClose={() => setOpen(false)} />
      {/* Quien ya usaba la web ve subir todas las cifras: se le dice por qué. */}
      <Hint id="taxes" anchor={anchor} enabled={hint && !prefs.taxesChosen} />
      <Hint id="supply" anchor={anchor} enabled={hint && !prefs.tariff && !prefs.region && !prefs.taxesChosen} />
    </>
  );
}

export default SupplyButton;
