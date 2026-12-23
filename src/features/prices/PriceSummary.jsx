/* eslint-disable react/prop-types */
import { useState } from "react";
import { Box, ButtonBase, Link, Typography } from "@mui/material";
import dayjs from "dayjs";

import { formatPrice } from "./priceFormat";
import { hourLabel, hourOf } from "../../hooks/usePriceStats";
import { TARIFFS, useEnergyPrefs } from "../../hooks/useEnergyPrefs";
import { useNow } from "../../hooks/useNow";
import { PERIODS, allDayValleyReason, currentPeriod, isAllDayValley } from "../../utils/tariffPeriods";
import { ClockTurns, PriceClock } from "../../components/DayClock";
import { bestAhead, clockTurns, turnOf } from "../../components/clockGeometry";
import { PRICE_TIER_LABELS } from "../../theme/tokens";
import { goldLink } from "../../theme/sx";
import { t } from "../../i18n";

const NEXT_HOURS = 6;

/** En euskera e inglés la frase del tramo empieza por su nombre, en minúscula. */
const sentenceCase = (text) => text && text.charAt(0).toLocaleUpperCase() + text.slice(1);

/** El bloque de horas "muy caras" seguidas alrededor del máximo del día. */
const peakBlock = (hours, maxHour) => {
  const index = hours.findIndex((row) => hourOf(row.datetime) === maxHour);
  if (index < 0) return null;
  let from = index;
  let to = index;
  while (from > 0 && hours[from - 1].tier === "high") from -= 1;
  while (to < hours.length - 1 && hours[to + 1].tier === "high") to += 1;
  return { from: hourOf(hours[from].datetime), to: hourOf(hours[to].datetime) + 1 };
};

/** "Lo más caro, de 18:00 a 22:00…", o que ya ha pasado. */
const peakSentence = ({ hours, isToday, max }, units, nowHour) => {
  const block = max && peakBlock(hours, hourOf(max.hour));
  if (!block) return null;
  const past = isToday && block.to <= nowHour;
  if (block.to - block.from === 1) {
    return t(past ? "prices.summary.peakHourPast" : "prices.summary.peakHour", {
      time: max.hour,
      price: formatPrice(max.value, units),
    });
  }
  return t(past ? "prices.summary.peakPast" : "prices.summary.peak", {
    from: hourLabel(block.from),
    to: hourLabel(block.to, { end: true }),
    time: max.hour,
    price: formatPrice(max.value, units),
  });
};

/**
 * El tramo de la tarifa, solo para quien paga por tramos: con PVPC ya va
 * dentro del precio. Con todo el día en valle (fin de semana o festivo) se dice
 * así: "valle hasta las 08:00" se refería al lunes y confundía.
 */
const periodSentence = (day, now, isToday, region) => {
  if (isAllDayValley(day)) {
    return t("prices.summary.valleyAllDay", {
      period: PERIODS.P3.label.toLocaleLowerCase(),
      reason: allDayValleyReason(day),
    });
  }
  if (!isToday) return null;
  const { period, until } = currentPeriod(now, region);
  if (!until) return null;
  return t(dayjs(until).isSame(now, "day") ? "prices.summary.periodUntil" : "prices.summary.periodUntilDay", {
    period: PERIODS[period].label.toLocaleLowerCase(),
    time: dayjs(until).format("HH:mm"),
    day: dayjs(until).format("dddd"),
  });
};

/** Hoy: cómo está ahora y hasta cuándo, lo más caro y lo mejor que viene. */
const todayText = (stats, units, nowHour) => {
  const { hours, horizon, current } = stats;
  const tier = stats.tierOf(current.value);
  const change = horizon.find((row) => hourOf(row.datetime) > nowHour && row.tier !== tier);
  const title = change
    ? t("prices.summary.untilTitle", { tier: PRICE_TIER_LABELS[tier], time: hourLabel(hourOf(change.datetime), { end: true }) })
    : t("prices.summary.restTitle", { tier: PRICE_TIER_LABELS[tier] });

  const lines = [peakSentence(stats, units, nowHour)];
  // Si ya está barato no hay nada mejor que buscar.
  if (tier !== "cheapest") {
    const best = bestAhead(horizon, nowHour);
    const hour = hourOf(best.datetime);
    const params = { time: hourLabel(hour), price: formatPrice(best.value, units) };
    if (hour >= 24) lines.push(t("prices.summary.bestTomorrow", params));
    else if (hour > nowHour) lines.push(t("prices.summary.bestLeft", params));
    // En la última hora del día, decir que es la mejor que queda no dice nada.
    else if (nowHour < hourOf(hours[hours.length - 1].datetime)) lines.push(t("prices.summary.bestNow"));
  }
  return { title, lines };
};

/** Otro día: cuándo es lo más barato y cuándo lo más caro. */
const dayText = (stats, units) => ({
  title: t("prices.summary.lowestTitle", { time: stats.min.hour }),
  lines: [t("prices.summary.lowestPrice", { price: formatPrice(stats.min.value, units) }), peakSentence(stats, units, 0)],
});

/** El tramo seguido al que pertenece una hora: "Muy alto, de 18:00 a 22:00". */
const stretchOf = (row, hours) => {
  const index = hours.indexOf(row);
  let from = index;
  let to = index;
  while (from > 0 && hours[from - 1].tier === row.tier) from -= 1;
  while (to < hours.length - 1 && hours[to + 1].tier === row.tier) to += 1;
  return {
    from: hourLabel(hourOf(hours[from].datetime)),
    to: hourLabel(hourOf(hours[to].datetime) + 1, { end: true }),
  };
};

/** Una hora del reloj: en qué tramo cae y con qué se compara la cifra del centro. */
const hourText = (row, stats, units) => {
  const { current, average, isToday, horizon } = stats;
  const versusNow = isToday && current;
  const lines = [
    t(versusNow ? "prices.summary.vsNow" : "prices.summary.vsAverage", {
      price: formatPrice(versusNow ? current.value : average, units),
    }),
  ];
  return {
    title: t("prices.summary.hourTitle", { tier: PRICE_TIER_LABELS[row.tier], ...stretchOf(row, horizon) }),
    lines,
  };
};

/** "42 % más que ahora", para el centro del reloj: es lo que el dedo no tapa. */
const compareText = (value, reference, versusNow) => {
  // Con precios a cero o negativos el porcentaje no significa nada.
  if (!(reference > 0)) return null;
  const percent = Math.round((value / reference - 1) * 100);
  if (!percent) return t(versusNow ? "prices.summary.sameNow" : "prices.summary.sameAverage");
  return t("prices.summary.compare", { percent: Math.abs(percent), dearer: percent > 0, now: versusNow });
};

/** Titular y frases. */
function SummaryText({ title, lines, hidden }) {
  return (
    <Box
      aria-hidden={hidden || undefined}
      sx={{ gridArea: "1 / 1", visibility: hidden ? "hidden" : "visible" }}
    >
      <Typography
        sx={{ fontSize: { xs: "1.5rem", md: "1.75rem" }, fontWeight: 500, lineHeight: 1.25, letterSpacing: "-0.015em" }}
      >
        {title}
      </Typography>
      <Typography
        color="text.secondary"
        className="tabular"
        sx={{ mt: 1, lineHeight: 1.6, maxWidth: "52ch", textWrap: "pretty" }}
      >
        {lines.filter(Boolean).join(" ")}
      </Typography>
    </Box>
  );
}

/** Las próximas horas en una lista; tocar una la enseña en el reloj. */
function NextHours({ hours, units, selected, onSelect }) {
  return (
    <Box component="section" aria-labelledby="next-hours-heading" sx={{ mt: 3 }}>
      <Typography component="h2" id="next-hours-heading" sx={{ fontWeight: 600 }}>
        {t("prices.summary.next")}
      </Typography>
      <Box component="ul" sx={{ m: 0, mt: 1, p: 0, listStyle: "none" }}>
        {hours.map((row, index) => {
          const hour = hourOf(row.datetime);
          const active = hour === selected;
          return (
            <Box component="li" key={`${row.datetime}-${index}`} sx={{ borderTop: 1, borderColor: "divider" }}>
              <ButtonBase
                className="tabular"
                aria-pressed={active}
                onClick={() => onSelect(hour)}
                sx={{
                  display: "grid",
                  gridTemplateColumns: "62px minmax(0, 1fr) auto",
                  alignItems: "center",
                  width: "100%",
                  minHeight: 46,
                  textAlign: "left",
                }}
              >
                <Typography sx={{ fontWeight: active ? 600 : 400 }}>{hourLabel(hour)}</Typography>
                <Typography color={active ? "text.primary" : "text.secondary"} noWrap>
                  {PRICE_TIER_LABELS[row.tier]}
                </Typography>
                <Typography sx={{ fontWeight: active ? 700 : 500 }}>{formatPrice(row.value, units)}</Typography>
              </ButtonBase>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}

/**
 * La portada de Precios: el reloj del día con el precio de ahora en el centro,
 * lo que hay que saber en un titular y dos frases y, si es hoy, las próximas
 * horas. Todo lo demás (gráfico, tabla, el mes) va debajo.
 */
export function PriceSummary({ stats, units, date }) {
  const { prefs, region } = useEnergyPrefs();
  const now = useNow();
  // La hora que se ha dejado elegida y la que hay ahora mismo bajo el dedo o el ratón.
  const [picked, setPicked] = useState(null);
  const [preview, setPreview] = useState(null);
  // La vuelta del reloj elegida a mano; `null`, la que toque.
  const [chosenTurn, setChosenTurn] = useState(null);

  const { isToday, current, average, horizon, min } = stats;
  if (!min) return null;

  const live = Boolean(isToday && current);
  const nowHour = now.getHours();
  const position = live ? nowHour + now.getMinutes() / 60 : null;
  const shownHour = preview ?? picked;
  // La hora en curso ya es lo que se enseña sin elegir nada, y una elegida que
  // ya ha pasado no está en el reloj.
  const row =
    shownHour == null || (live && shownHour <= nowHour)
      ? null
      : (horizon.find((item) => hourOf(item.datetime) === shownHour) ?? null);

  // Hoy se abre por la vuelta de ahora; otro día, por la de lo más barato, que
  // es de lo que habla el titular.
  const turns = clockTurns(horizon, position);
  const turnIndex = Math.min(chosenTurn ?? (live ? 0 : turnOf(turns, hourOf(min.hour))), turns.length - 1);

  // Tocar la hora elegida, o la de ahora, deshace la elección; al recorrer el
  // reloj con el dedo (`keep`), la hora en la que se levanta se queda.
  const select = (hour, { keep = false } = {}) => {
    setPicked((hour === picked && !keep) || (live && hour === nowHour) ? null : hour);
    // Con las flechas del teclado se pasa de una vuelta a la otra.
    if (hour != null) setChosenTurn(turnOf(turns, hour));
  };

  const reset = () => {
    setPicked(null);
    setChosenTurn(null);
  };

  const changeTurn = (index) => {
    setPicked(null);
    setChosenTurn(index);
  };

  const dayInfo = live ? todayText(stats, units, nowHour) : dayText(stats, units);
  if (prefs.tariff === TARIFFS.PERIODS) {
    dayInfo.lines.push(sentenceCase(periodSentence(isToday ? now : new Date(date), now, isToday, region)));
  }

  const shown = row ? row.value : live ? current.value : average;
  const price = formatPrice(shown, units);
  // Con o sin impuestos, siempre dicho junto a la cifra: no coincide con la
  // que publica Red Eléctrica y hay que saber por qué. Al recorrer las horas
  // la unidad ya se sabe y lo que cambia es la comparación.
  const unitsText = `${units} ${t(prefs.withTaxes ? "supply.withTaxes" : "supply.withoutTaxes")}`;
  const compare = row && compareText(row.value, live ? current.value : average, live);
  const top = row
    ? t(shownHour >= 24 ? "prices.summary.atTomorrow" : "prices.summary.at", { time: hourLabel(shownHour) })
    : t(live ? "prices.summary.now" : "prices.summary.dayAverage");
  const upcoming = live ? horizon.filter((item) => hourOf(item.datetime) > nowHour).slice(0, NEXT_HOURS) : [];

  return (
    <Box
      component="section"
      aria-label={t("prices.summary.label")}
      sx={{
        display: "grid",
        columnGap: 9,
        rowGap: 3.5,
        alignItems: "center",
        gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 5fr) minmax(0, 6fr)" },
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <PriceClock
          rows={horizon}
          turn={turns[turnIndex]}
          now={position}
          selected={row ? shownHour : null}
          onSelect={select}
          onPreview={setPreview}
          top={top}
          value={price}
          bottom={compare || unitsText}
          label={t("prices.summary.clock")}
          valueText={[top, `${price} ${unitsText}`, (row || live) && PRICE_TIER_LABELS[stats.tierOf(shown)], compare]
            .filter(Boolean)
            .join(", ")}
        />
        <ClockTurns turns={turns} turn={turnIndex} onTurn={changeTurn} />
      </Box>

      <Box sx={{ minWidth: 0 }}>
        {/* Los dos textos ocupan el mismo sitio: al recorrer las horas, lo de
            debajo no sube ni baja. */}
        <Box aria-live="polite" sx={{ display: "grid" }}>
          <SummaryText {...dayInfo} hidden={Boolean(row)} />
          {row && <SummaryText {...hourText(row, stats, units)} />}
        </Box>
        <Box sx={{ mt: 1, minHeight: 32, display: "flex", alignItems: "center" }}>
          {picked != null && (!live || picked > nowHour) ? (
            <Link component="button" type="button" onClick={reset} sx={goldLink}>
              {t(live ? "prices.summary.backNow" : "prices.summary.backDay")}
            </Link>
          ) : (
            <Typography variant="body2" color="text.secondary">
              {t("prices.summary.tapHint")}
            </Typography>
          )}
        </Box>
        {upcoming.length > 0 && (
          <NextHours hours={upcoming} units={units} selected={row ? shownHour : null} onSelect={select} />
        )}
      </Box>
    </Box>
  );
}

export default PriceSummary;
