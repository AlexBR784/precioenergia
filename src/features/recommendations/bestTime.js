import { hourOf } from "../../hooks/usePriceStats";

/**
 * Cuándo poner algo, sin nada de React. Una franja es `{ start, end, cost, rows }`:
 * de qué hora a qué hora, lo que cuesta en euros y las horas que ocupa.
 */

/** Entre qué horas se aconseja lo que hay que poner a mano: de madrugada nadie tiende la ropa ni hornea. */
const DAYTIME = { from: 8, to: 23 };
/** Por un céntimo no merece la pena esperar: entre horas que cuestan casi igual, la primera. */
const CENT = 0.01;
/** Si queda menos para la hora de salida y no da tiempo a cargar, se habla ya de la del día siguiente. */
const ALREADY_LEAVING = 6;

/** Todas las franjas que caben desde la hora `from`, en orden. `loads`: los kWh de cada hora de uso. */
export const slotsOf = (rows, loads, from = 0) =>
  rows.flatMap((first, index) => {
    const taken = rows.slice(index, index + loads.length);
    const start = hourOf(first.datetime);
    if (start < from || taken.length < loads.length) return [];
    return {
      start,
      end: hourOf(taken[taken.length - 1].datetime) + 1,
      cost: taken.reduce((sum, row, hour) => sum + row.value * loads[hour], 0) / 1000,
      rows: taken,
    };
  });

/** La primera de las más baratas, o `null` si no hay ninguna. */
const cheapest = (slots, margin) => {
  const lowest = Math.min(...slots.map((slot) => slot.cost));
  // Las sumas de decimales no salen clavadas: sin ese pico, dos horas iguales no lo serían.
  return slots.find((slot) => slot.cost <= lowest + margin + 1e-9) ?? null;
};

/** ¿Cae entera en horas en las que hay alguien levantado? */
export const inDaytime = ({ start, end }) => {
  const midnight = start - (start % 24);
  return start - midnight >= DAYTIME.from && end - midnight <= DAYTIME.to;
};

/** La hora límite de lo que hace falta a las `ready`: hoy o mañana. */
export const deadlineOf = ({ ready, nowHour, hours }) => {
  const next = ready > nowHour ? ready : ready + 24;
  const left = next - nowHour;
  return left < hours && left < ALREADY_LEAVING ? next + 24 : next;
};

/**
 * Qué se aconseja de entre unas franjas.
 *
 * @param {Array} slots las de `slotsOf`
 * @param {object} options
 * @param {number} options.nowHour la hora en curso
 * @param {boolean} options.alone se deja programado: también vale la madrugada
 * @param {number} options.deadline tiene que haber terminado para esa hora
 * @param {number} options.margin cuánto más puede costar por no esperar, en euros
 * @returns {{
 *   best: object|null,   la que se aconseja
 *   now: object|null,    empezar en la hora en curso
 *   today: object|null,  si la aconsejada es de mañana, la mejor de lo que queda de hoy
 *   later: object|null,  pasada la hora límite, la mejor de día
 * }}
 */
export const advise = (slots, { nowHour, alone = false, deadline = Infinity, margin = CENT }) => {
  const sensible = slots.filter((slot) => slot.end <= deadline && (alone || inDaytime(slot)));
  // A última hora puede no quedar ninguna: antes que no decir nada, la que haya.
  const best = cheapest(sensible, margin) ?? cheapest(slots, margin);
  return {
    best,
    now: slots.find((slot) => slot.start === nowHour) ?? null,
    today: best?.start >= 24 ? cheapest(sensible.filter((slot) => slot.start < 24), margin) : null,
    later: cheapest(slots.filter((slot) => slot.start >= deadline && inDaytime(slot)), margin),
  };
};

/** Lo que costó, de día, la mejor franja de unos días sueltos (listas de precios), o `null`. */
export const dayCost = (days, loads) => {
  const costs = days.flatMap((rows) => slotsOf(rows, loads).filter(inDaytime)).map((slot) => slot.cost);
  return costs.length ? Math.min(...costs) : null;
};

/** ¿Se nota lo que se ahorra esperando? Un 15 % y, al menos, medio euro. */
export const worthWaiting = (cost, best) => cost != null && cost <= best * 0.85 && best - cost >= 0.5;
