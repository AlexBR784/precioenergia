/* eslint-disable react/prop-types */
import { Box, Typography } from "@mui/material";

import { StateRow } from "../../components/StateRow";
import { useTomorrowForecast } from "../../hooks/useTomorrowForecast";
import { headline } from "../../theme/sx";
import { formatRangeLabel } from "./cheapRanges";
import { t } from "../../i18n";

/** Por debajo de un 5 %, "parecida a hoy": una diferencia así no cambia ninguna decisión. */
const SIMILAR = 5;

/**
 * "Mañana" antes de que salga el PVPC: cómo pinta y sus mejores y peores horas.
 *
 * Se calcula con el precio del mercado mayorista, que REE publica hacia mediodía
 * (el PVPC llega sobre las 20:15). Solo se dice en relativo —más barata, más
 * cara, qué horas— porque no es el precio que se va a pagar. Si aún no hay
 * avance, se pinta `fallback` (el aviso de "todavía no hay precios").
 */
export function TomorrowPreview({ fallback = null }) {
  const { loading, forecast } = useTomorrowForecast();
  if (loading) return null;
  if (!forecast?.available) return fallback;

  const { changePct, cheapest, priciest } = forecast;
  const similar = Math.abs(changePct) < SIMILAR;

  return (
    <Box component="section" aria-labelledby="tomorrow-heading">
      <Typography component="h2" id="tomorrow-heading" className="tabular" sx={{ ...headline, maxWidth: "13em", textWrap: "balance" }}>
        {similar
          ? t("prices.tomorrow.similar")
          : t("prices.tomorrow.change", { percent: Math.round(Math.abs(changePct)), cheaper: changePct < 0 })}
      </Typography>

      <Box component="dl" sx={{ m: 0, mt: 3, maxWidth: { sm: 400 } }}>
        {cheapest && (
          <StateRow state="cheap" label={t("prices.tomorrow.best")}>
            {formatRangeLabel(cheapest)}
          </StateRow>
        )}
        {priciest && (
          <StateRow state="dear" label={t("prices.tomorrow.avoid")}>
            {formatRangeLabel(priciest)}
          </StateRow>
        )}
      </Box>

      <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5, maxWidth: "65ch", textWrap: "pretty" }}>
        {t("prices.tomorrow.note")}
      </Typography>
    </Box>
  );
}

export default TomorrowPreview;
