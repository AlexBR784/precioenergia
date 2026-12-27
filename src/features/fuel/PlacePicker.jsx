/* eslint-disable react/prop-types */
import { useMemo, useState } from "react";
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import MyLocationIcon from "@mui/icons-material/MyLocationOutlined";
import SearchIcon from "@mui/icons-material/Search";

import { placeName } from "./fuelFormat";
import { quickCities, searchPlaces } from "./places";
import { provinceName } from "./provinces";
import { t } from "../../i18n";

const GEO_PROBLEMS = ["denied", "unavailable", "error"];

/**
 * "¿Dónde repostas?": con la ubicación, escribiendo el municipio o el código
 * postal, o con una ciudad grande de un toque. Sustituye a los desplegables de
 * provincia y municipio: se escribe lo que uno sabe y no hay que recorrer una
 * lista de cientos de nombres.
 */
export function PlacePicker({ places, geoStatus, onUseLocation, onPick, autoFocus = false }) {
  const [text, setText] = useState("");
  const options = useMemo(() => searchPlaces(places, text), [places, text]);
  const cities = useMemo(() => quickCities(places), [places]);
  const locating = geoStatus === "loading";

  return (
    <Stack spacing={2} alignItems="stretch">
      <Button
        variant="contained"
        size="large"
        startIcon={locating ? <CircularProgress size={18} color="inherit" /> : <MyLocationIcon />}
        onClick={onUseLocation}
        disabled={locating || geoStatus === "unavailable"}
        sx={{ minHeight: 48 }}
      >
        {locating ? t("fuel.place.locating") : t("fuel.place.useLocation")}
      </Button>
      {GEO_PROBLEMS.includes(geoStatus) && <Alert severity="warning">{t(`fuel.place.geo.${geoStatus}`)}</Alert>}

      <Autocomplete
        options={options}
        // Ya vienen filtradas y ordenadas por `searchPlaces`.
        filterOptions={(items) => items}
        inputValue={text}
        onInputChange={(_, value, reason) => reason !== "reset" && setText(value)}
        value={null}
        onChange={(_, place) => place && onPick(place)}
        getOptionLabel={placeName}
        getOptionKey={(place) => `${place.type}-${place.id}`}
        autoHighlight
        blurOnSelect
        popupIcon={null}
        loading={!places && text.length > 1}
        noOptionsText={text.trim().length < 2 ? t("fuel.place.typeMore") : t("fuel.place.noMatch")}
        renderOption={(props, place) => {
          const { key, ...rest } = props;
          return (
            <Box component="li" key={key} {...rest} sx={{ minHeight: 44 }}>
              <Box>
                {placeName(place)}
                {place.type === "town" && provinceName(place.provinceId) !== place.name && (
                  <Typography component="span" variant="body2" color="text.secondary" sx={{ ml: 1 }}>
                    {provinceName(place.provinceId)}
                  </Typography>
                )}
              </Box>
            </Box>
          );
        }}
        renderInput={(params) => (
          <TextField
            {...params}
            autoFocus={autoFocus}
            label={t("fuel.place.search")}
            helperText={t("fuel.place.searchHelp")}
            InputProps={{
              ...params.InputProps,
              startAdornment: <SearchIcon sx={{ color: "text.secondary", mr: 0.5 }} aria-hidden="true" />,
            }}
          />
        )}
      />

      <Box>
        <Typography variant="body2" color="text.secondary" id="quick-cities">
          {t("fuel.place.try")}
        </Typography>
        {/* Alto fijo: que no salte lo de debajo cuando llega el índice de lugares. */}
        <Stack direction="row" useFlexGap flexWrap="wrap" spacing={1} role="group" aria-labelledby="quick-cities" sx={{ mt: 1, minHeight: 36 }}>
          {cities.map((city) => (
            <Chip key={city.id} label={city.name} variant="outlined" onClick={() => onPick(city)} sx={{ height: 36 }} />
          ))}
        </Stack>
      </Box>

      <Typography variant="caption" color="text.secondary">
        {t("fuel.place.privacy")}
      </Typography>
    </Stack>
  );
}

/** El mismo buscador en un diálogo, para cambiar de sitio más tarde. */
export function PlaceDialog({ open, onClose, ...picker }) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="place-title">
      <DialogTitle id="place-title" sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        {t("fuel.place.title")}
        <IconButton onClick={onClose} aria-label={t("common.actions.close")} edge="end">
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <PlacePicker {...picker} />
      </DialogContent>
    </Dialog>
  );
}

export default PlacePicker;
