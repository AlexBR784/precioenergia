/* eslint-disable react/prop-types */
import { useMemo } from "react";
import { Box, Typography } from "@mui/material";

import NumberField from "../../components/NumberField";
import { useEnergyPrefs } from "../../hooks/useEnergyPrefs";
import { findRanges, formatRangeLabel } from "../prices/cheapRanges";
import { t } from "../../i18n";
import { formatMoney, formatNumber } from "../../i18n/format";

/** Consumo de un eléctrico medio (kWh/100 km) y horas de carga en casa. */
const EV_KWH_100 = 15;
const EV_CHARGE_HOURS = 4;

/**
 * "¿Cuánto cuesta un viaje?": el precio por litro dice poco; lo que se
 * entiende es "ir a Valencia me cuesta 32 €". Con los precios de la luz de
 * hoy, compara con un coche eléctrico cargado en casa en las horas baratas:
 * une las dos mitades de la app.
 */
export function TripCost({ pick, average, consumption, tripKm, onPrefsChange, energyCost }) {
  const { prefs } = useEnergyPrefs();
  const liters = (tripKm * consumption) / 100;

  const ev = useMemo(() => {
    if (!energyCost?.length) return null;
    const best = findRanges(energyCost, { hours: EV_CHARGE_HOURS, topN: 1 }).best[0];
    return best ? { cost: (((tripKm * EV_KWH_100) / 100) * best.avgPrice) / 1000, range: best } : null;
  }, [energyCost, tripKm]);

  const rows = [
    { label: t("fuel.trip.cheapest", { brand: pick.brand }), cost: liters * pick.price },
    { label: t("fuel.trip.average"), cost: liters * average },
    ...(ev ? [{ label: t("fuel.trip.electric"), cost: ev.cost }] : []),
  ];

  return (
    <Box component="section" aria-labelledby="trip-heading">
      <Typography variant="h2" component="h2" id="trip-heading">
        {t("fuel.trip.title")}
      </Typography>

      <NumberField
        label={t("fuel.trip.km")}
        unit="km"
        value={tripKm}
        max={5000}
        onChange={(value) => value && onPrefsChange({ tripKm: value })}
        sx={{ mt: 2, width: 180 }}
      />

      <Box component="dl" className="tabular" sx={{ m: 0, mt: 2 }}>
        {rows.map(({ label, cost }) => (
          <Box key={label} sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 2, py: 1, borderTop: 1, borderColor: "divider" }}>
            <Typography component="dt">{label}</Typography>
            <Typography component="dd" sx={{ m: 0, fontWeight: 600, whiteSpace: "nowrap" }}>
              {formatMoney(cost, 2)}
            </Typography>
          </Box>
        ))}
      </Box>

      <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 0.5 }}>
        {t("fuel.trip.note", {
          consumption: formatNumber(consumption),
          liters: formatNumber(liters, { maximumFractionDigits: 1 }),
        })}{" "}
        {ev &&
          t(prefs.withTaxes ? "fuel.trip.evNote" : "fuel.trip.evNoteNoTaxes", {
            kwh100: EV_KWH_100,
            hours: EV_CHARGE_HOURS,
            range: formatRangeLabel(ev.range),
          })}
      </Typography>
    </Box>
  );
}

export default TripCost;
