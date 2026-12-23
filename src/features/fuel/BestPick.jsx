/* eslint-disable react/prop-types */
import { Box, Button, Link, Stack, Typography } from "@mui/material";
import DirectionsIcon from "@mui/icons-material/DirectionsOutlined";
import StarIcon from "@mui/icons-material/Star";
import StarBorderIcon from "@mui/icons-material/StarBorder";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingFlatIcon from "@mui/icons-material/TrendingFlat";

import { directionsUrl, formatDistance, formatStatus, LITER_UNITS } from "./fuelFormat";
import LiterPrice from "./LiterPrice";
import { t } from "../../i18n";
import { formatMoney, formatNumber } from "../../i18n/format";
import { rich } from "../../i18n/rich";

const TREND_ICONS = { down: TrendingDownIcon, downPeak: TrendingDownIcon, up: TrendingUpIcon, flat: TrendingFlatIcon };

/** Por debajo de esto, la diferencia no merece cambiar de gasolinera. */
const WORTH_IT_EUROS = 0.5;

const euros = (amount) => formatMoney(amount, 2);

/** Con qué se compara la recomendada, en una frase. */
const comparison = ({ type, station, saving }) => {
  const params = {
    saving: euros(saving),
    brand: station?.brand,
    distance: formatDistance(station?.distanceKm),
  };
  if (type === "isNearest") return t("fuel.best.isNearest");
  if (saving < 0.01) return null;
  if (type === "nearest" && saving < WORTH_IT_EUROS) return t("fuel.best.nearestSame", params);
  return t(`fuel.best.${type}`, params);
};

/**
 * La respuesta de la pestaña: a qué gasolinera ir, qué cuesta y qué se ahorra.
 *
 * El precio va en un cartel como el de la entrada de una gasolinera (el
 * combustible y la cifra grande con la milésima en alto): es lo primero que se
 * reconoce de una gasolinera. Es el único bloque de color de la pestaña; en el
 * mapa los precios llevan el mismo cartel en pequeño.
 */
export function BestPick({ pick, versus, fuelLabel, liters, favorite, onToggleFavorite, advice, onSeeTrend, onSetPlace }) {
  const nearby = pick.distanceKm != null;
  const status = formatStatus(pick.status);
  const where = [nearby ? t("fuel.best.away", { distance: formatDistance(pick.distanceKm) }) : null, status]
    .filter(Boolean)
    .join(", ");
  const versusText = comparison(versus);
  const TrendIcon = TREND_ICONS[advice];

  return (
    <Box component="section" aria-labelledby="best-pick-heading">
      <Stack direction="row" spacing={{ xs: 2, sm: 2.5 }} alignItems="stretch">
        <Stack
          justifyContent="center"
          sx={{ bgcolor: "sign.bg", color: "sign.text", borderRadius: "8px", px: { xs: 1.5, sm: 2 }, py: 1.5, flexShrink: 0, minWidth: { xs: 124, sm: 156 } }}
        >
          <Typography component="p" sx={{ fontSize: { xs: "0.8125rem", sm: "0.875rem" }, fontWeight: 600, lineHeight: 1.2, maxWidth: 140 }}>
            {fuelLabel}
          </Typography>
          <LiterPrice price={pick.price} sx={{ color: "sign.price", fontSize: { xs: "2.25rem", sm: "2.75rem" }, fontWeight: 700, lineHeight: 1.15, letterSpacing: "-0.02em" }} />
          <Typography component="span" sx={{ fontSize: "0.75rem", opacity: 0.8, lineHeight: 1.3, maxWidth: 140 }}>
            {LITER_UNITS}
            {pick.listPrice != null && `, ${t("fuel.list.discounted")}`}
          </Typography>
        </Stack>

        <Box sx={{ minWidth: 0, alignSelf: "center" }}>
          <Typography variant="h2" component="h2" id="best-pick-heading" sx={{ fontSize: { xs: "1.25rem", sm: "1.5rem" }, lineHeight: 1.2, textWrap: "balance" }}>
            {t(nearby ? "fuel.best.title" : "fuel.best.titleArea", { brand: pick.brand })}
          </Typography>
          {where && (
            <Typography sx={{ mt: 0.75, "&::first-letter": { textTransform: "uppercase" } }}>{where}</Typography>
          )}
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25, overflowWrap: "anywhere" }}>
            {pick.address}, {pick.locality}
          </Typography>
        </Box>
      </Stack>

      <Typography className="tabular" sx={{ mt: 2, maxWidth: "62ch" }}>
        {rich(
          t(nearby ? "fuel.best.totalTrip" : "fuel.best.totalFill", {
            liters: formatNumber(liters),
            total: (
              <Box component="strong" sx={{ fontWeight: 700 }}>
                {euros(pick.total)}
              </Box>
            ),
          })
        )}
        {". "}
        {versusText}
      </Typography>
      {!nearby && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
          {t("fuel.best.noTrip")}{" "}
          <Link component="button" variant="body2" onClick={onSetPlace} sx={{ verticalAlign: "baseline", textAlign: "left", fontWeight: 600 }}>
            {t("fuel.best.setPlace")}
          </Link>
        </Typography>
      )}

      <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
        <Button
          variant="contained"
          component="a"
          href={directionsUrl(pick)}
          target="_blank"
          rel="noopener noreferrer"
          startIcon={<DirectionsIcon />}
          sx={{ minHeight: 44, flex: { xs: 1, sm: "none" } }}
        >
          {t("fuel.list.directions")}
        </Button>
        <Button
          variant="outlined"
          onClick={() => onToggleFavorite(pick.id)}
          aria-pressed={favorite}
          startIcon={favorite ? <StarIcon /> : <StarBorderIcon />}
          sx={{ minHeight: 44, flex: { xs: 1, sm: "none" }, borderColor: "divider" }}
        >
          {t(favorite ? "fuel.best.saved" : "fuel.best.save")}
        </Button>
      </Stack>

      {TrendIcon && (
        <Stack direction="row" spacing={1} sx={{ mt: 2.5 }}>
          <TrendIcon fontSize="small" sx={{ color: "text.secondary", mt: "1px" }} aria-hidden="true" />
          <Typography variant="body2">
            {t(`fuel.best.trend.${advice}`)}{" "}
            <Link component="button" variant="body2" onClick={onSeeTrend} sx={{ verticalAlign: "baseline", fontWeight: 600 }}>
              {t("fuel.best.trendMore")}
            </Link>
          </Typography>
        </Stack>
      )}
    </Box>
  );
}

export default BestPick;
