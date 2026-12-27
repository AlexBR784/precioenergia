/* eslint-disable react/prop-types */
import { useMemo, useRef, useState } from "react";
import { Box, Link, Typography } from "@mui/material";
import dayjs from "dayjs";

import { daySummary } from "./daySummary";
import { formatPrice, formatPriceWithUnits } from "./priceFormat";
import { PriceProfile } from "../../components/DayProfile";
import { hourLabel, hourOf } from "../../hooks/usePriceStats";
import { TARIFFS, useEnergyPrefs } from "../../hooks/useEnergyPrefs";
import { useNow } from "../../hooks/useNow";
import { sectionHref } from "../../hooks/useSection";
import { PERIODS, allDayValleyReason, currentPeriod, isAllDayValley } from "../../utils/tariffPeriods";
import { STATE_COLORS } from "../../theme/tokens";
import { goldLink, headline } from "../../theme/sx";
import { t } from "../../i18n";

/** En euskera e inglés la frase del tramo empieza por su nombre, en minúscula. */
const sentenceCase = (text) => text && text.charAt(0).toLocaleUpperCase() + text.slice(1);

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

/** "135 % más que ahora" (o que la media, si no se mira hoy). */
const compareText = (value, reference, versusNow) => {
  // Con precios a cero o negativos el porcentaje no significa nada.
  if (!(reference > 0)) return null;
  const percent = Math.round((value / reference - 1) * 100);
  if (!percent) return t(versusNow ? "prices.summary.sameNow" : "prices.summary.sameAverage");
  return t("prices.summary.compare", { percent: Math.abs(percent), dearer: percent > 0, now: versusNow });
};

/** "3–6 y 12–17 h", o "mañana, 1–6 h" cuando ya son de mañana. */
const hoursText = (stretches) => {
  const and = t("tips.insights.and");
  const list = (items, key) =>
    items.length ? t(key, { range: items.map(({ from, to }) => `${from % 24}–${to % 24 || 24}`).join(and) }) : null;
  return [
    list(stretches.filter(({ from }) => from < 24), "prices.summary.hours"),
    list(stretches.filter(({ from }) => from >= 24), "prices.summary.hoursTomorrow"),
  ]
    .filter(Boolean)
    .join(and);
};

const averageOf = (rows) => rows.reduce((sum, row) => sum + row.value, 0) / rows.length;

/** Algo más pequeño en una pantalla de 320 px, para no pasar a otra línea y mover lo de debajo. */
const FITS = "clamp(0.875rem, 4.3vw, 1rem)";

/** Una fila de lo que hay que recordar, con el color que lleva en la línea. */
function Row({ state, label, children }) {
  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "space-between",
        gap: 2,
        py: 1.5,
        borderTop: 1,
        borderColor: "divider",
      }}
    >
      <Typography component="dt" sx={{ display: "flex", alignItems: "center", gap: 1.25, fontWeight: 500, flexShrink: 0 }}>
        <Box
          component="span"
          aria-hidden="true"
          sx={{ width: 14, height: 3, borderRadius: 1, bgcolor: STATE_COLORS[state] }}
        />
        {label}
      </Typography>
      <Typography component="dd" className="tabular" sx={{ m: 0, textAlign: "right" }}>
        {children}
      </Typography>
    </Box>
  );
}

/**
 * La portada de Precios: una frase que contesta ("Luz barata hasta las 16:00"),
 * el precio de ahora y la línea del día, que se lee de izquierda a derecha.
 * Debajo, solo las horas que hay que recordar.
 *
 * Al recorrer la línea, la frase y el precio pasan a ser los de esa hora: ocupan
 * lo mismo, así que nada salta de sitio, y el dedo no los tapa.
 */
export function PriceSummary({ stats, units, date }) {
  const { prefs, region } = useEnergyPrefs();
  const now = useNow();
  const profile = useRef(null);
  // La hora que se ha dejado elegida y la que hay ahora mismo bajo el dedo o el
  // ratón, por su sitio en el día: de noche la línea se va desplazando.
  const [picked, setPicked] = useState(null);
  const [preview, setPreview] = useState(null);
  const summary = useMemo(() => daySummary(stats), [stats]);
  if (!summary) return null;

  const { isToday, isFlat, current, average, hours, line } = stats;
  const { nowSlot, main, changesAt, cheap, dear, best } = summary;
  const live = nowSlot != null;
  const position = live ? line.findIndex((row) => row.slot === nowSlot) + now.getMinutes() / 60 : null;

  const find = (slot) => (slot == null || slot === nowSlot ? null : (line.find((row) => row.slot === slot) ?? null));
  // La hora en curso ya es lo que se enseña sin elegir nada.
  const pinned = find(picked);
  const row = preview == null ? pinned : find(preview);

  // Tocar la hora elegida, o la de ahora, deshace la elección; al recorrer la
  // línea con el dedo (`keep`), la hora en la que se levanta se queda.
  const select = (next, { keep = false } = {}) =>
    setPicked(!next || next.slot === nowSlot || (next.slot === picked && !keep) ? null : next.slot);

  const reset = () => {
    setPicked(null);
    // El enlace desaparece: el foco se queda en la línea, no se pierde.
    profile.current?.focus({ preventScroll: true });
  };

  const when = () => {
    if (row) return t("prices.summary.at", { time: hourLabel(hourOf(row.datetime)) });
    if (isFlat) return t("prices.summary.allDay");
    if (!live) return t("prices.summary.range", { from: hourLabel(main.from), to: hourLabel(main.to, { end: true }) });
    if (changesAt == null) return t("prices.summary.restOfDay");
    return t("prices.summary.until", { time: hourLabel(changesAt, { end: true }) });
  };

  // Con o sin impuestos, siempre dicho junto a la cifra: no coincide con la que
  // publica Red Eléctrica y hay que saber por qué. Al recorrer las horas ya se
  // sabe, y lo que cambia es la comparación.
  const taxes = t(prefs.withTaxes ? "supply.withTaxes" : "supply.withoutTaxes");
  const onAverage = !live && main.rows.length > 1;
  const note = row
    ? compareText(row.value, live ? current.value : average, live)
    : onAverage
      ? t("prices.summary.onAverage", { taxes })
      : taxes;

  const state = t(`prices.summary.states.${row ? row.state : main.state}`);
  const price = formatPriceWithUnits(row ? row.value : live ? current.value : averageOf(main.rows), units);
  const tomorrow = row && row.slot >= hours.length;
  const period =
    prefs.tariff === TARIFFS.PERIODS && sentenceCase(periodSentence(isToday ? now : new Date(date), now, isToday, region));

  const windows = [
    { state: "cheap", label: t("prices.summary.cheap"), stretches: cheap },
    { state: "dear", label: t("prices.summary.dear"), stretches: dear },
  ]
    .filter(({ stretches }) => stretches.length)
    .sort((a, b) => a.stretches[0].from - b.stretches[0].from);
  const bestHour = best && hourOf(best.datetime);

  return (
    <Box
      component="section"
      aria-label={t("prices.summary.label")}
      sx={{
        display: "grid",
        columnGap: 9,
        gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) minmax(0, 400px)" },
        gridTemplateAreas: { xs: '"answer" "line" "hours"', md: '"answer hours" "line line"' },
        alignItems: "end",
      }}
    >
      <Box sx={{ gridArea: "answer", minWidth: 0 }}>
        <Typography component="h2" className="tabular" sx={headline}>
          <Box component="span" sx={{ display: "block", color: STATE_COLORS[row ? row.state : main.state] }}>
            {state}{" "}
          </Box>
          <Box
            component="span"
            sx={{
              display: "flex",
              alignItems: "baseline",
              justifyContent: { xs: "space-between", sm: "flex-start" },
              columnGap: { xs: 1, sm: 3 },
            }}
          >
            {when()}
            {pinned && row === pinned && (
              <Link
                component="button"
                type="button"
                onClick={reset}
                sx={{ ...goldLink, flexShrink: 0, fontSize: FITS, lineHeight: 1.5, letterSpacing: 0 }}
              >
                {t(live ? "prices.summary.backNow" : "prices.summary.backDay")}
              </Link>
            )}
          </Box>
        </Typography>
        <Typography className="tabular" sx={{ mt: 1.5, fontSize: "1.25rem", lineHeight: 1.4 }}>
          {price}{" "}
          <Typography component="span" color="text.secondary" sx={{ fontSize: FITS }}>
            {note}
          </Typography>
        </Typography>
        {period && (
          <Typography color="text.secondary" className="tabular" sx={{ mt: 0.5 }}>
            {period}
          </Typography>
        )}
      </Box>

      <Box sx={{ gridArea: "line", minWidth: 0, mt: { xs: 2, md: 4 } }}>
        <PriceProfile
          boxRef={profile}
          rows={line}
          now={position}
          selected={row}
          onSelect={select}
          onPreview={(next) => setPreview(next ? next.slot : null)}
          format={(value) => formatPrice(value, units)}
          label={t("prices.summary.line")}
          valueText={`${state} ${tomorrow ? `${t("common.days.tomorrow").toLocaleLowerCase()}, ` : ""}${when()}, ${price}${note ? `, ${note}` : ""}`}
        />
      </Box>

      <Box sx={{ gridArea: "hours", minWidth: 0, mt: { xs: 2, md: 0 } }}>
        {isFlat && (
          <Box sx={{ py: 1.5, borderTop: 1, borderColor: "divider" }}>
            <Typography sx={{ fontWeight: 500 }}>{t("tips.insights.flatTitle")}</Typography>
            <Typography color="text.secondary" className="tabular" sx={{ mt: 0.5, textWrap: "pretty" }}>
              {t("tips.insights.flatBody", { spread: formatPriceWithUnits(stats.max.value - stats.min.value, units) })}
            </Typography>
          </Box>
        )}
        {(windows.length > 0 || best) && (
          <Box component="dl" sx={{ m: 0 }}>
            {windows.map(({ state: kind, label, stretches }) => (
              <Row key={kind} state={kind} label={label}>
                {hoursText(stretches)}
              </Row>
            ))}
            {best && (
              <Row state={best.state} label={t("prices.summary.best")}>
                {best.slot === nowSlot
                  ? t("prices.summary.bestIsNow")
                  : hoursText([{ from: bestHour, to: bestHour + 1 }])}
              </Row>
            )}
          </Box>
        )}
        <Box sx={{ py: 1.5, borderTop: 1, borderColor: "divider" }}>
          <Link href={sectionHref("tips")} sx={goldLink}>
            {t("prices.summary.toTips")}
          </Link>
        </Box>
      </Box>
    </Box>
  );
}

export default PriceSummary;
