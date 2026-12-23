import { useMemo } from "react";
import dayjs from "dayjs";
import { getPriceTier } from "../theme/tokens";
import { useNow } from "./useNow";

/** Hora entera ("14:00" -> 14) tal y como la normaliza useEnergyCost. */
export const hourOf = (datetime = "") => parseInt(datetime.split(":")[0], 10);

/** La hora escrita: 27 -> "03:00". Las 24 son las 00:00 al empezar y las 24:00 al acabar. */
export const hourLabel = (hour, { end = false } = {}) =>
  end && hour === 24 ? "24:00" : `${String(hour % 24).padStart(2, "0")}:00`;

/**
 * Deriva de los precios del día todo lo que la UI necesita mostrar:
 * mínimo, máximo, media, precio de la hora actual y el tramo de cada hora.
 *
 * Antes esto se recalculaba suelto en el cuerpo de App.jsx en cada render.
 *
 * @param energyCost datos crudos del hook useEnergyCost ([{ datetime, value }])
 * @param selectedDate fecha mostrada; "ahora" solo tiene sentido si es hoy
 * @param tomorrow precios de mañana, si se mira hoy y ya se han publicado
 */
export const usePriceStats = (energyCost, selectedDate, tomorrow = null) => {
  // El reloj compartido hace que "ahora" avance solo: al cambiar de hora se
  // recalcula la hora actual, y al cambiar de día, si se mira "hoy".
  const now = useNow();
  const nowHour = now.getHours();
  const isToday = dayjs(selectedDate).isSame(now, "day");

  return useMemo(() => {
    if (!energyCost || energyCost.length === 0) {
      return {
        isToday,
        min: null,
        max: null,
        average: null,
        current: null,
        tierOf: () => "medium",
        hours: [],
        horizon: [],
      };
    }

    const values = energyCost.map((item) => item.value);
    const minValue = Math.min(...values);
    const maxValue = Math.max(...values);
    const average = values.reduce((sum, value) => sum + value, 0) / values.length;

    const minEntry = energyCost.find((item) => item.value === minValue);
    const maxEntry = energyCost.find((item) => item.value === maxValue);

    const currentEntry = isToday
      ? energyCost.find((item) => hourOf(item.datetime) === nowHour)
      : null;


    const tierOf = (value) => getPriceTier(value, minValue, maxValue);

    const hours = energyCost.map((item) => ({
      ...item,
      tier: tierOf(item.value),
      isNow: isToday && hourOf(item.datetime) === nowHour,
    }));

    // De noche, las próximas 12 horas ya son de mañana. Siguen la cuenta ("27:00"
    // son las 3 de la madrugada) y el tramo sale con los precios de hoy: en un
    // mismo reloj, el mismo color tiene que querer decir lo mismo.
    const night = !isToday || !tomorrow ? [] : tomorrow
      .map((item) => ({ ...item, datetime: `${hourOf(item.datetime) + 24}:00`, tier: tierOf(item.value), isNow: false }))
      .filter((item) => hourOf(item.datetime) < nowHour + 12);

    return {
      isToday,
      min: minEntry ? { value: minValue, hour: minEntry.datetime } : null,
      max: maxEntry ? { value: maxValue, hour: maxEntry.datetime } : null,
      average,
      current: currentEntry
        ? { value: currentEntry.value, hour: currentEntry.datetime }
        : null,
      tierOf,
      hours,
      /** Las horas del día y, si es hoy y ya se saben, las de mañana hasta completar 12 desde ahora. */
      horizon: night.length ? [...hours, ...night] : hours,
    };
  }, [energyCost, isToday, nowHour, tomorrow]);
};

export default usePriceStats;
