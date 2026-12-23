/* eslint-disable react/prop-types */
import { Stack } from "@mui/material";
import DaySelector from "../../components/DaySelector";
import { t } from "../../i18n";
import SupplyButton from "../supply/SupplyButton";

/**
 * Ajustes de la pestaña: qué día y qué suministro (tarifa, zona, impuestos).
 *
 * La unidad (€/MWh interesa a muy pocos), el orden de las horas y la descarga
 * viven en "Hora a hora", junto a lo que cambian.
 */
export function PriceFiltersBar({ date, onDateChange, ready }) {
  return (
    <Stack
      component="section"
      aria-label={t("prices.settings")}
      direction="row"
      spacing={1.5}
      alignItems="center"
      justifyContent="space-between"
      flexWrap="wrap"
      useFlexGap
    >
      <DaySelector value={date} onChange={onDateChange} />
      <SupplyButton hint={ready} />
    </Stack>
  );
}

export default PriceFiltersBar;
