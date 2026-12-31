import { hourOf, priceScale } from "../../hooks/usePriceStats";
import { PERIODS, periodAt } from "../../utils/tariffPeriods";

/**
 * Las horas entre las que se elige cuándo poner algo, sin nada de React. Siguen la
 * cuenta: las 27 son las 3 de la próxima madrugada, y las 38, las 14 de mañana.
 */

/** Hasta dónde se mira. A una hora fija del día le toca una sola vez: no hay dos "a las 14:00". */
const AHEAD = 24;

/**
 * Con PVPC: el precio de cada hora, de la que corre en adelante. Los colores van de lo
 * más barato a lo más caro de lo que se enseña.
 *
 * Por cada hora de mañana que entra sale una de esta mañana, así que siempre se ve
 * un día. Sin las de mañana, se queda el de hoy, con lo que ya ha pasado.
 */
export const nextHours = ({ today, tomorrow, nowHour }) => {
  const isNow = (row) => hourOf(row.datetime) === nowHour;
  const ahead = (tomorrow ?? [])
    .map((row) => ({ ...row, datetime: `${hourOf(row.datetime) + 24}:00` }))
    .filter((row) => hourOf(row.datetime) < nowHour + AHEAD);
  // Con el reloj adelantado, el día tiene 23 horas: la de ahora no se quita nunca.
  const rows = [...today, ...ahead].slice(Math.min(ahead.length, Math.max(0, today.findIndex(isNow))));
  const { stateOf } = priceScale(rows.map((row) => row.value));
  return rows.map((row) => ({ ...row, state: stateOf(row.value), isNow: isNow(row) }));
};

/** Lo que suele costar cada tramo: sin los precios del contrato, basta para ordenarlos y dibujarlos. */
const USUAL = { p1: 0.2, p2: 0.14, p3: 0.1 };

/** ¿Se sabe lo que cuesta cada tramo en el contrato? */
export const hasPeriodPrices = ({ p1, p2, p3 }) => Boolean(p1 && p2 && p3);

/**
 * Con precio por tramos: lo mismo, con lo que vale el tramo en el que cae cada hora.
 * No hace falta esperar a que se publique nada: el calendario ya se sabe.
 */
export const nextPeriodHours = ({ day, nowHour, region, prices, factor }) => {
  const priceOf = hasPeriodPrices(prices) ? prices : USUAL;
  return Array.from({ length: AHEAD }, (_, index) => {
    const hour = nowHour + index;
    const period = periodAt(new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour), region);
    return {
      datetime: `${String(hour).padStart(2, "0")}:00`,
      value: priceOf[period.toLowerCase()] * factor * 1000,
      period,
      state: PERIODS[period].state,
      isNow: index === 0,
    };
  });
};
