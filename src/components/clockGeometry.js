/**
 * Geometría y datos del reloj del día (`DayClock.jsx`), sin nada de React.
 *
 * Es un reloj como los de pared: las 12 arriba, las 3 a la derecha y una vuelta
 * cada 12 horas. Con las 24 horas en una sola vuelta, las 18 caían donde
 * cualquiera lee las 9, y hacían falta tantos números para explicarlo que
 * agobiaba. A cambio, una vuelta no enseña el día entero: hoy se ven las
 * próximas 12 horas y, si queda más, hay una segunda vuelta (`clockTurns`).
 *
 * Las horas pueden llevar decimales (17,4 = 17:24) y pasar de 24: las 27 son
 * las 3 de la madrugada de mañana.
 */

import { hourOf } from "../hooks/usePriceStats";

/** Lado del dibujo. En un móvil de 375 px, una unidad es un píxel. */
export const SIZE = 344;
export const CENTER = SIZE / 2;
/** Radio de la línea de las horas. */
export const RING = 146;
/** Lo que dura una vuelta. */
const TURN = 12;

export const pointAt = (radius, hour) => {
  const angle = (hour * 2 * Math.PI) / TURN;
  return { x: CENTER + radius * Math.sin(angle), y: CENTER - radius * Math.cos(angle) };
};

/** Trazo de una hora a otra siguiendo la línea. */
export const arcPath = (from, to, radius = RING) => {
  // Con una vuelta justa el principio y el final coinciden y no se dibuja nada.
  const end = Math.min(to, from + TURN - 0.01);
  const start = pointAt(radius, from);
  const finish = pointAt(radius, end);
  const large = end - from > TURN / 2 ? 1 : 0;
  return `M${start.x.toFixed(2)} ${start.y.toFixed(2)}A${radius} ${radius} 0 ${large} 1 ${finish.x.toFixed(2)} ${finish.y.toFixed(2)}`;
};

/** Qué marca el puntero, de 0 a 12, y a qué distancia del centro (en unidades del dibujo). */
export const dialAtPointer = (svg, event) => {
  const box = svg.getBoundingClientRect();
  const x = event.clientX - box.left - box.width / 2;
  const y = event.clientY - box.top - box.height / 2;
  return {
    dial: ((Math.atan2(x, -y) * TURN) / (2 * Math.PI) + TURN) % TURN,
    radius: (Math.hypot(x, y) * SIZE) / box.width,
  };
};

/** De lo que marca el reloj (las 4) a la hora de esa vuelta (las 16). */
export const hourInTurn = (dial, turn) => {
  const first = Math.floor(turn.from);
  const hour = Math.floor(first / TURN) * TURN + dial;
  return hour < first ? hour + TURN : hour;
};

/** Lo que ha girado el puntero entre dos lecturas, por el lado corto. */
export const dialStep = (from, to) => ((to - from + TURN * 1.5) % TURN) - TURN / 2;

/**
 * Las vueltas del reloj. Hoy (`now`, la hora con decimales), las próximas 12
 * horas y, por la mañana, otra con lo que queda hasta medianoche. Otro día, de
 * 0 a 12 y de 12 a 24.
 */
export const clockTurns = (rows, now) => {
  if (now == null) return [{ from: 0, to: TURN }, { from: TURN, to: 2 * TURN }];
  const last = Math.max(24, hourOf(rows[rows.length - 1].datetime) + 1);
  const end = Math.min(Math.floor(now) + TURN, last);
  return end < last ? [{ from: now, to: end }, { from: end, to: last }] : [{ from: now, to: end }];
};

/** En qué vuelta cae una hora. */
export const turnOf = (turns, hour) => (turns.length > 1 && hour >= turns[1].from ? 1 : 0);

/** Horas seguidas del mismo tramo de precio, en un solo bloque. */
const tierBlocks = (rows) => {
  const blocks = [];
  rows.forEach((row) => {
    const hour = hourOf(row.datetime);
    const last = blocks[blocks.length - 1];
    if (last && last.tier === row.tier) last.to = hour + 1;
    else blocks.push({ tier: row.tier, from: hour, to: hour + 1 });
  });
  return blocks;
};

/** La hora más barata de las que quedan, contando la que está en curso. */
export const bestAhead = (rows, nowHour) =>
  rows
    .filter((row) => hourOf(row.datetime) >= nowHour)
    .reduce((best, row) => (!best || row.value < best.value ? row : best), null);

/**
 * Lo que se marca en una vuelta: solo lo más barato y lo más caro y, si lo
 * barato ya ha pasado, lo mejor que queda. Lo intermedio no se dibuja: para eso
 * están el gráfico y la tabla.
 */
export const clockMarks = (rows, turn, now) => {
  const marks = tierBlocks(rows)
    .filter((block) => block.tier === "cheapest" || block.tier === "high")
    .map((block) => ({ ...block, from: Math.max(block.from, turn.from), to: Math.min(block.to, turn.to) }))
    // Los últimos minutos de la hora en curso los tapa el punto de ahora.
    .filter((block) => block.to - block.from > 0.5);

  if (now != null) {
    const best = bestAhead(rows, Math.floor(now));
    const hour = best && hourOf(best.datetime);
    const marked = best?.tier === "cheapest" || best?.tier === "high";
    if (best && !marked && hour > now && hour >= turn.from && hour < turn.to) {
      marks.push({ tier: best.tier, from: hour, to: hour + 1 });
    }
  }
  return marks;
};
