/* eslint-disable react/prop-types */
import { useMemo, useState } from "react";
import { Box, Button, Link, Stack, Typography } from "@mui/material";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import CheckIcon from "@mui/icons-material/Check";
import EventIcon from "@mui/icons-material/EventAvailableOutlined";
import ShareIcon from "@mui/icons-material/ShareOutlined";

import { usePowerKw } from "../../hooks/usePowerKw";
import { useNow } from "../../hooks/useNow";
import { hourLabel, hourOf } from "../../hooks/usePriceStats";
import { sectionHref } from "../../hooks/useSection";
import { downloadIcs } from "../../utils/calendar";
import { shareText } from "../../utils/share";
import { PERIODS } from "../../utils/tariffPeriods";
import { SlotProfile } from "../../components/DayProfile";
import TextTab from "../../components/TextTab";
import { goldLink, headline, lead } from "../../theme/sx";
import { formatPriceWithUnits } from "../prices/priceFormat";
import { APPLIANCE_IDS, OTHER, applianceLabel, kmOf, usageOf } from "./appliances";
import { advise, deadlineOf, slotsOf } from "./bestTime";
import CarDetails from "./CarDetails";
import CustomFields from "./CustomFields";
import TariffNote from "./TariffNote";
import { MAX_HOURS, useAppliance } from "./useAppliance";
import { euros, roughly } from "./money";
import { t } from "../../i18n";
import { capitalize, formatNumber } from "../../i18n/format";
import Hint from "../../guide/Hint";

/** Hasta esta hora sigue siendo "esta noche": las 6 de la madrugada, en la cuenta de `rows`. */
const DAWN = 30;

/** El tramo de una franja, dicho por lo que cuesta; si coge varios, del más barato al más caro. */
const periodText = (rows) => {
  const periods = [...new Set(rows.map((row) => row.period))].sort().reverse();
  if (periods.length === 1) return t(`tips.when.in${periods[0]}`);
  const [from, to] = [periods[0], periods[periods.length - 1]].map((period) => PERIODS[period].label.toLocaleLowerCase());
  return capitalize(t("tips.when.between", { from, to }));
};

/**
 * "Cuándo poner cada aparato": se elige qué y sale la mejor hora de las próximas
 * 24, con lo que cuesta y lo que se ahorra frente a ponerlo ahora mismo, que es
 * lo que haría cualquiera. Lo que hay que poner a mano se aconseja de día; de
 * madrugada, solo lo que se deja programado (`appliances.js`).
 *
 * En la línea va marcada en dorado: si no viene bien, la marca se lleva a otra
 * hora, también de madrugada, y se ve cuánto cambia; el calendario y compartir
 * van siempre con la hora marcada.
 *
 * `rows` son las horas entre las que se elige (`nextHours.js`). Con precio por
 * tramos y sin los del contrato (`priced`, false) se sabe cuándo, pero no cuánto.
 * Con PVPC (`pvpc`), al coche se le dice también si el fin de semana saldrá mejor.
 */
export function WhenToRun({ rows, units, priced = true, pvpc = false }) {
  const now = useNow();
  const nowHour = now.getHours();

  const { choice, updateChoice } = useAppliance();
  // La potencia se comparte con la columna "1 h a X kW" de Precios.
  const { powerKw, setPowerKw } = usePowerKw();
  // La hora a la que se ha llevado la marca; `null`, la que se aconseja.
  const [chosenStart, setChosenStart] = useState(null);
  const [copied, setCopied] = useState(false);
  const [calendarButton, setCalendarButton] = useState(null);
  // La pista del calendario espera a que se elija algo: al abrir la sección
  // taparía justo la respuesta.
  const [touched, setTouched] = useState(false);

  const isCar = choice.id === "ev";
  const isBike = choice.id === "bike";
  const isOther = choice.id === OTHER;

  // Con "Otro", si quedan menos horas de las pedidas se usan las que hay, sin pisar
  // lo que se eligió. Un aparato no se acorta: media lavadora no existe.
  const left = rows.filter((row) => hourOf(row.datetime) >= nowHour).length;
  const maxHours = Math.max(1, Math.min(MAX_HOURS, left));
  const hours = Math.min(choice.hours, maxHours);

  const usage = useMemo(() => usageOf({ ...choice, hours }, powerKw), [choice, hours, powerKw]);
  // El coche hace falta a una hora: si no da tiempo a todo, se enchufa ya y se carga lo que quepa.
  const deadline = isCar ? deadlineOf({ ready: choice.ready, nowHour, hours: usage.loads.length }) : Infinity;
  const loads = useMemo(
    () => usage.loads.slice(0, Math.min(deadline - nowHour, rows.length)),
    [usage, deadline, nowHour, rows]
  );
  const fallsShort = loads.length < usage.loads.length;

  const slots = useMemo(() => slotsOf(rows, loads, nowHour), [rows, loads, nowHour]);
  const advice = useMemo(
    // Sin saber lo que cuesta cada tramo, un céntimo tampoco se sabe: solo valen los empates.
    () => advise(slots, { nowHour, alone: usage.alone, deadline, ...(priced ? {} : { margin: 0 }) }),
    [slots, nowHour, usage, deadline, priced]
  );
  const { best } = advice;
  // Si la hora elegida ya no vale (ha pasado, o lo de ahora no cabe), la aconsejada.
  const slot = slots.find((item) => item.start === chosenStart) ?? best;
  const isBest = slot === best;
  const starts = useMemo(() => slots.map((item) => item.start), [slots]);

  /** "De 15:00 a 17:00" a las 15:25 sería una hora que ha pasado. */
  const startsNow = (item) => item?.start === nowHour;
  const nowColumn = rows.findIndex((row) => row.isNow);
  const position = nowColumn < 0 ? null : nowColumn + now.getMinutes() / 60;
  // Por tramos, el fin de semana todo cuesta igual: una línea recta no dice nada, ni hay nada que elegir.
  const allSame = rows.every((row) => row.value === rows[0].value);

  const chooseStart = (hour) => {
    setTouched(true);
    setChosenStart(hour === best.start ? null : hour);
  };

  const change = (patch) => {
    setTouched(true);
    setChosenStart(null);
    updateChoice(patch);
    if (patch.id !== OTHER) setPowerKw(usageOf({ ...choice, ...patch }, powerKw).kw);
  };

  /** Siempre dos líneas, el día y la hora, para que al mover la marca no salte nada. */
  const titleOf = (item) => {
    if (startsNow(item) && item === best) {
      return [t("tips.when.rightNow"), fallsShort ? t("prices.summary.until", { time: hourLabel(item.end) }) : t("tips.when.goodTime")];
    }
    const day =
      item.start < 24 ? t("common.days.today") : t(item.start < DAWN ? "tips.when.tonight" : "common.days.tomorrow");
    return [
      `${day},`,
      startsNow(item)
        ? t("tips.when.rightNow").toLocaleLowerCase()
        : t("tips.when.range", { from: hourLabel(item.start), to: hourLabel(item.end, { end: true }) }),
    ];
  };

  const priceText = (item) => {
    if (!priced) return periodText(item.rows);
    const cost = roughly(item.cost);
    if (!isCar) return t("tips.when.costLine", { cost });
    const km = fallsShort ? Math.round(kmOf(loads.reduce((sum, load) => sum + load, 0)) / 10) * 10 : choice.km;
    return t("tips.when.carLine", { km: formatNumber(km), cost });
  };

  /** Una franja frente a otra: "Son 0,22 € menos que ahora". Si no se sabe lo que cuesta, sin la cifra. */
  const versus = (item, other) => {
    const difference = Number((item.cost - other.cost).toFixed(priced ? 2 : 6));
    return t("tips.when.versus", {
      sign: Math.sign(difference),
      amount: priced ? euros(Math.abs(difference)) : null,
      time: startsNow(other) ? null : hourLabel(other.start),
    });
  };

  /** Lo que se gana con la aconsejada y qué hacer si no puede esperar. */
  const whyBest = () => {
    const { now: rightNow, today } = advice;
    const saves = rightNow ? rightNow.cost - best.cost : 0;
    if (fallsShort) return t("tips.when.fallsShort", { km: formatNumber(choice.km), hours: usage.loads.length });
    if (isBike) return t("tips.when.bike", { amount: priced && saves >= 0.01 ? euros(saves) : null });
    if (startsNow(best)) return t("tips.when.noWait");
    // El día que se adelanta el reloj falta una hora y, en Canarias, puede ser la de ahora.
    if (!rightNow) return null;
    // De madrugada puede salir mejor ya mismo, pero no es hora de poner nada.
    if (saves < -0.005) return t("tips.when.bestDaytime");
    // Solo si lo de hoy ahorra algo: a las 22:00, "hoy mejor a las 22:00" no dice nada.
    const sooner = today && !startsNow(today) && !isCar && rightNow.cost - today.cost >= 0.02;
    return [versus(best, rightNow), sooner && t("tips.when.sooner", { time: hourLabel(today.start) })].filter(Boolean).join(" ");
  };

  /** De qué consumo sale el coste: "≈ 1 kWh en 2 h, 0,219 €/kWh de media" o, a mano, "2 h a 2 kW". */
  const load = isOther
    ? t("tips.when.costContext", { hours, kw: formatNumber(powerKw) })
    : t("tips.when.energy", { kwh: formatNumber(usage.kwh, { maximumFractionDigits: 2 }), hours: loads.length });
  const detailOf = (item) => {
    const average = item.rows.reduce((sum, row) => sum + row.value, 0) / item.rows.length;
    return `${load}, ${t("tips.when.average", { price: formatPriceWithUnits(average, units) })}`;
  };

  const taskName = isOther ? t("tips.when.genericAppliance", { kw: formatNumber(powerKw) }) : applianceLabel(choice.id);
  const said = (item) => titleOf(item).join(" ");

  // Compartir con el menú del sistema (WhatsApp…) o, en escritorio, copiar.
  const share = async () => {
    const text = [`${taskName}: ${said(slot)}`, priceText(slot), priced && detailOf(slot)].filter(Boolean).join("\n");
    const result = await shareText({ title: t("tips.when.shareTitle"), text });
    if (result === "copied") {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  // Evento con aviso 10 minutos antes: sustituye a una notificación.
  const addToCalendar = () => {
    const start = new Date(now);
    start.setHours(slot.start, 0, 0, 0);
    const end = new Date(start);
    end.setHours(start.getHours() + loads.length);
    downloadIcs(`${taskName} ${hourLabel(slot.start)}.ics`, {
      // "Hora barata" solo si lo es: a la hora elegida a mano, el aparato y ya.
      title: isBest ? t("tips.when.calendarTitle", { task: taskName }) : taskName,
      start,
      end,
      description: [priceText(slot), priced && detailOf(slot)].filter(Boolean).join("\n"),
    });
  };

  return (
    <Box component="section" aria-labelledby="when-heading">
      <Typography variant="h2" component="h2" id="when-heading">
        {t("tips.when.title")}
      </Typography>
      <TariffNote />

      <Stack
        direction="row"
        flexWrap="wrap"
        useFlexGap
        columnGap={2.5}
        sx={{ mt: 1 }}
        role="group"
        aria-label={t("tips.when.appliance")}
      >
        {APPLIANCE_IDS.map((id) => (
          <TextTab key={id} selected={id === choice.id} onClick={() => change({ id })}>
            {applianceLabel(id)}
          </TextTab>
        ))}
        <TextTab
          selected={isOther}
          aria-expanded={isOther}
          aria-controls="when-custom"
          onClick={() => change({ id: OTHER })}
        >
          {applianceLabel(OTHER)}
        </TextTab>
      </Stack>

      {isOther && (
        <CustomFields
          id="when-custom"
          hours={hours}
          maxHours={maxHours}
          onHoursChange={(value) => change({ id: OTHER, hours: value })}
          powerKw={powerKw}
          onPowerChange={setPowerKw}
        />
      )}

      {/* --- Respuesta: cuándo, cuánto y por qué; debajo, dónde cae en las próximas horas. --- */}
      {slot ? (
        <Box sx={{ mt: { xs: 3, md: 4 } }}>
          <Box aria-live="polite" className="tabular">
            <Typography component="h3" sx={headline}>
              {titleOf(slot).map((line) => (
                <Box key={line} component="span" sx={{ display: "block" }}>
                  {line}{" "}
                </Box>
              ))}
            </Typography>
            <Typography sx={lead}>{priceText(slot)}</Typography>
            {/* La frase de la mejor hora, que es la más larga, deja siempre su
                hueco: al mover la marca, lo de debajo no salta. */}
            <Box
              sx={{
                mt: 0.5,
                display: "grid",
                color: "text.secondary",
                maxWidth: "65ch",
                textWrap: "pretty",
                "& > *": { gridArea: "1 / 1" },
              }}
            >
              <Typography aria-hidden={!isBest} sx={{ visibility: isBest ? "visible" : "hidden" }}>
                {whyBest()}
              </Typography>
              {!isBest && <Typography>{versus(slot, best)}</Typography>}
            </Box>
          </Box>

          {!allSame && (
            <>
              <Box sx={{ mt: { xs: 1, md: 4 } }}>
                <SlotProfile
                  rows={rows}
                  now={position}
                  start={slot.start}
                  end={slot.end}
                  starts={starts}
                  onStartChange={chooseStart}
                  onReset={() => setChosenStart(null)}
                  label={t("tips.when.startTime")}
                  valueText={`${said(slot)}. ${priceText(slot)}`}
                />
              </Box>
              {/* Pegado a la línea: es donde se busca cómo cambiar la hora. */}
              <Box sx={{ minHeight: 44, display: "flex", alignItems: "center" }}>
                {isBest ? (
                  <Typography variant="body2" color="text.secondary">
                    {starts.length > 1 && t("tips.when.dragHint")}
                  </Typography>
                ) : (
                  <Link component="button" type="button" onClick={() => setChosenStart(null)} sx={goldLink}>
                    {startsNow(best) ? t("prices.summary.backNow") : t("tips.when.backBest", { time: hourLabel(best.start) })}
                  </Link>
                )}
              </Box>
            </>
          )}

          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ ml: -0.5, mt: allSame ? 1.5 : 0 }}>
            {/* Un aviso para algo que ya toca no sirve. */}
            {!startsNow(slot) && (
              <Button ref={setCalendarButton} size="small" onClick={addToCalendar} startIcon={<EventIcon />} sx={{ minHeight: 44 }}>
                {t("tips.when.calendar")}
              </Button>
            )}
            <Hint id="calendar" anchor={calendarButton} enabled={touched} />
            <Button
              size="small"
              onClick={share}
              startIcon={copied ? <CheckIcon /> : navigator.share ? <ShareIcon /> : <ContentCopyIcon />}
              sx={{ minHeight: 44 }}
            >
              {copied ? t("common.actions.copied") : navigator.share ? t("common.actions.share") : t("common.actions.copy")}
            </Button>
          </Stack>

          {/* De dónde sale el coste. El del coche lo dicen sus datos. */}
          <Typography variant="body2" color="text.secondary" component="div" className="tabular" sx={{ maxWidth: "65ch", textWrap: "pretty" }}>
            {priced && !isCar && <div>{detailOf(slot)}</div>}
            {slot.rows.some((row) => row.estimated) && <div>{t("tips.when.estimated")}</div>}
            {!priced && (
              <Link href={sectionHref("bill")} sx={{ ...goldLink, display: "inline-flex", alignItems: "center", minHeight: 44 }}>
                {t("tips.when.addPrices")}
              </Link>
            )}
          </Typography>
        </Box>
      ) : (
        <Box aria-live="polite" sx={{ mt: 2.5, pt: 2.5, borderTop: 1, borderColor: "divider" }}>
          <Typography color="text.secondary" sx={{ maxWidth: "65ch", textWrap: "pretty" }}>
            {t("tips.when.none", { hours: loads.length })}
          </Typography>
        </Box>
      )}

      {isCar && (
        <CarDetails
          wait={
            slot && priced && !fallsShort
              ? { best, later: advice.later, laterText: advice.later && said(advice.later), loads, pvpc }
              : null
          }
          choice={choice}
          kwh={usage.kwh}
          hours={usage.loads.length}
          onChange={change}
        />
      )}
    </Box>
  );
}

export default WhenToRun;
