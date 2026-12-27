/**
 * Geometría de la línea del día (`DayProfile.jsx`), sin nada de React.
 *
 * Cada hora es una columna del mismo ancho y su precio, un tramo llano: el PVPC
 * no cambia dentro de la hora, y una curva se inventaría valores. Las posiciones
 * se miden en columnas (15,5 = las 15:30 de un día normal) y no en horas,
 * porque los días del cambio de hora tienen 23 o 25.
 */

import { hourOf } from "../hooks/usePriceStats";

/** Radio de las esquinas de los escalones. */
const CORNER = 4;
/** Lo que necesita una cifra debajo de la línea. */
const LABEL_ROOM = 28;

const px = (value) => value.toFixed(1);

/**
 * De columnas y precios a píxeles. `top` deja sitio a la cifra de lo más caro; la
 * de lo más barato (`labelled`, su precio, si se escribe) va bajo la línea, y la
 * línea solo se levanta del eje si con lo barata que es no cabría.
 */
export const makeScale = (rows, { width, height, top, labelled = null }) => {
  const values = rows.map((row) => row.value);
  // Desde cero (o desde el mínimo, si hay precios negativos): la altura es
  // proporcional al precio, y un día plano se ve plano.
  const floor = Math.min(0, ...values);
  const span = Math.max(...values) - floor || 1;
  const column = width / rows.length;
  const share = labelled == null ? 1 : (labelled - floor) / span;
  const lift = share < 1 ? Math.max(0, (LABEL_ROOM - share * (height - top)) / (1 - share)) : 0;
  return {
    column,
    x: (position) => position * column,
    y: (value) => height - lift - ((value - floor) / span) * (height - top - lift),
  };
};

/**
 * La línea del precio, escalonada y con las esquinas suaves. `bleed` la alarga
 * por los dos lados: en el móvil cruza la pantalla de borde a borde aunque las
 * horas empiecen en el margen.
 */
export const linePath = (rows, scale, bleed = 0) =>
  rows.reduce((path, row, index) => {
    const x = scale.x(index + 1);
    const next = rows[index + 1];
    if (!next) return `${path}H${px(x + bleed)}`;
    const from = scale.y(row.value);
    const to = scale.y(next.value);
    const corner = Math.min(CORNER, Math.abs(to - from) / 2, scale.column / 2);
    const turn = Math.sign(to - from) * corner;
    return `${path}H${px(x - corner)}Q${px(x)} ${px(from)} ${px(x)} ${px(from + turn)}V${px(to - turn)}Q${px(x)} ${px(to)} ${px(x + corner)} ${px(to)}`;
  }, `M${px(-bleed)} ${px(scale.y(rows[0].value))}`);

/**
 * El color según la altura, de arriba abajo: cada estado tiene el suyo en todas
 * sus horas y solo se mezclan en el escalón que las separa.
 */
export const colorStops = (rows, scale) =>
  ["dear", "normal", "cheap"].flatMap((state) => {
    const heights = rows.filter((row) => row.state === state).map((row) => scale.y(row.value));
    if (!heights.length) return [];
    return [
      { y: Math.min(...heights), state },
      { y: Math.max(...heights), state },
    ];
  });

/** Las horas que se escriben debajo: una de cada `every` y el final del día. */
export const hourMarks = (rows, every) => {
  const marks = rows
    .map((row, position) => ({ position, hour: hourOf(row.datetime) }))
    // El día de octubre que repite las 02:00 no repite el rótulo.
    .filter(({ hour }, index, all) => hour % every === 0 && all[index - 1]?.hour !== hour);
  const end = hourOf(rows[rows.length - 1].datetime) + 1;
  return end % every === 0 ? [...marks, { position: rows.length, hour: end }] : marks;
};

/** La hora más barata y la más cara de las que quedan desde una columna. */
export const extremesFrom = (rows, first = 0) => {
  const ahead = rows.map((row, column) => ({ ...row, column })).slice(first);
  return {
    cheapest: ahead.reduce((best, row) => (row.value < best.value ? row : best)),
    dearest: ahead.reduce((best, row) => (row.value > best.value ? row : best)),
  };
};

/**
 * Dónde se centra un rótulo para no salirse por los lados y lo que ocupa a cada
 * lado de ese centro. A unos 8 px por letra: medir de verdad obligaría a pintar
 * dos veces, y aquí solo se decide si dos rótulos se pisan.
 */
export const placeLabel = (x, text, width) => {
  const half = String(text).length * 4;
  return { x: Math.max(half, Math.min(width - half, x)), half };
};

/** ¿Se leen los dos sin tocarse? */
export const apart = (a, b, gap = 12) => Math.abs(a.x - b.x) > a.half + b.half + gap;
