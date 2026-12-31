import { useMemo } from "react";
import dayjs from "dayjs";
import { getPriceTier, stateOfTier } from "../theme/tokens";
import { useNow } from "./useNow";

/**
 * Por debajo de esta variación relativa ((máx − mín) / media), elegir la hora
 * deja de importar.
 *
 * Calibrado sobre 123 días reales de PVPC: la mediana ronda 0,8 en invierno y
 * 1,5 en verano, y el día más plano encontrado (27-dic-2025) da 0,353. En 2026
 * se quedan por debajo 7 días de 361, todos en fin de semana.
 */
const FLAT_THRESHOLD = 0.4;

/** Hora entera ("14:00" -> 14) tal y como la normaliza useEnergyCost. */
export const hourOf = (datetime = "") => parseInt(datetime.split(":")[0], 10);

/** La hora escrita: 27 -> "03:00". Las 24 son las 00:00 al empezar y las 24:00 al acabar. */
export const hourLabel = (hour, { end = false } = {}) =>
  end && hour === 24 ? "24:00" : `${String(hour % 24).padStart(2, "0")}:00`;

/**
 * De barato a caro dentro de unos precios: dónde cae cada uno (`tierOf`) y con qué
 * color va (`stateOf`). Si apenas hay diferencia (`isFlat`), ninguno destaca.
 */
export const priceScale = (values) => {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const average = values.reduce((sum, value) => sum + value, 0) / values.length;
  const isFlat = average > 0 && (max - min) / average < FLAT_THRESHOLD;
  const tierOf = (value) => getPriceTier(value, min, max);
  return { min, max, average, isFlat, tierOf, stateOf: (value) => (isFlat ? "normal" : stateOfTier(tierOf(value))) };
};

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
        isFlat: false,
        tierOf: () => "medium",
        hours: [],
        horizon: [],
        line: [],
      };
    }

    const { min, max, average, isFlat, tierOf, stateOf } = priceScale(energyCost.map((item) => item.value));

    const minEntry = energyCost.find((item) => item.value === min);
    const maxEntry = energyCost.find((item) => item.value === max);

    const currentEntry = isToday
      ? energyCost.find((item) => hourOf(item.datetime) === nowHour)
      : null;

    /** `slot` es el sitio de la hora en la lista: no se repite ni el día del cambio de hora. */
    const toRow = (item, slot) => ({ ...item, slot, tier: tierOf(item.value), state: stateOf(item.value) });

    const hours = energyCost.map((item, index) => ({
      ...toRow(item, index),
      isNow: isToday && hourOf(item.datetime) === nowHour,
    }));

    // De noche, las próximas 12 horas ya son de mañana. Siguen la cuenta ("27:00"
    // son las 3 de la madrugada) y el tramo sale con los precios de hoy: en una
    // misma línea, el mismo color tiene que querer decir lo mismo.
    const night = !isToday || !tomorrow ? [] : tomorrow
      .map((item, index) => ({
        ...toRow({ ...item, datetime: `${hourOf(item.datetime) + 24}:00` }, hours.length + index),
        isNow: false,
      }))
      .filter((item) => hourOf(item.datetime) < nowHour + 12);
    const horizon = night.length ? [...hours, ...night] : hours;

    return {
      isToday,
      min: minEntry ? { value: min, hour: minEntry.datetime } : null,
      max: maxEntry ? { value: max, hour: maxEntry.datetime } : null,
      average,
      current: currentEntry
        ? { value: currentEntry.value, hour: currentEntry.datetime }
        : null,
      /** Entre la hora más barata y la más cara apenas hay diferencia. */
      isFlat,
      tierOf,
      hours,
      /** Las horas del día y, si es hoy y ya se saben, las de mañana hasta completar 12 desde ahora. */
      horizon,
      /** Las que dibuja la línea del día: por cada hora de mañana que entra, sale una de esta mañana. */
      line: night.length ? horizon.slice(night.length) : hours,
    };
  }, [energyCost, isToday, nowHour, tomorrow]);
};

export default usePriceStats;
