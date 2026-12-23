/* eslint-disable react/prop-types */
import { Box, Button, MenuItem, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import ListIcon from "@mui/icons-material/FormatListBulleted";
import MapIcon from "@mui/icons-material/MapOutlined";

import { SORTS, VIEWS } from "./fuelData";
import StationRow, { StationRowsHeader } from "./StationRow";
import { RADIUS_OPTIONS } from "../../hooks/useFuelPrefs";
import { t } from "../../i18n";
import { formatNumber } from "../../i18n/format";

const SORT_OPTIONS = [
  [SORTS.VALUE, "sortValue"],
  [SORTS.PRICE, "sortPrice"],
  [SORTS.DISTANCE, "sortDistance"],
];

const groupSx = { "& .MuiToggleButton-root": { minHeight: 44, px: { xs: 1, sm: 1.75 }, lineHeight: 1.2 } };

/** Título, orden y filtros. Lo que se cambia a menudo, a la vista y a un toque. */
export function StationToolbar({ place, radiusKm, onRadiusChange, view, onViewChange, sort, onSortChange, onlyOpen, onOnlyOpenChange, brands, brand, onBrandChange }) {
  const nearby = place.type !== "province";

  return (
    <Stack spacing={1.5} sx={{ pb: 2 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
        <Typography variant="h2" component="h2" id="stations-heading">
          {t("fuel.list.title")}
        </Typography>
        {/* En escritorio el mapa ya está al lado. */}
        <ToggleButtonGroup
          exclusive
          aria-label={t("fuel.list.view")}
          value={view}
          onChange={(_, value) => value && onViewChange(value)}
          sx={{ ...groupSx, display: { md: "none" }, flexShrink: 0 }}
        >
          <ToggleButton value={VIEWS.LIST} aria-label={t("fuel.list.asList")}>
            <ListIcon fontSize="small" />
          </ToggleButton>
          <ToggleButton value={VIEWS.MAP}>
            <MapIcon fontSize="small" sx={{ mr: 0.75 }} aria-hidden="true" />
            {t("fuel.list.asMap")}
          </ToggleButton>
        </ToggleButtonGroup>
      </Stack>

      {nearby && (
        <ToggleButtonGroup
          exclusive
          fullWidth
          aria-label={t("fuel.list.sortBy")}
          value={sort}
          onChange={(_, value) => value && onSortChange(value)}
          sx={groupSx}
        >
          {SORT_OPTIONS.map(([value, label]) => (
            <ToggleButton key={value} value={value}>
              {t(`fuel.list.${label}`)}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      )}

      <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: nearby ? "auto minmax(0, 1fr) minmax(0, 1fr)" : "auto minmax(0, 1fr)" }}>
        <ToggleButton
          value="open"
          selected={onlyOpen}
          onChange={() => onOnlyOpenChange(!onlyOpen)}
          sx={{ minHeight: 44, px: 1.5, lineHeight: 1.2 }}
        >
          {t("fuel.list.onlyOpen")}
        </ToggleButton>
        {nearby && (
          <TextField
            select
            size="small"
            value={radiusKm}
            onChange={(event) => onRadiusChange(Number(event.target.value))}
            inputProps={{ "aria-label": t("fuel.list.radius") }}
            sx={{ "& .MuiInputBase-root": { minHeight: 44 } }}
          >
            {RADIUS_OPTIONS.map((km) => (
              <MenuItem key={km} value={km}>
                {t("fuel.list.radiusOption", { km })}
              </MenuItem>
            ))}
          </TextField>
        )}
        <TextField
          select
          size="small"
          value={brands.includes(brand) ? brand : ""}
          onChange={(event) => onBrandChange(event.target.value)}
          SelectProps={{ displayEmpty: true }}
          inputProps={{ "aria-label": t("fuel.list.brand") }}
          sx={{ "& .MuiInputBase-root": { minHeight: 44 } }}
        >
          <MenuItem value="">{t("fuel.list.allBrands")}</MenuItem>
          {brands.map((name) => (
            <MenuItem key={name} value={name}>
              {name}
            </MenuItem>
          ))}
        </TextField>
      </Box>
    </Stack>
  );
}

/** Las gasolineras en el orden elegido, de diez en diez. */
export function StationList({ stations, shown, onShowMore, fuel, liters, nearby, exact, expandedId, onToggle, favorites, onToggleFavorite, nextRadius, onWiden }) {
  return (
    <Box>
      <StationRowsHeader liters={formatNumber(liters)} nearby={nearby} />
      <Box component="ol" sx={{ listStyle: "none", m: 0, p: 0, borderBottom: 1, borderColor: "divider" }}>
        {stations.slice(0, shown).map((station) => (
          <StationRow
            key={station.id}
            station={station}
            fuel={fuel}
            liters={liters}
            expanded={expandedId === station.id}
            onToggle={onToggle}
            favorite={favorites.includes(station.id)}
            onToggleFavorite={onToggleFavorite}
          />
        ))}
      </Box>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ pt: 1, minHeight: 44 }}>
        <Typography variant="body2" color="text.secondary">
          {t("fuel.list.count", { shown: Math.min(shown, stations.length), total: formatNumber(stations.length) })}
        </Typography>
        {shown < stations.length ? (
          <Button onClick={onShowMore} sx={{ minHeight: 44 }}>
            {t("fuel.list.more", { count: Math.min(10, stations.length - shown) })}
          </Button>
        ) : (
          nextRadius && (
            <Button onClick={onWiden} sx={{ minHeight: 44 }}>
              {t("fuel.tab.widen", { km: nextRadius })}
            </Button>
          )
        )}
      </Stack>
      {nearby && (
        <Typography variant="caption" color="text.secondary" component="p">
          {t(exact ? "fuel.list.fromYou" : "fuel.list.from")}
        </Typography>
      )}
    </Box>
  );
}

export default StationList;
