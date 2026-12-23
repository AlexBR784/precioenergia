/* eslint-disable react/prop-types */
import { Box, Button, Typography } from "@mui/material";
import StarIcon from "@mui/icons-material/Star";
import StarBorderIcon from "@mui/icons-material/StarBorder";

import { FUELS } from "./fuelData";
import { formatDistance, formatLiterPrice, LITER_UNITS } from "./fuelFormat";
import { t } from "../../i18n";
import { formatMoney, formatNumber } from "../../i18n/format";

const euros = (amount) => formatMoney(amount, 2);

/** Filas "concepto … cifra" alineadas. */
function Figures({ rows }) {
  return (
    <Box component="dl" className="tabular" sx={{ m: 0, display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", columnGap: 2, rowGap: 0.5 }}>
      {rows.map(({ label, value, strong }) => (
        <Box key={label} sx={{ display: "contents", fontWeight: strong ? 700 : 400 }}>
          <Typography component="dt" variant="body2" color={strong ? "text.primary" : "text.secondary"} sx={{ fontWeight: "inherit" }}>
            {label}
          </Typography>
          <Typography component="dd" variant="body2" sx={{ m: 0, textAlign: "right", fontWeight: "inherit" }}>
            {value}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

/**
 * Lo que no cabe en la fila: de dónde sale el total, el horario completo, los
 * otros combustibles que vende y guardar la gasolinera.
 */
export function StationDetails({ station, fuel, liters, favorite, onToggleFavorite }) {
  const costs = [
    { label: t("fuel.details.fill", { liters: formatNumber(liters) }), value: euros(station.fill) },
    ...(station.distanceKm != null
      ? [
          { label: t("fuel.details.trip", { km: formatDistance(station.distanceKm * 2) }), value: euros(station.trip) },
          { label: t("fuel.details.total"), value: euros(station.total), strong: true },
        ]
      : []),
    ...(station.listPrice != null
      ? [{ label: t("fuel.details.pump"), value: `${formatLiterPrice(station.listPrice)} ${LITER_UNITS}` }]
      : []),
  ];
  const others = [
    ...Object.keys(FUELS)
      .filter((key) => key !== fuel && station.prices[key] != null)
      .map((key) => ({ label: FUELS[key].label, value: `${formatLiterPrice(station.prices[key])} ${LITER_UNITS}` })),
    ...(station.adblue != null
      ? [{ label: "AdBlue", value: `${formatLiterPrice(station.adblue)} ${LITER_UNITS}` }]
      : []),
  ];

  return (
    <Box>
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: others.length ? "repeat(2, minmax(0, 1fr))" : "1fr" }, columnGap: 4 }}>
        <Figures rows={costs} />
        {others.length > 0 && (
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
              {t("fuel.details.others")}
            </Typography>
            <Figures rows={others} />
          </Box>
        )}
      </Box>
      {station.schedule && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          {t("fuel.details.schedule")}: {station.schedule}
        </Typography>
      )}
      <Button
        onClick={() => onToggleFavorite(station.id)}
        startIcon={favorite ? <StarIcon /> : <StarBorderIcon />}
        sx={{ mt: 1, ml: -1, minHeight: 44 }}
      >
        {t(favorite ? "fuel.details.saved" : "fuel.details.save")}
      </Button>
    </Box>
  );
}

export default StationDetails;
