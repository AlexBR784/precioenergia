/* eslint-disable react/prop-types */
import { useId, useRef } from "react";
import { Box, useMediaQuery } from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";

import { apart, colorStops, extremesFrom, hourMarks, linePath, makeScale, placeLabel } from "./profileGeometry";
import { hourOf } from "../hooks/usePriceStats";
import { useElementSize } from "../hooks/useElementSize";
import { useScrub } from "../hooks/useScrub";
import { STATE_COLORS } from "../theme/tokens";
import { t } from "../i18n";
import { hapticTick } from "../utils/haptics";

/** Sitio para la cifra de lo más caro, por encima de la línea, y para las horas. */
const TOP = 28;
const AXIS = 28;
/** El tirador de la marca dorada. */
const GRIP = { width: 44, height: 24 };

const stateColor = (palette, state) => STATE_COLORS[state].split(".").reduce((node, key) => node[key], palette);

/** Lo que falta hasta el borde de la pantalla: salvo en escritorio, la línea la cruza entera. */
const useBleed = () => {
  const theme = useTheme();
  const tablet = useMediaQuery(theme.breakpoints.up("sm"), { noSsr: true });
  const desktop = useMediaQuery(theme.breakpoints.up("md"), { noSsr: true });
  if (desktop) return 0;
  return tablet ? 24 : 16;
};

/**
 * El trazo del precio, con cada altura en el color de su estado; lo que queda a
 * la izquierda de `past` (en píxeles), en una sombra.
 */
export function PriceLine({ rows, scale, height, bleed = 0, past = null }) {
  const { palette } = useTheme();
  const id = useId().replace(/:/g, "");
  const line = {
    d: linePath(rows, scale, bleed),
    fill: "none",
    stroke: `url(#${id}-color)`,
    strokeWidth: 2.5,
    strokeLinejoin: "round",
  };
  const end = scale.x(rows.length) + bleed;
  return (
    <>
      <defs>
        <linearGradient id={`${id}-color`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2={height}>
          {colorStops(rows, scale).map(({ y, state }, index) => (
            <stop key={index} offset={y / height} stopColor={stateColor(palette, state)} />
          ))}
        </linearGradient>
        {past != null && (
          <>
            <clipPath id={`${id}-past`}>
              <rect x={-bleed} y={0} width={past + bleed} height={height} />
            </clipPath>
            <clipPath id={`${id}-ahead`}>
              <rect x={past} y={0} width={Math.max(0, end - past)} height={height} />
            </clipPath>
          </>
        )}
      </defs>
      {past != null && <path {...line} clipPath={`url(#${id}-past)`} opacity={0.35} />}
      <path {...line} clipPath={past != null ? `url(#${id}-ahead)` : undefined} />
    </>
  );
}

/** Un punto sobre la línea, separado de ella. */
function Dot({ x, y, r = 6, color }) {
  const { palette } = useTheme();
  return (
    <>
      <circle cx={x} cy={y} r={r + 4} fill={palette.background.default} />
      <circle cx={x} cy={y} r={r} fill={color ?? palette.text.primary} />
    </>
  );
}

/** La raya que baja de un punto de la línea hasta las horas. */
function Drop({ x, from, to }) {
  const { palette } = useTheme();
  return <line x1={x} x2={x} y1={from} y2={to} stroke={palette.text.primary} strokeWidth={1} opacity={0.35} />;
}

/**
 * La línea del día: el precio de cada hora, de izquierda a derecha, con lo
 * barato y lo caro en su color y lo que ya ha pasado en una sombra. Sin
 * cuadrícula ni eje de precios; con `format` se escriben además las cifras de lo
 * más barato y lo más caro que queda, que son las que se buscan.
 *
 * Dibuja en píxeles de verdad (`useElementSize`). Encima va lo de cada pantalla,
 * que recibe la escala (`children`), y `behind` es lo que queda por detrás.
 *
 * `taken`: lo que ocupa algo en la fila de las horas ({ x, half }); los rótulos
 * que lo pisarían no salen. `covered`: la columna que tapa una marca vertical.
 */
function Drawing({ rows, now, width, height, format, taken = null, covered = null, behind, children }) {
  const { palette } = useTheme();
  const bleed = useBleed();
  const bottom = height - AXIS;
  const nowColumn = now == null ? null : Math.floor(now);
  const { cheapest, dearest } = extremesFrom(rows, nowColumn ?? 0);
  const scale = makeScale(rows, { width, height: bottom, top: TOP, labelled: format ? cheapest.value : null });
  const nowX = now == null ? null : scale.x(now);

  const nowText = t("common.profile.now");
  const nowLabel = nowX == null ? null : placeLabel(nowX, nowText, width);
  const showNow = nowLabel && (!taken || apart(nowLabel, taken));
  const hours = hourMarks(rows, width < 560 ? 6 : 3)
    .map(({ position, hour }) => {
      // A medianoche empieza otro día; si es el final, son las 24.
      const midnight = hour === 24 && position < rows.length;
      const text = midnight ? t("common.days.tomorrow").toLocaleLowerCase() : hour === 24 ? 24 : hour % 24;
      return { position, text, ...placeLabel(scale.x(position), text, width) };
    })
    .filter((mark) => (!showNow || apart(mark, nowLabel)) && (!taken || apart(mark, taken)));

  /** La cifra de una hora, a un lado de la raya de ahora si le cae encima. */
  const figure = (row, dy) => {
    if (row.column === covered) return null;
    const text = format(row.value);
    const label = placeLabel(scale.x(row.column + 0.5), text, width);
    const crossed = nowX != null && Math.abs(label.x - nowX) < label.half + 6;
    return (
      <text
        x={crossed ? nowX + 8 : label.x}
        y={scale.y(row.value) + dy}
        textAnchor={crossed ? "start" : "middle"}
        fill={palette.text.primary}
        style={{ fontSize: "0.875rem" }}
      >
        {text}
      </text>
    );
  };

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className="tabular">
      {behind?.(scale, bottom)}
      <PriceLine rows={rows} scale={scale} height={bottom} bleed={bleed} past={nowX} />
      {/* La de ahora ya la dice el titular. */}
      {format && dearest.column !== nowColumn && dearest.value !== cheapest.value && figure(dearest, -11)}
      {format && cheapest.column !== nowColumn && figure(cheapest, 23)}
      <g fill={palette.text.secondary} textAnchor="middle" style={{ fontSize: "0.8125rem" }}>
        {hours.map(({ position, text, x }) => (
          <text key={position} x={x} y={height - 6}>
            {text}
          </text>
        ))}
        {showNow && (
          <text x={nowLabel.x} y={height - 6} fill={palette.text.primary}>
            {nowText}
          </text>
        )}
      </g>
      {children(scale, bottom)}
    </svg>
  );
}

/** El hueco de la línea, y que el dedo la recorra sin dejar de poder bajar por la página. */
const frame = {
  height: { xs: 228, sm: 280, md: 320 },
  touchAction: "pan-y",
  userSelect: "none",
  // Sin el recuadro gris que pone el móvil al tocar ni el menú de dejar el dedo puesto.
  WebkitTapHighlightColor: "transparent",
  WebkitTouchCallout: "none",
  "& svg": { display: "block", overflow: "visible", pointerEvents: "none" },
};

/** Las flechas del teclado, Inicio, Fin y Escape. */
const onKeys = ({ step, first, last, reset }) => (event) => {
  const action = {
    ArrowRight: () => step(1),
    ArrowUp: () => step(1),
    ArrowLeft: () => step(-1),
    ArrowDown: () => step(-1),
    Home: first,
    End: last,
    Escape: reset,
  }[event.key];
  if (!action) return;
  event.preventDefault();
  action();
};

const clamp = (value, length) => Math.max(0, Math.min(length - 1, value));

/**
 * La línea de Precios. `now` es la posición de ahora en columnas (o `null` si no
 * se mira hoy) y `selected`, la hora que se está enseñando (una de `rows`).
 *
 * Se recorre con el dedo o pasando el ratón (`onPreview`, la hora o `null`); al
 * tocar, hacer clic o levantar el dedo, la hora se queda (`onSelect`, que recibe
 * `keep` si no hay que quitarla al repetirla). Para el teclado y los lectores de
 * pantalla es un `slider`: flechas para moverse por las horas.
 */
export function PriceProfile({ boxRef, rows, now, selected, onSelect, onPreview, format, label, valueText }) {
  const { palette } = useTheme();
  const { width, height } = useElementSize(boxRef);
  // La última hora por la que ha pasado el dedo.
  const under = useRef(null);
  const column = selected ? rows.indexOf(selected) : null;
  const current = column ?? (now == null ? null : Math.floor(now));

  const rowAt = (clientX) => {
    const { left } = boxRef.current.getBoundingClientRect();
    return rows[clamp(Math.floor(((clientX - left) / width) * rows.length), rows.length)];
  };

  const scrub = useScrub({
    onHover: (x) => onPreview(x == null ? null : rowAt(x)),
    onScrub: (x) => {
      const row = x == null ? null : rowAt(x);
      if (row === under.current) return;
      if (row) hapticTick(Boolean(under.current) && row.state !== under.current.state);
      under.current = row;
      onPreview(row);
    },
    onPick: (x, { scrubbed }) => {
      under.current = null;
      if (scrubbed) onPreview(null);
      onSelect(rowAt(x), { keep: scrubbed });
    },
  });

  const go = (index) => onSelect(rows[clamp(index, rows.length)], { keep: true });

  return (
    <Box
      ref={boxRef}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={hourOf(rows[0].datetime)}
      aria-valuemax={hourOf(rows[rows.length - 1].datetime)}
      aria-valuenow={hourOf(rows[current ?? 0].datetime)}
      aria-valuetext={valueText}
      onKeyDown={onKeys({
        step: (delta) => go(current == null ? 0 : current + delta),
        first: () => go(0),
        last: () => go(rows.length - 1),
        reset: () => onSelect(null),
      })}
      sx={{ ...frame, cursor: "pointer" }}
      {...scrub}
    >
      {width > 0 && (
        <Drawing rows={rows} now={now} width={width} height={height} format={format} covered={column}>
          {(scale, bottom) => {
            const nowY = now != null && scale.y(rows[Math.floor(now)].value);
            const x = selected && scale.x(column + 0.5);
            return (
              <>
                {now != null && (
                  <>
                    <Drop x={scale.x(now)} from={nowY + 12} to={bottom + 6} />
                    <Dot
                      x={scale.x(now)}
                      y={nowY}
                      r={selected ? 4 : 6}
                      color={selected ? palette.text.secondary : palette.text.primary}
                    />
                  </>
                )}
                {selected && (
                  <>
                    <Drop x={x} from={0} to={bottom + 6} />
                    <Dot x={x} y={scale.y(selected.value)} r={7} color={stateColor(palette, selected.state)} />
                  </>
                )}
              </>
            );
          }}
        </Drawing>
      )}
    </Box>
  );
}

/**
 * La misma línea con lo que se gasta a cada hora del día (`profile`, 24 valores).
 * Solo se mira: sin colores, que aquí no hay barato ni caro, y sin nada que tocar.
 */
export function UsageProfile({ profile, label }) {
  const box = useRef(null);
  const { width, height } = useElementSize(box);
  const rows = profile.map((value, hour) => ({ datetime: `${String(hour).padStart(2, "0")}:00`, value, state: "normal" }));

  return (
    <Box ref={box} role="img" aria-label={label} sx={{ height: 160, "& svg": frame["& svg"] }}>
      {width > 0 && (
        <Drawing rows={rows} now={null} width={width} height={height}>
          {() => null}
        </Drawing>
      )}
    </Box>
  );
}

/** El tirador de la marca: una pastilla dorada con una flecha a cada lado. */
function Grip({ x, y }) {
  const { palette } = useTheme();
  const middle = y + GRIP.height / 2;
  return (
    <g>
      <rect
        x={x - GRIP.width / 2}
        y={y}
        width={GRIP.width}
        height={GRIP.height}
        rx={GRIP.height / 2}
        fill={palette.secondary.main}
      />
      <path
        d={`M${x - 8} ${middle - 5}l-5 5l5 5M${x + 8} ${middle - 5}l5 5l-5 5`}
        fill="none"
        stroke={palette.secondary.contrastText}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

/**
 * La misma línea con la franja de un aparato en dorado, que se arrastra para
 * elegir otra hora (o se toca donde se quiera llevar, o con las flechas). Lo
 * dorado es lo que hay bajo la línea en esas horas: precio por tiempo, o sea, lo
 * que cuesta. Al llevarla a una hora cara, crece.
 *
 * `start` y `end` son las horas de la franja y `starts`, a las que se puede
 * empezar, en orden. `onReset` vuelve a la mejor.
 */
export function SlotProfile({ rows, now, start, end, starts, onStartChange, onReset, label, valueText }) {
  const { palette } = useTheme();
  const clip = useId().replace(/:/g, "");
  const box = useRef(null);
  const { width, height } = useElementSize(box);
  // Mientras se arrastra: por dónde se ha cogido la marca y a qué hora estaba.
  const grab = useRef(null);

  const columnOf = (hour) => rows.findIndex((row) => hourOf(row.datetime) === hour);
  const from = columnOf(start);
  const to = columnOf(end - 1) + 1;
  const half = (to - from) / 2;
  const options = starts.map(columnOf);
  const positionAt = (clientX) => ((clientX - box.current.getBoundingClientRect().left) / width) * rows.length;
  const onMark = (position) => position > from - 1 && position < to + 1;

  const moveTo = (position) => {
    const column = options.reduce((best, option) =>
      Math.abs(option - position) < Math.abs(best - position) ? option : best
    );
    if (column === from) return;
    hapticTick(rows[column].state !== rows[from].state);
    onStartChange(hourOf(rows[column].datetime));
  };

  const scrub = useScrub({
    onScrub: (x) => {
      if (x == null) {
        onStartChange(grab.current.start);
        grab.current = null;
        return;
      }
      const position = positionAt(x);
      // Cogida por la marca, va pegada al dedo; tocando fuera, se le pone debajo.
      grab.current ??= { start, offset: onMark(position) ? position - from : half };
      moveTo(position - grab.current.offset);
    },
    onPick: (x, { scrubbed }) => {
      grab.current = null;
      const position = positionAt(x);
      if (!scrubbed && !onMark(position)) moveTo(position - half);
    },
  });

  const step = (delta) => {
    const next = options[clamp(options.indexOf(from) + delta, options.length)];
    onStartChange(hourOf(rows[next].datetime));
  };

  return (
    <Box
      ref={box}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={starts[0]}
      aria-valuemax={starts[starts.length - 1]}
      aria-valuenow={start}
      aria-valuetext={valueText}
      onKeyDown={onKeys({
        step,
        first: () => step(-options.length),
        last: () => step(options.length),
        reset: onReset,
      })}
      sx={{ ...frame, cursor: "ew-resize" }}
      {...scrub}
    >
      {width > 0 && (
        <Drawing
          rows={rows}
          now={now}
          width={width}
          height={height}
          taken={{ x: ((from + to) / 2) * (width / rows.length), half: GRIP.width / 2 }}
          behind={(scale, bottom) => (
            <>
              <clipPath id={clip}>
                <rect x={scale.x(from)} y={0} width={scale.x(to) - scale.x(from)} height={bottom + GRIP.height / 2} />
              </clipPath>
              <path
                d={`${linePath(rows, scale)}V${bottom + GRIP.height / 2}H0Z`}
                clipPath={`url(#${clip})`}
                fill={alpha(palette.secondary.main, palette.mode === "dark" ? 0.35 : 0.4)}
              />
            </>
          )}
        >
          {(scale, bottom) => (
            <>
              {now != null && (
                <Dot x={scale.x(now)} y={scale.y(rows[Math.floor(now)].value)} r={4} color={palette.text.secondary} />
              )}
              <Grip x={scale.x((from + to) / 2)} y={bottom + 2} />
            </>
          )}
        </Drawing>
      )}
    </Box>
  );
}
