/* eslint-disable react/prop-types */
import { MenuItem, Typography } from "@mui/material";

import { NumberRow, SelectRow } from "../../components/FieldRow";
import { REGIONS } from "../../data/spain";
import { useEnergyPrefs } from "../../hooks/useEnergyPrefs";
import { t } from "../../i18n";
import { TARIFF_OPTIONS, tariffLabel } from "./supplyData";

/**
 * Los datos de la luz de cada uno, en filas. La tarifa, la zona y la potencia salen en
 * «Ajustes» y en Factura: son los mismos, y cambiarlos en un sitio los cambia en el otro.
 */

/** Una opción con una línea que la explica: se ve al elegir, no en la fila. */
const explained = (value, title, body) => (
  <MenuItem key={value} value={value} sx={{ display: "block", maxWidth: 360, whiteSpace: "normal" }}>
    {title}
    <Typography variant="body2" color="text.secondary">
      {body}
    </Typography>
  </MenuItem>
);

/** `help`: qué decir mientras no se haya elegido. */
export function TariffRow({ help }) {
  const { prefs, updatePrefs } = useEnergyPrefs();
  const { tariff } = prefs;
  return (
    <SelectRow
      label={t("supply.tariff")}
      help={tariff ? null : help}
      value={tariff ?? ""}
      display={tariffLabel(tariff)}
      onChange={(value) => updatePrefs({ tariff: value })}
    >
      {TARIFF_OPTIONS.map(({ value, title, body }) => explained(value, title, body))}
    </SelectRow>
  );
}

export function RegionRow() {
  const { region, updatePrefs } = useEnergyPrefs();
  return (
    <SelectRow
      label={t("supply.region")}
      help={t("supply.regionHelp")}
      value={region}
      display={REGIONS[region].label}
      onChange={(value) => updatePrefs({ region: value })}
    >
      {Object.entries(REGIONS).map(([id, { label }]) => (
        <MenuItem key={id} value={id}>
          {label}
        </MenuItem>
      ))}
    </SelectRow>
  );
}

export function PowerRow() {
  const { prefs, updatePrefs } = useEnergyPrefs();
  return (
    <NumberRow
      label={t("supply.power")}
      help={t("supply.powerHelp")}
      unit="kW"
      min={0.1}
      value={prefs.contractedKw}
      onChange={(value) => value && updatePrefs({ contractedKw: value })}
    />
  );
}

/** Con qué precios se habla en toda la web: los que se pagan o los que publica Red Eléctrica. */
export function TaxesRow() {
  const { prefs, updatePrefs } = useEnergyPrefs();
  const chosen = prefs.withTaxes ? "withTaxes" : "withoutTaxes";
  return (
    <SelectRow
      label={t("supply.prices")}
      value={chosen}
      display={t(`supply.priceOptions.${chosen}.title`)}
      onChange={(value) => updatePrefs({ withTaxes: value === "withTaxes", taxesChosen: true })}
    >
      {["withTaxes", "withoutTaxes"].map((value) =>
        explained(value, t(`supply.priceOptions.${value}.title`), t(`supply.priceOptions.${value}.body`))
      )}
    </SelectRow>
  );
}
