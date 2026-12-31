/* eslint-disable react/prop-types */
import { Box, MenuItem, Typography } from "@mui/material";

import { NumberRow, SelectRow } from "../../components/FieldRow";
import { useLastWeekend } from "../../hooks/useLastWeekend";
import { useNow } from "../../hooks/useNow";
import { hourLabel } from "../../hooks/usePriceStats";
import { CHARGERS } from "./appliances";
import { dayCost, worthWaiting } from "./bestTime";
import { roughly } from "./money";
import { MAX_KM } from "./useAppliance";
import { t } from "../../i18n";
import { formatNumber } from "../../i18n/format";

/** Del viernes por la tarde al domingo, el fin de semana ya entra en las próximas horas. */
const weekendIsHere = (now) => [0, 6].includes(now.getDay()) || (now.getDay() === 5 && now.getHours() >= 15);

/**
 * "¿Puede esperar?": quien no necesita el coche a la hora de siempre puede pagar
 * bastante menos cargándolo de día, mañana o el fin de semana. Solo sale si se
 * nota.
 *
 * El fin de semana que viene no se sabe, así que se cuenta lo que costó el pasado.
 * Probado con 2026: cuando se dice, el siguiente también sale más barato el 95 %
 * de las veces, unos 2,10 € menos cada 100 km.
 *
 * @param later la mejor franja de día pasada la hora de salida, y `laterText`, cuándo es
 * @param pvpc con precio por tramos, el fin de semana cuesta lo que cualquier noche
 */
function CarWait({ best, later, laterText, loads, pvpc }) {
  const now = useNow();
  const comparesWeekend = pvpc && !weekendIsHere(now);
  const lastWeekend = useLastWeekend(comparesWeekend);
  const weekend = comparesWeekend ? dayCost(lastWeekend, loads) : null;
  const laterPays = worthWaiting(later?.cost, best.cost);
  // Esperar días y no horas, solo si también mejora lo que se acaba de ofrecer.
  const weekendPays = worthWaiting(weekend, laterPays ? later.cost : best.cost);
  const lines = [
    laterPays && t("tips.when.waitLater", { when: laterText, cost: roughly(later.cost) }),
    weekendPays && t("tips.when.waitWeekend", { cost: roughly(weekend) }),
  ].filter(Boolean);
  if (!lines.length) return null;

  return (
    <Box sx={{ order: { md: 1 }, pt: { md: 1.5 } }}>
      <Typography component="h3" sx={{ fontWeight: 500 }}>
        {t("tips.when.canWait")}
      </Typography>
      {lines.map((line) => (
        <Typography key={line} color="text.secondary" className="tabular" sx={{ mt: 0.25, maxWidth: "65ch", textWrap: "pretty" }}>
          {line}
        </Typography>
      ))}
    </Box>
  );
}

/** Lo que cambia la respuesta del coche: cuánto se carga, a qué ritmo y para cuándo. */
function CarFields({ choice, kwh, hours, onChange }) {
  return (
    <div>
      <NumberRow
        label={t("tips.when.km")}
        help={t("tips.when.kmHelp", { kwh: formatNumber(Math.round(kwh)) })}
        unit="km"
        whole
        min={1}
        max={MAX_KM}
        value={choice.km}
        onChange={(km) => km && onChange({ km })}
      />
      <SelectRow
        label={t("tips.when.charger")}
        help={t("tips.when.chargerHelp", { hours })}
        value={choice.charger}
        display={`${formatNumber(choice.charger)} kW`}
        onChange={(charger) => onChange({ charger })}
      >
        {CHARGERS.map((kw) => (
          <MenuItem key={kw} value={kw}>
            {kw === CHARGERS[0] ? t("tips.when.plug", { kw: formatNumber(kw) }) : `${formatNumber(kw)} kW`}
          </MenuItem>
        ))}
      </SelectRow>
      <SelectRow
        label={t("tips.when.ready")}
        value={choice.ready}
        display={hourLabel(choice.ready)}
        onChange={(ready) => onChange({ ready })}
      >
        {Array.from({ length: 24 }, (_, hour) => (
          <MenuItem key={hour} value={hour}>
            {hourLabel(hour)}
          </MenuItem>
        ))}
      </SelectRow>
    </div>
  );
}

/**
 * Lo del coche, debajo de la respuesta. En el móvil, primero si compensa esperar
 * y luego los datos; en escritorio, los datos a la izquierda y lo otro a su lado.
 *
 * @param wait lo que necesita "¿Puede esperar?", o `null` si no viene al caso
 */
export function CarDetails({ wait, ...fields }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" },
        columnGap: 9,
        rowGap: 3,
        mt: 3,
      }}
    >
      {wait && <CarWait {...wait} />}
      <CarFields {...fields} />
    </Box>
  );
}

export default CarDetails;
