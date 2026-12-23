/* eslint-disable react/prop-types */
import { useMemo, useState } from "react";
import {
  Box,
  Button,
  IconButton,
  InputAdornment,
  Link,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import RemoveIcon from "@mui/icons-material/Remove";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import CheckIcon from "@mui/icons-material/Check";
import EventIcon from "@mui/icons-material/EventAvailableOutlined";
import ShareIcon from "@mui/icons-material/ShareOutlined";

import { usePowerKw, readStoredPower } from "../../hooks/usePowerKw";
import { TARIFFS, useEnergyPrefs } from "../../hooks/useEnergyPrefs";
import { useNow } from "../../hooks/useNow";
import { downloadIcs } from "../../utils/calendar";
import { shareText } from "../../utils/share";
import { hourLabel, hourOf } from "../../hooks/usePriceStats";
import { ClockTurns, SlotClock } from "../../components/DayClock";
import { clockTurns, turnOf } from "../../components/clockGeometry";
import TextTab from "../../components/TextTab";
import { goldLink } from "../../theme/sx";
import { findRanges, formatRangeLabel, rangeStatus } from "../prices/cheapRanges";
import { euroCost, formatEuros, formatPriceWithUnits } from "../prices/priceFormat";
import { t } from "../../i18n";
import { formatNumber } from "../../i18n/format";
import Hint from "../../guide/Hint";

/**
 * Aparatos típicos de una casa, con lo que dura y lo que gasta (kWh) cada uso.
 * Un particular no sabe que su lavadora son "2 kW": sabe que tiene lavadora.
 * "Otro" deja poner duración y potencia a mano.
 *
 * Se guarda el gasto y no la potencia de la placa: una lavadora de 2 kW solo
 * los pide mientras calienta el agua. Contarlos las dos horas daba 4 kWh por
 * lavado, cuatro veces lo real, y un coste y un ahorro igual de inflados.
 *
 * Lavadora, lavavajillas, secadora y horno: media por uso de los análisis de la
 * OCU (1,03 · 0,76 · 2,0 · 0,9 kWh). Termo: calentar unos 80 L. Coche: 4 h en
 * un cargador de casa de 7,4 kW.
 * https://www.ocu.org/vivienda-y-energia/equipamiento-hogar/consejos/electrodomesticos-cuanto-consumen
 */
const APPLIANCES = [
  { id: "washer", hours: 2, kwh: 1 },
  { id: "dishwasher", hours: 2, kwh: 0.8 },
  { id: "dryer", hours: 1, kwh: 2 },
  { id: "oven", hours: 1, kwh: 0.9 },
  { id: "heater", hours: 3, kwh: 4.5 },
  { id: "ev", hours: 4, kwh: 29.6 },
].map((appliance) => ({
  ...appliance,
  /** Potencia media durante el uso: con ella se calcula el coste por horas. */
  kw: appliance.kwh / appliance.hours,
  get label() {
    return t(`tips.when.appliances.${appliance.id}`);
  },
}));

/**
 * Potencias que pone un aparato (las de ahora y las de antes: 2, 1,5 y 2,5 kW).
 * Cualquier otra guardada la escribió el usuario, y entonces se abre en "Otro".
 */
const PRESET_KW = new Set([...APPLIANCES.map((appliance) => appliance.kw), 2, 1.5, 2.5]);

const initialAppliance = () => {
  const { value, isCustom } = readStoredPower();
  return isCustom && !PRESET_KW.has(value) ? null : APPLIANCES[0].id;
};

const MAX_HOURS = 12;
/**
 * La referencia del ahorro: la hora a la que se pondría sin pensarlo, al
 * llegar a casa. Antes se comparaba con la peor franja del día, que nadie
 * elige a propósito, y salían ahorros del 90 % que no se iban a dar.
 */
const HOME_HOUR = 19;

/** Coste de empezar a una hora concreta, si la franja entera cabe en el día. */
const costFrom = (energyCost, startHour, hours, kw) => {
  const slice = energyCost.filter((item) => {
    const hour = hourOf(item.datetime);
    return hour >= startHour && hour < startHour + hours;
  });
  if (slice.length !== hours) return null;
  return euroCost(slice.reduce((sum, item) => sum + item.value, 0), kw);
};

/**
 * "Cuándo poner cada aparato": eliges qué quieres poner y el reloj marca en
 * dorado la mejor hora para empezar, con lo que cuesta y lo que ahorras en
 * euros frente a ponerlo al llegar a casa. Si esa hora no viene bien, la marca
 * se lleva a otra y se ve cuánto más cuesta; el calendario y compartir van
 * siempre con la hora marcada.
 *
 * Con el día de hoy siempre se mira desde ahora; para el resto, "Mañana". Por la
 * noche, `rows` sigue con las primeras horas de mañana y también cuentan.
 *
 * Abre Consejos, así que `divider` solo se pide si lleva algo encima. Mientras
 * no se sepa que la tarifa es PVPC, el subtítulo dice para cuál son los números.
 */
export function WhenToRun({ energyCost, rows, units, isToday, date, divider = false, onShowTomorrow }) {
  const { prefs } = useEnergyPrefs();
  // El aparato elegido, o `null` con "Otro" (duración y potencia a mano).
  const [applianceId, setApplianceId] = useState(initialAppliance);
  const [hours, setHours] = useState(2);
  // La hora a la que se ha llevado la marca; `null`, la mejor.
  const [chosenStart, setChosenStart] = useState(null);
  const [copied, setCopied] = useState(false);
  const [calendarButton, setCalendarButton] = useState(null);
  // La pista del calendario espera a que se elija algo: al abrir la sección
  // taparía justo la respuesta.
  const [touched, setTouched] = useState(false);

  // La potencia se comparte con la columna "1 h a X kW" de Precios.
  const { powerKw, setPowerKw } = usePowerKw();
  const [powerText, setPowerText] = useState(() => String(readStoredPower().value).replace(".", ","));

  const now = useNow();
  const currentHour = now.getHours();

  const maxHours = useMemo(() => {
    const available = isToday ? rows.filter((item) => hourOf(item.datetime) >= currentHour).length : rows.length;
    return Math.max(1, Math.min(MAX_HOURS, available));
  }, [rows, isToday, currentHour]);

  const appliance = APPLIANCES.find((item) => item.id === applianceId) ?? null;
  const showCustom = !appliance;
  const kw = appliance ? appliance.kw : powerKw;

  // Con "Otro", si a esta hora quedan menos horas de las pedidas se usa el
  // máximo posible sin pisar lo que el usuario eligió. Un aparato no se acorta:
  // media lavadora no existe, y si no cabe hoy se dice.
  const effectiveHours = appliance ? appliance.hours : Math.min(hours, maxHours);

  const ranges = useMemo(
    () => findRanges(rows, { hours: effectiveHours, onlyFuture: isToday, currentHour, topN: 48 }).best,
    [rows, effectiveHours, isToday, currentHour]
  );
  const bestRange = ranges[0];
  // Si la hora elegida ya no vale (ha pasado, o el aparato nuevo no cabe), la mejor.
  const range = ranges.find((item) => item.startHour === chosenStart) ?? bestRange;
  const isBest = range === bestRange;
  const starts = useMemo(() => ranges.map((item) => item.startHour).sort((a, b) => a - b), [ranges]);

  const position = isToday ? currentHour + now.getMinutes() / 60 : null;
  const turns = clockTurns(rows, position);
  const turnIndex = range ? turnOf(turns, range.startHour) : 0;
  /** La mejor hora de cada vuelta del reloj, si el aparato cabe en ella. */
  const bestOfTurn = turns.map((_, index) => ranges.find((item) => turnOf(turns, item.startHour) === index));

  const chooseStart = (hour) => {
    setTouched(true);
    setChosenStart(hour === bestRange.startHour ? null : hour);
  };

  const chooseAppliance = (next) => {
    setTouched(true);
    setChosenStart(null);
    setApplianceId(next.id);
    setHours(next.hours);
    setPowerKw(next.kw);
    setPowerText(String(next.kw).replace(".", ","));
  };

  const handlePowerChange = (event) => {
    const text = event.target.value;
    setPowerText(text);
    const parsed = parseFloat(text.replace(",", "."));
    if (Number.isFinite(parsed) && parsed > 0) setPowerKw(parsed);
  };

  const status = range ? rangeStatus(range, currentHour, isToday) : null;
  const cost = range ? euroCost(range.sumPrice, kw) : null;
  const bestCost = bestRange ? euroCost(bestRange.sumPrice, kw) : null;
  const taskName = appliance ? appliance.label : t("tips.when.genericAppliance", { kw: formatNumber(kw) });
  /** De qué consumo sale el coste: "≈ 1 kWh en 2 h" o, a mano, "2 h a 2 kW". */
  const load = appliance
    ? t("tips.when.energy", { kwh: formatNumber(appliance.kwh), hours: effectiveHours })
    : t("tips.when.costContext", { hours: effectiveHours, kw: formatNumber(kw) });

  // Ahorro honesto: frente a ponerlo al llegar a casa; si esa es justo la mejor
  // hora (o no cabe en el día), frente a una hora cualquiera (la media del día).
  const savingText = useMemo(() => {
    if (!bestRange || bestCost == null) return null;
    const minimum = 0.01;
    const home = bestRange.startHour !== HOME_HOUR ? costFrom(energyCost, HOME_HOUR, effectiveHours, kw) : null;
    if (home != null && home - bestCost >= minimum) {
      return t("tips.when.vsEvening", { amount: formatEuros(home - bestCost), time: hourLabel(HOME_HOUR) });
    }
    const average = energyCost.reduce((sum, item) => sum + item.value, 0) / energyCost.length;
    const typical = euroCost(average * effectiveHours, kw);
    if (typical - bestCost >= minimum) return t("tips.when.vsAverage", { amount: formatEuros(typical - bestCost) });
    return null;
  }, [bestRange, bestCost, energyCost, effectiveHours, kw]);

  /** Por qué esa hora: la mejor y lo que ahorra, o cuánto más cuesta que la mejor. */
  const reason = () => {
    if (!isBest) {
      return t("tips.when.moreThanBest", {
        amount: formatEuros(cost - bestCost),
        time: hourLabel(bestRange.startHour),
      });
    }
    const last = hourOf(rows[rows.length - 1].datetime) + 1;
    const best =
      last > 24
        ? t("tips.when.bestNight", { time: hourLabel(last) })
        : t(isToday ? "tips.when.bestToday" : "tips.when.bestDay");
    return savingText ? `${best}: ${savingText}.` : `${best}.`;
  };

  // Compartir con el menú del sistema (WhatsApp…) o, en escritorio, copiar.
  const shareRange = async () => {
    if (!range) return;
    const text = t("tips.when.shareLines", {
      task: taskName,
      range: formatRangeLabel(range),
      hours: effectiveHours,
      price: formatPriceWithUnits(range.avgPrice, units),
      cost: formatEuros(cost),
      load,
    }).join("\n");
    const result = await shareText({ title: t("tips.when.shareTitle"), text });
    if (result === "copied") {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  // Evento con aviso 10 minutos antes: sustituye a una notificación.
  const addToCalendar = () => {
    if (!range) return;
    const start = new Date(date ?? Date.now());
    start.setHours(range.startHour, 0, 0, 0);
    const end = new Date(start);
    end.setHours(start.getHours() + (range.endHour - range.startHour));
    downloadIcs(`${taskName} ${formatRangeLabel(range).replace(/\s/g, "")}.ics`, {
      // "Hora barata" solo si lo es: a la hora elegida a mano, el aparato y ya.
      title: isBest ? t("tips.when.calendarTitle", { task: taskName }) : taskName,
      start,
      end,
      description: t("tips.when.calendarBody", {
        price: formatPriceWithUnits(range.avgPrice, units),
        cost: formatEuros(cost),
        load,
      }),
    });
  };

  return (
    <Box
      component="section"
      aria-labelledby="when-heading"
      sx={divider ? { pt: 3, borderTop: 1, borderColor: "divider" } : undefined}
    >
      <Typography variant="h2" component="h2" id="when-heading">
        {t("tips.when.title")}
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 0.25 }}>
        {t(prefs.tariff === TARIFFS.PVPC ? "tips.when.body" : "tips.when.bodyPvpc")}
      </Typography>

      <Stack
        direction="row"
        flexWrap="wrap"
        useFlexGap
        columnGap={2.5}
        sx={{ mt: 1 }}
        role="group"
        aria-label={t("tips.when.appliance")}
      >
        {APPLIANCES.map((item) => (
          <TextTab key={item.id} selected={item.id === applianceId} onClick={() => chooseAppliance(item)}>
            {item.label}
          </TextTab>
        ))}
        <TextTab
          selected={showCustom}
          aria-expanded={showCustom}
          aria-controls="when-custom"
          onClick={() => {
            setApplianceId(null);
            setChosenStart(null);
          }}
        >
          {t("tips.when.other")}
        </TextTab>
      </Stack>

      {/* "Otro": duración y potencia a mano, solo si hacen falta. */}
      {showCustom && (
        <Stack
          id="when-custom"
          direction="row"
          spacing={2}
          alignItems="center"
          flexWrap="wrap"
          useFlexGap
          sx={{ mt: 2 }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Typography variant="body2" color="text.secondary" id="hours-label">
              {t("tips.when.duration")}
            </Typography>
            <Stack
              direction="row"
              alignItems="center"
              role="group"
              aria-labelledby="hours-label"
              sx={{ border: 1, borderColor: "divider", borderRadius: 2 }}
            >
              <IconButton
                size="small"
                aria-label={t("tips.when.lessHour")}
                disabled={effectiveHours <= 1}
                onClick={() => setHours(Math.max(1, effectiveHours - 1))}
                sx={{ borderRadius: 2 }}
              >
                <RemoveIcon fontSize="small" />
              </IconButton>
              <Typography className="tabular" aria-live="polite" sx={{ fontWeight: 700, minWidth: 48, textAlign: "center" }}>
                {effectiveHours} h
              </Typography>
              <IconButton
                size="small"
                aria-label={t("tips.when.moreHour")}
                disabled={effectiveHours >= maxHours}
                onClick={() => setHours(Math.min(maxHours, effectiveHours + 1))}
                sx={{ borderRadius: 2 }}
              >
                <AddIcon fontSize="small" />
              </IconButton>
            </Stack>
          </Stack>
          <TextField
            label={t("tips.when.power")}
            size="small"
            value={powerText}
            onChange={handlePowerChange}
            sx={{ width: 130 }}
            inputProps={{ inputMode: "decimal", "aria-label": t("tips.when.powerAria") }}
            InputProps={{ endAdornment: <InputAdornment position="end">kW</InputAdornment> }}
          />
        </Stack>
      )}

      {/* --- Respuesta --- */}
      {range ? (
        <Box
          sx={{
            mt: 3,
            display: "grid",
            columnGap: 9,
            rowGap: 3.5,
            alignItems: "center",
            gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 5fr) minmax(0, 6fr)" },
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <SlotClock
              rows={rows}
              turn={turns[turnIndex]}
              now={position}
              start={range.startHour}
              end={range.endHour}
              starts={starts}
              onStartChange={chooseStart}
              top={status?.label ?? t("tips.when.startAt")}
              value={hourLabel(range.startHour)}
              // Al mover la marca, lo que importa es cuánto más cuesta.
              bottom={
                cost - bestCost >= 0.001
                  ? t("tips.when.dearerBy", { amount: formatEuros(cost - bestCost) })
                  : t("tips.when.until", { time: hourLabel(range.endHour, { end: true }) })
              }
              label={t("tips.when.clock")}
              valueText={`${formatRangeLabel(range)}, ${formatEuros(cost)}`}
            />
            {bestOfTurn.every(Boolean) && (
              <ClockTurns
                turns={turns}
                turn={turnIndex}
                onTurn={(index) => chooseStart(bestOfTurn[index].startHour)}
              />
            )}
            {/* Pegado al reloj: debajo del texto, en el móvil, no se llegaba a ver. */}
            <Box sx={{ minHeight: 44, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
              {isBest ? (
                <Typography variant="body2" color="text.secondary">
                  {starts.length > 1 && t("tips.when.dragHint")}
                </Typography>
              ) : (
                <Link component="button" type="button" onClick={() => setChosenStart(null)} sx={goldLink}>
                  {t("tips.when.backBest", { time: hourLabel(bestRange.startHour) })}
                </Link>
              )}
            </Box>
          </Box>

          <Box sx={{ minWidth: 0 }}>
            <Box aria-live="polite" className="tabular">
              <Typography
                sx={{
                  fontSize: { xs: "1.5rem", md: "1.75rem" },
                  fontWeight: 500,
                  lineHeight: 1.25,
                  letterSpacing: "-0.015em",
                }}
              >
                {t("tips.when.costLine", { cost: formatEuros(cost) })}
              </Typography>
              {/* Alto para dos líneas: al mover la marca, lo de debajo no salta. */}
              <Typography
                color="text.secondary"
                sx={{ mt: 1, minHeight: "3.2em", lineHeight: 1.6, maxWidth: "52ch", textWrap: "pretty" }}
              >
                {reason()}
              </Typography>
            </Box>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mt: 1, ml: -0.5 }}>
              {/* Solo si la franja aún no ha pasado: un aviso para algo pasado no sirve. */}
              {(!isToday || range.endHour > currentHour) && (
                <Button ref={setCalendarButton} size="small" onClick={addToCalendar} startIcon={<EventIcon />}>
                  {t("tips.when.calendar")}
                </Button>
              )}
              <Hint id="calendar" anchor={calendarButton} enabled={touched} />
              <Button
                size="small"
                onClick={shareRange}
                startIcon={copied ? <CheckIcon /> : navigator.share ? <ShareIcon /> : <ContentCopyIcon />}
              >
                {copied ? t("common.actions.copied") : navigator.share ? t("common.actions.share") : t("common.actions.copy")}
              </Button>
            </Stack>
            {/* De qué consumo sale el coste. */}
            <Typography variant="body2" color="text.secondary" className="tabular" sx={{ mt: 1 }}>
              {load}, {t("tips.when.average", { price: formatPriceWithUnits(range.avgPrice, units) })}
            </Typography>
          </Box>
        </Box>
      ) : (
        <Box aria-live="polite" sx={{ mt: 2.5, pt: 2.5, borderTop: 1, borderColor: "divider" }}>
          <Typography color="text.secondary">{t("tips.when.none", { hours: effectiveHours })}</Typography>
          {isToday && onShowTomorrow && (
            <Button size="small" onClick={onShowTomorrow} endIcon={<ArrowForwardIcon />} sx={{ mt: 1, ml: -0.5 }}>
              {t("tips.tomorrow.show")}
            </Button>
          )}
        </Box>
      )}
    </Box>
  );
}

export default WhenToRun;
