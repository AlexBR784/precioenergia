/* eslint-disable react/prop-types */
import { Box, Typography } from "@mui/material";

import { formatEuros } from "../prices/priceFormat";
import { fillCost } from "./fuelData";
import { formatDistance, formatLiterPrice, LITER_UNITS } from "./fuelFormat";
import LiterPrice from "./LiterPrice";
import { t } from "../../i18n";
import { formatNumber } from "../../i18n/format";
import { rich } from "../../i18n/rich";

/**
 * Cabecera de la pestaña: la respuesta en una frase (dónde está el combustible
 * más barato y a cuánto) y lo que cuesta llenar allí frente al precio medio.
 *
 * Antes era una cifra grande con el ahorro contando desde cero y una escala
 * con una marca por gasolinera. Las dos cosas adornaban más que informaban:
 * la escala no ayudaba a decidir y repetía el mínimo, la media y el máximo.
 * El reparto de precios se ve ya en la tabla de debajo.
 */
export function FuelHero({ fuelLabel, scopeLabel, stats, liters }) {
  const { cheapest, average, count } = stats;
  const cost = fillCost(cheapest.price, liters);
  const saving = fillCost(average, liters) - cost;

  const around = [
    cheapest.locality,
    cheapest.distanceKm != null ? t("fuel.hero.distance", { distance: formatDistance(cheapest.distanceKm) }) : null,
  ].filter(Boolean);
  const place = around.length ? `${cheapest.address} (${around.join(", ")})` : cheapest.address;

  const fill = {
    liters: formatNumber(liters),
    cost: formatEuros(cost),
    saving: formatEuros(saving),
    average: `${formatLiterPrice(average)} ${LITER_UNITS}`,
  };

  return (
    <Box component="section" aria-labelledby="fuel-hero-heading">
      <Typography color="text.secondary">
        {t("fuel.hero.meta", { fuel: fuelLabel, scope: scopeLabel, count: formatNumber(count) })}
      </Typography>

      <Typography
        variant="h2"
        component="h2"
        id="fuel-hero-heading"
        sx={{ mt: 0.5, fontSize: { xs: "1.25rem", sm: "1.5rem" }, fontWeight: 400, lineHeight: 1.35 }}
      >
        {rich(
          t("fuel.hero.cheapest", {
            brand: (
              <Box component="span" sx={{ fontWeight: 700 }}>
                {cheapest.brand}
              </Box>
            ),
            place,
            price: <LiterPrice price={cheapest.price} units sx={{ fontWeight: 700 }} />,
          })
        )}
      </Typography>

      <Typography color="text.secondary" className="tabular" sx={{ mt: 1 }}>
        {saving >= 0.01 ? t("fuel.hero.fillSaving", fill) : t("fuel.hero.fill", fill)}
      </Typography>
    </Box>
  );
}

export default FuelHero;
