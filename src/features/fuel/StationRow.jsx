/* eslint-disable react/prop-types */
import { useId } from "react";
import { Box, ButtonBase, IconButton, Tooltip, Typography } from "@mui/material";
import DirectionsIcon from "@mui/icons-material/DirectionsOutlined";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import StarIcon from "@mui/icons-material/Star";

import { directionsUrl, formatDistance, formatStatus, LITER_UNITS } from "./fuelFormat";
import LiterPrice from "./LiterPrice";
import StationDetails from "./StationDetails";
import { t } from "../../i18n";
import { formatMoney } from "../../i18n/format";

/** Las mismas columnas en la cabecera y en cada fila: precio, gasolinera, total y ruta. */
const rowGrid = {
  display: "grid",
  gridTemplateColumns: { xs: "48px minmax(0, 1fr) 72px 40px", sm: "60px minmax(0, 1fr) 104px 44px" },
  columnGap: { xs: 1, sm: 1.5 },
};

const visuallyHidden = {
  position: "absolute",
  width: "1px",
  height: "1px",
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
};

/**
 * Una gasolinera. Arriba, lo que decide: precio, marca, lo que cuesta llenar
 * (con el viaje) y la ruta. Debajo, a cuánto está y si está abierta. El resto
 * se abre tocando la fila.
 */
export function StationRow({ station, fuel, liters, expanded, onToggle, favorite, onToggleFavorite }) {
  const detailsId = useId();
  const closed = station.status?.state === "closed";
  const facts = [
    station.distanceKm != null ? t("fuel.best.away", { distance: formatDistance(station.distanceKm) }) : null,
    formatStatus(station.status),
    station.listPrice != null ? t("fuel.list.discounted") : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Box
      component="li"
      data-station={station.id}
      // Al traerla a la vista, que no quede bajo la cabecera ni la barra de abajo.
      sx={{ scrollMargin: "72px 0 88px", borderTop: 1, borderColor: "divider", color: closed ? "text.secondary" : "text.primary" }}
    >
      <Box
        // Toda la fila abre los datos; con teclado y lector, el botón de la marca.
        onClick={(event) => !event.target.closest("a, button") && onToggle(station.id)}
        sx={{ ...rowGrid, py: 1.25, alignItems: "baseline", cursor: "pointer", "&:hover": { bgcolor: "action.hover" } }}
      >
        <Box>
          <LiterPrice price={station.price} sx={{ fontSize: "1.125rem", fontWeight: 700 }} />
          <Box component="span" sx={visuallyHidden}>
            {LITER_UNITS}
          </Box>
        </Box>

        <Box sx={{ minWidth: 0 }}>
          <ButtonBase
            onClick={() => onToggle(station.id)}
            aria-expanded={expanded}
            aria-controls={detailsId}
            aria-label={t("fuel.list.detailsAria", { brand: station.brand, address: station.address })}
            sx={{ maxWidth: "100%", font: "inherit", fontWeight: 600, textAlign: "left", justifyContent: "flex-start", verticalAlign: "baseline" }}
          >
            {favorite && <StarIcon sx={{ fontSize: 16, mr: 0.5, color: "secondary.main", flexShrink: 0 }} aria-hidden="true" />}
            <Box component="span" sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {station.brand}
            </Box>
            <ExpandMoreIcon
              sx={{ fontSize: 18, ml: 0.25, color: "text.secondary", flexShrink: 0, transform: expanded ? "rotate(180deg)" : "none" }}
              aria-hidden="true"
            />
          </ButtonBase>
        </Box>

        <Typography component="span" className="tabular" sx={{ textAlign: "right", whiteSpace: "nowrap", fontWeight: 600 }}>
          {formatMoney(station.total, 2)}
        </Typography>

        <Box sx={{ alignSelf: "start", justifySelf: "end", my: "-7px" }}>
          <Tooltip title={t("fuel.list.directions")}>
            <IconButton
              component="a"
              href={directionsUrl(station)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t("fuel.list.directionsAria", { brand: station.brand, address: station.address, locality: station.locality })}
              sx={{ color: "primary.main" }}
            >
              <DirectionsIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>

        <Box sx={{ gridColumn: "2 / 4", minWidth: 0 }}>
          {facts && (
            <Typography variant="body2" sx={{ "&::first-letter": { textTransform: "uppercase" } }}>
              {facts}
            </Typography>
          )}
          <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: "anywhere" }}>
            {station.address}, {station.locality}
          </Typography>
        </Box>
      </Box>

      <Box id={detailsId} hidden={!expanded} sx={{ pl: { xs: 0, sm: "72px" }, pr: { sm: "56px" }, pt: 0.5, pb: 1.5 }}>
        {expanded && (
          <StationDetails station={station} fuel={fuel} liters={liters} favorite={favorite} onToggleFavorite={onToggleFavorite} />
        )}
      </Box>
    </Box>
  );
}

/** Cabecera de columnas. Los lectores de pantalla ya oyen cada dato con su nombre. */
export function StationRowsHeader({ liters, nearby }) {
  return (
    <Box aria-hidden="true" sx={{ ...rowGrid, alignItems: "end", pb: 1, typography: "caption", lineHeight: 1.25, color: "text.secondary" }}>
      <Box>{t("fuel.list.colPrice")}</Box>
      <Box>{t("fuel.list.colStation")}</Box>
      <Box sx={{ textAlign: "right" }}>{t(nearby ? "fuel.list.colTotal" : "fuel.list.colFill", { liters })}</Box>
    </Box>
  );
}

export default StationRow;
