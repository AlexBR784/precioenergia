/* eslint-disable react/prop-types */
import { useMemo, useState } from "react";
import {
  Autocomplete,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import NumberField from "../../components/NumberField";
import { FUELS } from "./fuelData";
import { t } from "../../i18n";

/** Marcas con tarjeta o app de descuento más habituales en España. */
const DISCOUNT_BRANDS = ["Repsol", "Moeve", "BP", "Galp", "Shell", "Avia", "Carrefour", "Alcampo", "Eroski", "Ballenoil", "Plenoil", "Petroprix"];

/**
 * Los céntimos por litro de la tarjeta o app de una marca. Los datos del
 * Ministerio son los del surtidor y no los incluyen; con esto el orden de la
 * lista es el de lo que de verdad pagaría el usuario.
 */
function DiscountFields({ discount, brands, onChange }) {
  const [brand, setBrand] = useState(discount?.brand ?? "");
  const [cents, setCents] = useState(discount?.cents ?? null);
  const options = useMemo(
    () => [...new Set([...DISCOUNT_BRANDS, ...brands])].sort((a, b) => a.localeCompare(b, "es")),
    [brands]
  );

  const commit = (nextBrand, nextCents) => {
    const name = nextBrand.trim();
    onChange(name && nextCents > 0 ? { brand: name, cents: nextCents } : null);
  };

  return (
    <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "minmax(0, 3fr) minmax(0, 2fr)" }}>
      <Autocomplete
        freeSolo
        options={options}
        inputValue={brand}
        onInputChange={(_, value) => {
          setBrand(value);
          commit(value, cents);
        }}
        renderInput={(params) => <TextField {...params} label={t("fuel.car.brand")} InputLabelProps={{ ...params.InputLabelProps, shrink: true }} />}
      />
      <NumberField
        label={t("fuel.car.amount")}
        unit={t("fuel.car.unit")}
        value={cents}
        max={50}
        // Sin esto, la etiqueta y la unidad se pisan con el campo vacío.
        InputLabelProps={{ shrink: true }}
        onChange={(value) => {
          setCents(value);
          commit(brand, value);
        }}
      />
    </Box>
  );
}

/**
 * "Tu coche": todo lo que depende del usuario y no de la zona. Se rellena una
 * vez; en la pestaña queda resumido en un botón.
 */
export function CarDialog({ open, onClose, prefs, onPrefsChange, brands }) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="car-title">
      <DialogTitle id="car-title">{t("fuel.car.title")}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary">
          {t("fuel.car.intro")}
        </Typography>
        <Stack spacing={2.5} sx={{ mt: 2.5 }}>
          <TextField
            select
            label={t("fuel.car.fuel")}
            value={prefs.fuel}
            onChange={(event) => onPrefsChange({ fuel: event.target.value })}
          >
            {Object.keys(FUELS).map((key) => (
              <MenuItem key={key} value={key}>
                {FUELS[key].label}
              </MenuItem>
            ))}
          </TextField>
          <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
            <NumberField
              label={t("fuel.car.liters")}
              unit="L"
              value={prefs.liters}
              min={1}
              max={500}
              onChange={(value) => value && onPrefsChange({ liters: value })}
              helperText={t("fuel.car.litersHelp")}
            />
            <NumberField
              label={t("fuel.car.consumption")}
              unit="L"
              value={prefs.consumption}
              max={40}
              onChange={(value) => value && onPrefsChange({ consumption: value })}
              helperText={t("fuel.car.consumptionHelp")}
            />
          </Box>
          <Box>
            <Typography variant="h3" component="h3">
              {t("fuel.car.discount")}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 1.5 }}>
              {t("fuel.car.discountHelp")}
            </Typography>
            <DiscountFields
              discount={prefs.discount}
              brands={brands}
              onChange={(discount) => onPrefsChange({ discount })}
            />
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button variant="contained" onClick={onClose} sx={{ minHeight: 44 }}>
          {t("common.actions.done")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default CarDialog;
