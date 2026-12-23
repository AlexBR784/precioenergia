/* eslint-disable react/prop-types */
import { useRef } from "react";
import { Box, Stack } from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";

import {
  CENTER,
  RING,
  SIZE,
  arcPath,
  clockMarks,
  dialAtPointer,
  dialStep,
  hourInTurn,
  pointAt,
} from "./clockGeometry";
import TextTab from "./TextTab";
import { hourOf } from "../hooks/usePriceStats";
import { useRingScrub } from "../hooks/useRingScrub";
import { t } from "../i18n";
import { hapticTick } from "../utils/haptics";

/**
 * El reloj del día: la firma visual de la web. Un reloj de pared sin números,
 * porque cada hora está donde la tiene cualquier reloj, con un punto en la hora
 * actual y, marcadas, solo las horas que cuentan.
 *
 * Dos usos con la misma esfera: `PriceClock` (Precios) marca lo barato y lo
 * caro, y al recorrerlo con el dedo enseña el precio de cada hora; `SlotClock`
 * (Consejos) lleva una marca dorada que se arrastra para elegir cuándo poner un
 * aparato. Lo que no cabe en una vuelta va en la segunda (`ClockTurns`).
 */

/** Cuerpo de la cifra central: "0,285" cabe grande; "285,12" (€/MWh), algo menos. */
const valueSize = (text) => (text.length <= 5 ? 70 : text.length === 6 ? 60 : 50);

/** Las doce rayitas, más largas en las 12, las 3, las 6 y las 9. */
function Ticks() {
  const theme = useTheme();
  return Array.from({ length: 12 }, (_, hour) => {
    const quarter = hour % 3 === 0;
    const from = pointAt(RING - 10, hour);
    const to = pointAt(RING - (quarter ? 20 : 15), hour);
    return (
      <line
        key={hour}
        x1={from.x}
        y1={from.y}
        x2={to.x}
        y2={to.y}
        stroke={theme.palette.text.secondary}
        strokeWidth={1.5}
        strokeLinecap="round"
        opacity={quarter ? 0.9 : 0.45}
      />
    );
  });
}

/** El punto de la hora actual, separado de la línea. */
function Dot({ hour }) {
  const theme = useTheme();
  const { x, y } = pointAt(RING, hour);
  return (
    <>
      <circle cx={x} cy={y} r={10.5} fill={theme.palette.background.default} />
      <circle cx={x} cy={y} r={6.5} fill={theme.palette.text.primary} />
    </>
  );
}

function Arc({ from, to, inset = 0, color, width, opacity }) {
  // En un bloque muy corto los márgenes no se cruzan: queda un punto.
  const margin = Math.min(inset, (to - from) / 2 - 0.01);
  return (
    <path
      d={arcPath(from + margin, to - margin)}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      opacity={opacity}
    />
  );
}

/**
 * La esfera: la línea, las rayitas y la cifra del centro. La línea se marca en
 * las horas de esta vuelta; las que no están (ya pasadas, o de otra vuelta) se
 * quedan en una sombra. Es un `slider` para
 * el teclado y los lectores de pantalla: flechas para moverse por las horas.
 */
function ClockFace({ svgRef, turn, top, value, bottom, children, label, valueText, hour, min, max, onStep, onReset, ...rest }) {
  const theme = useTheme();
  const { text } = theme.palette;
  const size = valueSize(value);

  const handleKeyDown = (event) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    if (step) onStep(step);
    else if (event.key === "Escape" && onReset) onReset();
    else return;
    event.preventDefault();
  };

  return (
    <Box
      component="svg"
      ref={svgRef}
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={hour}
      aria-valuetext={valueText}
      onKeyDown={handleKeyDown}
      sx={{
        display: "block",
        width: "100%",
        maxWidth: { xs: SIZE, md: 400 },
        mx: "auto",
        overflow: "visible",
        userSelect: "none",
        cursor: "pointer",
        // Sin el recuadro gris que pone el móvil al tocar.
        WebkitTapHighlightColor: "transparent",
        // Ni el menú que sale al dejar el dedo puesto.
        WebkitTouchCallout: "none",
        // El navegador recuadra el dibujo también al usarlo con el ratón; el
        // foco solo se marca, y en redondo, al llegar con el teclado.
        "&:focus": { outline: "none" },
        "&:focus-visible": { outline: `2px solid ${theme.palette.primary.main}`, borderRadius: "50%" },
      }}
      {...rest}
    >
      <circle cx={CENTER} cy={CENTER} r={RING} fill="none" stroke={alpha(text.primary, 0.1)} strokeWidth={1.5} />
      <Arc from={turn.from} to={turn.to} color={alpha(text.primary, 0.25)} width={1.5} />
      <Ticks />
      {children}
      <g textAnchor="middle" className="tabular" pointerEvents="none">
        <text x={CENTER} y={CENTER - size * 0.56} fontSize={15} fill={text.secondary}>
          {top}
        </text>
        <text
          x={CENTER}
          y={CENTER + size * 0.34}
          fontSize={size}
          fontWeight={300}
          letterSpacing="-0.03em"
          fill={text.primary}
        >
          {value}
        </text>
        <text x={CENTER} y={CENTER + size * 0.34 + 26} fontSize={14} fill={text.secondary}>
          {bottom}
        </text>
      </g>
    </Box>
  );
}

/** El botón que va con el dedo por la línea, con el color del tramo de su hora. */
function Knob({ hour, color }) {
  const theme = useTheme();
  const { x, y } = pointAt(RING, hour);
  return (
    <>
      <circle cx={x} cy={y} r={14} fill={theme.palette.background.default} />
      <circle cx={x} cy={y} r={10} fill={theme.palette.text.primary} />
      <circle cx={x} cy={y} r={5} fill={color} />
    </>
  );
}

/**
 * El tirador de la franja de Consejos: redondo y con flechas a los lados, para
 * que se vea que se arrastra y no parezca un tramo pintado. Las flechas siguen
 * la línea y se apaga la del lado por el que ya no se puede avanzar.
 */
function Grip({ hour, earlier, later }) {
  const theme = useTheme();
  const { x, y } = pointAt(RING, hour);
  const arrow = (side, on) => (
    <path
      d={`M${side * 3.4} -3.6L${side * 7} 0L${side * 3.4} 3.6`}
      fill="none"
      stroke={theme.palette.secondary.contrastText}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={on ? 1 : 0.3}
    />
  );
  return (
    // Girado como la línea en ese punto: "más tarde" queda siempre a su derecha.
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(hour % 12) * 30})`}>
      {/* Dorado como la franja: con un aparato de una hora la tapa casi entera. */}
      <circle r={15.5} fill={theme.palette.background.default} />
      <circle r={13} fill={theme.palette.secondary.main} />
      {arrow(-1, earlier)}
      {arrow(1, later)}
    </g>
  );
}

/** Hasta dónde llega la línea para el dedo o el ratón: unos 44 px de ancho y algo más por fuera. */
const onRing = (radius) => radius > 104 && radius < 184;

/**
 * Las dos vueltas del reloj, si hacen falta: "De 7 a 19 h" y "De 19 a 24 h".
 * Con una sola no sale nada.
 */
export function ClockTurns({ turns, turn, onTurn }) {
  if (turns.length < 2) return null;
  return (
    <Stack direction="row" justifyContent="center" columnGap={2.5} role="group" aria-label={t("common.clock.turns")}>
      {turns.map(({ from, to }, index) => (
        <TextTab key={index} selected={index === turn} onClick={() => onTurn(index)}>
          <span className="tabular">{t("common.clock.turn", { from: Math.floor(from), to })}</span>
        </TextTab>
      ))}
    </Stack>
  );
}

/**
 * El reloj de Precios. `turn` es la vuelta que se ve (`clockTurns`); `now`, la
 * hora actual con decimales (o `null` si no se mira hoy) y `selected`, la hora
 * que se enseña (o `null`).
 *
 * Se recorre con el dedo o pasando el ratón (`onPreview`, la hora bajo el
 * puntero o `null`); al levantar el dedo o hacer clic, la hora se queda
 * (`onSelect`).
 */
export function PriceClock({ rows, turn, now, selected, onSelect, onPreview, ...face }) {
  const theme = useTheme();
  const svg = useRef(null);
  // La última hora por la que ha pasado el dedo.
  const under = useRef(null);
  const marks = clockMarks(rows, turn, now);
  // Las horas que se pueden mirar. Sin repetir: el día del cambio de hora de
  // octubre trae dos veces las 02:00.
  const hours = [...new Set(rows.map((row) => hourOf(row.datetime)))].filter((hour) => now == null || hour >= Math.floor(now));
  const tierAt = (hour) => rows.find((row) => hourOf(row.datetime) === hour)?.tier;
  const current = selected ?? (now == null ? null : Math.floor(now));

  /** La hora de esta vuelta que hay bajo el puntero, o `null` fuera de ella. */
  const hourUnder = (event) => {
    const { dial, radius } = dialAtPointer(svg.current, event);
    const hour = Math.floor(hourInTurn(dial, turn));
    return onRing(radius) && hour < turn.to ? hour : null;
  };

  useRingScrub(svg, {
    hits: (touch) => onRing(dialAtPointer(svg.current, touch).radius),
    onScrub: (touch) => {
      // El dedo se va del ancho de la línea al recorrerla: cuenta solo el giro.
      const hour = Math.floor(hourInTurn(dialAtPointer(svg.current, touch).dial, turn));
      if (hour >= turn.to || hour === under.current) return;
      hapticTick(under.current != null && tierAt(hour) !== tierAt(under.current));
      under.current = hour;
      onPreview(hour);
    },
    onEnd: () => {
      if (under.current != null) onSelect(under.current, { keep: true });
      onPreview(null);
      under.current = null;
    },
  });

  const handleHover = (event) => {
    if (event.pointerType !== "mouse") return;
    onPreview(hourUnder(event));
  };

  const handleClick = (event) => {
    const { radius } = dialAtPointer(svg.current, event);
    const hour = hourUnder(event);
    // Tocar el centro vuelve al principio.
    if (radius < 104) onSelect(null);
    else if (hour != null) onSelect(hour);
  };

  const step = (delta) => {
    // Sin hora elegida se empieza por la primera de esta vuelta.
    const next = current == null ? hours.find((hour) => hour >= turn.from) : hours[hours.indexOf(current) + delta];
    if (next != null) onSelect(next, { keep: true });
  };

  return (
    <ClockFace
      {...face}
      svgRef={svg}
      turn={turn}
      hour={current ?? turn.from}
      min={hours[0]}
      max={hours[hours.length - 1]}
      onStep={step}
      onReset={() => onSelect(null)}
      onClick={handleClick}
      onPointerMove={handleHover}
      onPointerLeave={(event) => event.pointerType === "mouse" && onPreview(null)}
    >
      {now != null && now >= turn.from && <Dot hour={now} />}
      {marks.map((mark, index) => (
        <Arc key={index} {...mark} inset={0.17} color={theme.palette.price[mark.tier]} width={10} />
      ))}
      {selected != null && (
        <Knob hour={selected + 0.5} color={theme.palette.price[tierAt(selected)] ?? theme.palette.text.primary} />
      )}
    </ClockFace>
  );
}

/**
 * El reloj de Consejos: la franja elegida en dorado y lo más caro que queda, en
 * fino, para ver qué se esquiva. La franja se arrastra, sigue al dedo por la
 * línea, va a la hora que se toca o se mueve con las flechas; solo para en
 * `starts`, las horas en las que el aparato cabe. Al arrastrarla más allá de una
 * vuelta sigue en la otra, como la aguja de un reloj.
 */
export function SlotClock({ rows, turn, now, start, end, starts, onStartChange, ...face }) {
  const theme = useTheme();
  const svg = useRef(null);
  const drag = useRef(null);
  const moved = useRef(false);
  const dear = clockMarks(rows, turn, now).filter((mark) => mark.tier === "high");
  const movable = starts.length > 1;
  const half = (end - start) / 2;

  const goTo = (hour, touch) => {
    const nearest = starts.reduce((best, item) => (Math.abs(item - hour) < Math.abs(best - hour) ? item : best));
    if (nearest === start) return;
    if (touch) hapticTick();
    onStartChange(nearest);
  };

  /** Coge la franja: `centre` es la hora de su mitad, que es donde va el tirador. */
  const grab = (dial, centre) => {
    drag.current = { dial, centre };
  };

  /**
   * Lleva la franja con el puntero. Se suma lo que ha girado desde la última
   * vez, y no la hora a la que apunta: así pasa de una vuelta a la otra sin saltos.
   */
  const follow = (event, touch) => {
    const { dial } = dialAtPointer(svg.current, event);
    const centre = drag.current.centre + dialStep(drag.current.dial, dial);
    const first = starts[0] + half;
    const last = starts[starts.length - 1] + half;
    grab(dial, Math.max(first, Math.min(last, centre)));
    goTo(drag.current.centre - half, touch);
  };

  // Con el dedo vale empezar en cualquier punto de la línea: la marca va a él.
  // Si ha cogido la propia marca, de eso se encarga el arrastre.
  useRingScrub(svg, {
    hits: (touch) => onRing(dialAtPointer(svg.current, touch).radius) && !touch.target.closest("[data-mark]"),
    onScrub: (touch) => {
      if (!drag.current) {
        const { dial } = dialAtPointer(svg.current, touch);
        grab(dial, hourInTurn(dial, turn));
      }
      follow(touch, true);
    },
    onEnd: () => {
      drag.current = null;
    },
  });

  const startDrag = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    grab(dialAtPointer(svg.current, event).dial, start + half);
  };

  const moveDrag = (event) => {
    if (!drag.current) return;
    moved.current = true;
    follow(event, event.pointerType !== "mouse");
  };

  const endDrag = () => {
    drag.current = null;
  };

  const handleClick = (event) => {
    // Al soltar un arrastre el navegador también avisa de un clic.
    if (moved.current) return;
    const { dial, radius } = dialAtPointer(svg.current, event);
    if (radius > 104) goTo(hourInTurn(dial, turn) - half);
  };

  return (
    <ClockFace
      {...face}
      svgRef={svg}
      turn={turn}
      hour={start}
      min={starts[0]}
      max={starts[starts.length - 1]}
      onStep={(delta) => {
        const next = starts[starts.indexOf(start) + delta];
        if (next != null) onStartChange(next);
      }}
      onPointerDownCapture={() => {
        moved.current = false;
      }}
      onClick={handleClick}
    >
      {dear.map((mark, index) => (
        <Arc key={index} {...mark} inset={0.07} color={theme.palette.price.high} width={3} opacity={0.8} />
      ))}
      {now != null && now >= turn.from && <Dot hour={now} />}
      <Box
        component="g"
        data-mark=""
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        sx={movable ? { cursor: "grab", touchAction: "none", "&:active": { cursor: "grabbing" } } : undefined}
      >
        {/* Zona de agarre, más ancha que la marca. */}
        <Arc from={start} to={end} color="transparent" width={52} />
        <Arc from={start} to={end} color={theme.palette.background.default} width={20} />
        <Arc from={start} to={end} inset={0.14} color={theme.palette.secondary.main} width={12} />
        {movable && (
          <Grip hour={start + half} earlier={start > starts[0]} later={start < starts[starts.length - 1]} />
        )}
      </Box>
    </ClockFace>
  );
}
