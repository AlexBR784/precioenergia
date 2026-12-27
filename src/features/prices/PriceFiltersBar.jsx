/* eslint-disable react/prop-types */
import { Stack } from "@mui/material";
import DaySelector from "../../components/DaySelector";
import SupplyButton from "../supply/SupplyButton";

/**
 * Los ajustes de Precios y Consejos en una sola fila: qué día (es común a las
 * dos) y qué suministro (tarifa, zona, impuestos).
 *
 * La unidad (€/MWh interesa a muy pocos), el orden de las horas y la descarga
 * viven en "Hora a hora", junto a lo que cambian.
 */
export function PriceFiltersBar({ label, date, onDateChange, hint = false }) {
  return (
    <Stack
      component="section"
      aria-label={label}
      direction="row"
      spacing={1}
      alignItems="center"
      justifyContent="space-between"
    >
      <DaySelector value={date} onChange={onDateChange} />
      <SupplyButton bar hint={hint} />
    </Stack>
  );
}

export default PriceFiltersBar;
