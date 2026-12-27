import { hourOf } from "../../hooks/usePriceStats";

/**
 * Lo que cuenta la portada de Precios, sin nada de React: cómo está la luz,
 * hasta cuándo y qué horas merece la pena recordar.
 *
 * Las horas pueden pasar de 24: las 27 son las 3 de la madrugada de mañana.
 */

/** Horas seguidas en el mismo estado: `{ state, from: 11, to: 16, rows }`. */
const stretchesOf = (rows) =>
  rows.reduce((stretches, row) => {
    const hour = hourOf(row.datetime);
    const last = stretches[stretches.length - 1];
    if (last?.state === row.state) {
      last.to = hour + 1;
      last.rows.push(row);
    } else {
      stretches.push({ state: row.state, from: hour, to: hour + 1, rows: [row] });
    }
    return stretches;
  }, []);

const cheapestOf = (rows) => rows.reduce((best, row) => (row.value < best.value ? row : best));

const pick = (stretches, state) => stretches.filter((stretch) => stretch.state === state);

/**
 * Hoy cuenta lo que queda, desde la hora en curso; otro día, el día entero.
 *
 * @param stats resultado de `usePriceStats`
 * @returns {null|{
 *   nowSlot: number|null,  la hora en curso (su `slot`), si se mira hoy
 *   main: object,          de qué habla el titular: el tramo de ahora o, otro día, el más barato
 *   changesAt: number|null, hoy, a qué hora deja de estar así (null: el resto del día)
 *   cheap: object[], dear: object[],  tramos baratos y caros, sin los que ya han pasado
 *   best: object|null,     hoy, si no queda ningún tramo barato: lo mejor que queda
 * }} null si no hay precios
 */
export const daySummary = ({ hours, horizon, isFlat }) => {
  if (!hours.length) return null;
  const nowSlot = hours.find((row) => row.isNow)?.slot ?? null;

  if (nowSlot == null) {
    const stretches = stretchesOf(hours);
    const lowest = cheapestOf(hours);
    const main = stretches.find((stretch) => stretch.rows.includes(lowest));
    const cheap = pick(stretches, "cheap");
    return {
      nowSlot,
      main,
      changesAt: null,
      // Con un solo tramo barato, ya lo dice el titular.
      cheap: cheap.length > 1 ? cheap : [],
      dear: pick(stretches, "dear"),
      best: null,
    };
  }

  const stretches = stretchesOf(horizon).filter(({ rows }) => rows[rows.length - 1].slot >= nowSlot);
  const [main] = stretches;
  const cheap = pick(stretches, "cheap");
  const ahead = horizon.filter((row) => row.slot >= nowSlot);
  return {
    nowSlot,
    main,
    changesAt: stretches.length > 1 ? main.to : null,
    cheap,
    dear: pick(stretches, "dear"),
    // En la última hora del día no queda nada entre lo que elegir.
    best: isFlat || cheap.length || ahead.length < 2 ? null : cheapestOf(ahead),
  };
};
