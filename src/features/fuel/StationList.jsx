/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";
import { Box, Button, IconButton, Link, Stack, Typography } from "@mui/material";
import StarIcon from "@mui/icons-material/Star";
import StarBorderIcon from "@mui/icons-material/StarBorder";

import { formatEuros } from "../prices/priceFormat";
import { fillCost, isOpenNow } from "./fuelData";
import { directionsUrl, formatDistance, formatLiterPrice } from "./fuelFormat";
import LiterPrice from "./LiterPrice";
import { t } from "../../i18n";
import { formatMoney, formatNumber } from "../../i18n/format";

const PAGE_SIZE = 10;

/** "L-D: 24H" es casi la mitad de las gasolineras: se abrevia. */
const shortSchedule = (schedule) => (/^L-D:\s*24\s*H$/i.test(schedule) ? "24 h" : schedule);

const cellSx = {
  py: 1.25,
  px: { xs: 0.75, sm: 1 },
  borderTop: 1,
  borderColor: "divider",
  verticalAlign: "baseline",
  "&:first-of-type": { pl: 0 },
  "&:last-of-type": { pr: 0 },
};

const headSx = {
  ...cellSx,
  pt: 0,
  pb: 1,
  borderTop: 0,
  typography: "caption",
  color: "text.secondary",
  fontWeight: 400,
  textAlign: "left",
};

function StationRow({ station, min, liters, open, showDistance, favorite, onToggleFavorite }) {
  const closed = open === false;
  const isCheapest = station.price - min < 0.0005;
  const extra = fillCost(station.price, liters) - fillCost(min, liters);
  const distance = showDistance && station.distanceKm != null ? formatDistance(station.distanceKm) : null;
  const canNavigate = station.lat != null && station.lon != null;

  const meta = [
    `${station.address}, ${station.locality}`,
    closed ? t("fuel.list.closedNow") : null,
    station.schedule ? shortSchedule(station.schedule) : null,
    station.listPrice != null ? t("fuel.list.discounted", { price: formatLiterPrice(station.listPrice) }) : null,
  ].filter(Boolean);

  return (
    <Box component="tr" sx={{ color: closed ? "text.secondary" : "text.primary" }}>
      <Box component="td" sx={{ ...cellSx, textAlign: "right" }}>
        <LiterPrice price={station.price} sx={{ fontSize: "1.125rem", fontWeight: 700 }} />
      </Box>

      <Box component="td" sx={{ ...cellSx, minWidth: 0 }}>
        {canNavigate ? (
          <Link
            href={directionsUrl(station)}
            target="_blank"
            rel="noopener noreferrer"
            color="inherit"
            underline="hover"
            aria-label={t("fuel.list.directionsAria", { brand: station.brand, address: station.address, locality: station.locality })}
            sx={{ fontWeight: 600 }}
          >
            {station.brand}
          </Link>
        ) : (
          <Box component="span" sx={{ fontWeight: 600 }}>
            {station.brand}
          </Box>
        )}
        <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: "anywhere" }}>
          {meta.join(" · ")}
          {/* En móvil no hay columna de distancia: va con el resto de datos. */}
          {distance && (
            <Box component="span" sx={{ display: { md: "none" } }}>
              {" · "}
              {distance}
            </Box>
          )}
        </Typography>
      </Box>

      <Box component="td" className="tabular" sx={{ ...cellSx, textAlign: "right", whiteSpace: "nowrap" }}>
        {isCheapest ? formatEuros(fillCost(station.price, liters)) : `+${formatMoney(extra, 2)}`}
      </Box>

      {showDistance && (
        <Box
          component="td"
          className="tabular"
          sx={{ ...cellSx, textAlign: "right", whiteSpace: "nowrap", color: "text.secondary", display: { xs: "none", md: "table-cell" } }}
        >
          {distance}
        </Box>
      )}

      {onToggleFavorite && (
        <Box component="td" sx={{ ...cellSx, width: 36, verticalAlign: "middle" }}>
          <IconButton
            size="small"
            onClick={() => onToggleFavorite(station.id)}
            aria-pressed={favorite}
            aria-label={t(favorite ? "fuel.list.unsave" : "fuel.list.save", { brand: station.brand })}
            sx={{ color: favorite ? "secondary.main" : "text.disabled" }}
          >
            {favorite ? <StarIcon sx={{ fontSize: 18 }} /> : <StarBorderIcon sx={{ fontSize: 18 }} />}
          </IconButton>
        </Box>
      )}
    </Box>
  );
}

/**
 * Ranking de gasolineras como una tabla de verdad, la misma en móvil y en
 * escritorio: precio, gasolinera, cuánto cuesta llenar y, en "Cerca de mí",
 * la distancia.
 *
 * La columna de llenar da el coste completo en la más barata y, en las demás,
 * cuánto más se paga por depósito. Es la cifra que decide ("+0,30 €"), más
 * que "+0,006 €/L". Las cerradas ahora se ven en gris, sin puntos de color, y
 * el nombre de la gasolinera lleva a la ruta en el mapa.
 */
export function StationList({ stations, stats, liters, showDistance, now, resetKey, favorites = [], onToggleFavorite }) {
  const [visible, setVisible] = useState(PAGE_SIZE);

  // Al cambiar de combustible, zona o filtro se vuelve al principio del ranking.
  useEffect(() => setVisible(PAGE_SIZE), [resetKey]);

  return (
    <Box component="section" aria-labelledby="ranking-heading" sx={{ pt: 3, borderTop: 1, borderColor: "divider" }}>
      <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ pb: 2 }}>
        <Typography variant="h2" component="h2" id="ranking-heading">
          {t("fuel.list.title")}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {t("fuel.list.count", { shown: Math.min(visible, stations.length), total: stations.length })}
        </Typography>
      </Stack>

      <Box component="table" sx={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <Box component="th" scope="col" sx={{ ...headSx, textAlign: "right", width: { xs: 64, sm: 84 } }}>
              {t("fuel.list.colPrice")}
            </Box>
            <Box component="th" scope="col" sx={headSx}>
              {t("fuel.list.colStation")}
            </Box>
            <Box component="th" scope="col" sx={{ ...headSx, textAlign: "right", width: { xs: 76, sm: 100 } }}>
              {t("fuel.list.colFill", { liters: formatNumber(liters) })}
            </Box>
            {showDistance && (
              <Box
                component="th"
                scope="col"
                sx={{ ...headSx, textAlign: "right", width: 88, display: { xs: "none", md: "table-cell" } }}
              >
                {t("fuel.list.colDistance")}
              </Box>
            )}
            {onToggleFavorite && (
              <Box component="th" scope="col" sx={{ ...headSx, width: 36 }}>
                <Box component="span" sx={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
                  {t("fuel.list.colSave")}
                </Box>
              </Box>
            )}
          </tr>
        </thead>
        <tbody>
          {stations.slice(0, visible).map((station) => (
            <StationRow
              key={station.id}
              station={station}
              min={stats.cheapest.price}
              liters={liters}
              open={isOpenNow(station.schedule, now)}
              showDistance={showDistance}
              favorite={favorites.includes(station.id)}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </tbody>
      </Box>

      {visible < stations.length && (
        <Box sx={{ textAlign: "center", py: 1.5, borderTop: 1, borderColor: "divider" }}>
          <Button onClick={() => setVisible((count) => count + PAGE_SIZE)} sx={{ minHeight: 44 }}>
            {t("fuel.list.more", { count: Math.min(PAGE_SIZE, stations.length - visible) })}
          </Button>
        </Box>
      )}
    </Box>
  );
}

export default StationList;
