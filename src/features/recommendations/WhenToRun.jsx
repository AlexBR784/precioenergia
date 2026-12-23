/* eslint-disable react/prop-types */
import { useMemo, useState } from "react";
import {
  Box,
  Button,
  Chip,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import AddIcon from "@mui/icons-material/Add";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import RemoveIcon from "@mui/icons-material/Remove";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import CheckIcon from "@mui/icons-material/Check";
import EventIcon from "@mui/icons-material/EventAvailableOutlined";
import ShareIcon from "@mui/icons-material/ShareOutlined";
import TuneIcon from "@mui/icons-material/TuneOutlined";
import LaundryIcon from "@mui/icons-material/LocalLaundryServiceOutlined";
import DishwasherIcon from "@mui/icons-material/FlatwareOutlined";
import DryerIcon from "@mui/icons-material/DryCleaningOutlined";
import OvenIcon from "@mui/icons-material/MicrowaveOutlined";
import WaterHeaterIcon from "@mui/icons-material/HotTubOutlined";
import CarIcon from "@mui/icons-material/ElectricCarOutlined";

import { usePowerKw, readStoredPower } from "../../hooks/usePowerKw";
import { TARIFFS, useEnergyPrefs } from "../../hooks/useEnergyPrefs";
import { useNow } from "../../hooks/useNow";
import { downloadIcs } from "../../utils/calendar";
import { shareText } from "../../utils/share";
import { hourOf } from "../../hooks/usePriceStats";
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
  { id: "washer", hours: 2, kwh: 1, Icon: LaundryIcon },
  { id: "dishwasher", hours: 2, kwh: 0.8, Icon: DishwasherIcon },
  { id: "dryer", hours: 1, kwh: 2, Icon: DryerIcon },
  { id: "oven", hours: 1, kwh: 0.9, Icon: OvenIcon },
  { id: "heater", hours: 3, kwh: 4.5, Icon: WaterHeaterIcon },
  { id: "ev", hours: 4, kwh: 29.6, Icon: CarIcon },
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
/** Horas de separación mínima para que la alternativa sea "otro momento" y no la misma franja movida. */
const ALTERNATIVE_GAP = 2;
const TICKS = [0, 6, 12, 18, 24];

const hhmm = (hour) => `${String(hour).padStart(2, "0")}:00`;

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
 * El día en 24 barras (el precio de cada hora) con la franja elegida en
 * dorado y lo que ya ha pasado, atenuado. Enseña por qué esa hora es la buena
 * sin tener que ir a la pestaña de precios.
 */
function DayBars({ energyCost, best, isToday, currentHour }) {
  const values = energyCost.map((item) => item.value);
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;

  return (
    <Box>
      <Box
        role="img"
        aria-label={t("tips.when.chart", { range: formatRangeLabel(best) })}
        sx={{ display: "flex", alignItems: "flex-end", gap: "2px", height: 64 }}
      >
        {energyCost.map((item) => {
          const hour = hourOf(item.datetime);
          const inBest = hour >= best.startHour && hour < best.endHour;
          const past = isToday && hour < currentHour;
          return (
            <Box
              key={item.datetime}
              sx={{
                flex: 1,
                height: `${12 + ((item.value - min) / span) * 88}%`,
                borderRadius: "3px 3px 0 0",
                bgcolor: inBest ? "secondary.main" : (theme) => alpha(theme.palette.text.primary, 0.16),
                opacity: past && !inBest ? 0.45 : 1,
                transition: "background-color 200ms ease",
              }}
            />
          );
        })}
      </Box>
      <Box aria-hidden="true" sx={{ position: "relative", height: 16, mt: 0.5 }}>
        {TICKS.map((tick) => (
          <Typography
            key={tick}
            variant="caption"
            color="text.secondary"
            sx={{
              position: "absolute",
              left: `${(tick / 24) * 100}%`,
              transform: tick === 0 ? "none" : tick === 24 ? "translateX(-100%)" : "translateX(-50%)",
            }}
          >
            {String(tick).padStart(2, "0")}
          </Typography>
        ))}
      </Box>
    </Box>
  );
}

/**
 * "Cuándo poner cada aparato": eliges qué quieres poner y la respuesta va primero
 * ("Mejor hora para empezar: 12:00"), con lo que cuesta y lo que ahorras en
 * euros frente a ponerlo al llegar a casa. Debajo, el día en barras para ver
 * por qué, las acciones (calendario, compartir) junto a la hora que añaden y
 * una sola alternativa que de verdad sea otro momento del día.
 *
 * Con el día de hoy siempre se mira desde ahora; para el resto, "Mañana".
 *
 * Abre Consejos, así que `divider` solo se pide si lleva algo encima. Mientras
 * no se sepa que la tarifa es PVPC, el subtítulo dice para cuál son los números.
 */
export function WhenToRun({ energyCost, units, isToday, date, divider = false, onShowTomorrow }) {
  const { prefs } = useEnergyPrefs();
  // El aparato elegido, o `null` con "Otro" (duración y potencia a mano).
  const [applianceId, setApplianceId] = useState(initialAppliance);
  const [hours, setHours] = useState(2);
  const [copied, setCopied] = useState(false);
  const [calendarButton, setCalendarButton] = useState(null);
  // La pista del calendario espera a que se elija algo: al abrir la sección
  // taparía justo la respuesta.
  const [touched, setTouched] = useState(false);

  // La potencia se comparte con la columna "1 h a X kW" de Precios.
  const { powerKw, setPowerKw } = usePowerKw();
  const [powerText, setPowerText] = useState(() => String(readStoredPower().value).replace(".", ","));

  const currentHour = useNow().getHours();

  const maxHours = useMemo(() => {
    const total = energyCost?.length || 24;
    const available = isToday
      ? energyCost?.filter((item) => hourOf(item.datetime) >= currentHour).length ?? total
      : total;
    return Math.max(1, Math.min(MAX_HOURS, available));
  }, [energyCost, isToday, currentHour]);

  const appliance = APPLIANCES.find((item) => item.id === applianceId) ?? null;
  const showCustom = !appliance;
  const kw = appliance ? appliance.kw : powerKw;

  // Con "Otro", si a esta hora quedan menos horas de las pedidas se usa el
  // máximo posible sin pisar lo que el usuario eligió. Un aparato no se acorta:
  // media lavadora no existe, y si no cabe hoy se dice.
  const effectiveHours = appliance ? appliance.hours : Math.min(hours, maxHours);

  const ranges = useMemo(
    () => findRanges(energyCost, { hours: effectiveHours, onlyFuture: isToday, currentHour, topN: 48 }).best,
    [energyCost, effectiveHours, isToday, currentHour]
  );
  const bestRange = ranges[0];
  const alternative = bestRange
    ? ranges.find(
        (range) =>
          range.startHour >= bestRange.endHour + ALTERNATIVE_GAP || range.endHour <= bestRange.startHour - ALTERNATIVE_GAP
      )
    : null;

  const chooseAppliance = (next) => {
    setTouched(true);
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

  const status = bestRange ? rangeStatus(bestRange, currentHour, isToday) : null;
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
      return t("tips.when.vsEvening", { amount: formatEuros(home - bestCost), time: hhmm(HOME_HOUR) });
    }
    const average = energyCost.reduce((sum, item) => sum + item.value, 0) / energyCost.length;
    const typical = euroCost(average * effectiveHours, kw);
    if (typical - bestCost >= minimum) return t("tips.when.vsAverage", { amount: formatEuros(typical - bestCost) });
    return null;
  }, [bestRange, bestCost, energyCost, effectiveHours, kw]);

  // Compartir con el menú del sistema (WhatsApp…) o, en escritorio, copiar.
  const shareBest = async () => {
    if (!bestRange) return;
    const text = t("tips.when.shareLines", {
      task: taskName,
      range: formatRangeLabel(bestRange),
      hours: effectiveHours,
      price: formatPriceWithUnits(bestRange.avgPrice, units),
      cost: formatEuros(bestCost),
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
    if (!bestRange) return;
    const start = new Date(date ?? Date.now());
    start.setHours(bestRange.startHour, 0, 0, 0);
    const end = new Date(start);
    end.setHours(start.getHours() + (bestRange.endHour - bestRange.startHour));
    downloadIcs(`${taskName} ${formatRangeLabel(bestRange).replace(/\s/g, "")}.ics`, {
      title: t("tips.when.calendarTitle", { task: taskName }),
      start,
      end,
      description: t("tips.when.calendarBody", {
        price: formatPriceWithUnits(bestRange.avgPrice, units),
        cost: formatEuros(bestCost),
        load,
      }),
    });
  };

  const chipSx = (selected) => ({
    height: 36,
    px: 0.5,
    borderColor: selected ? "secondary.main" : "divider",
    bgcolor: selected ? "selected" : "transparent",
    color: selected ? "text.primary" : "text.secondary",
    fontWeight: selected ? 600 : 400,
    "& .MuiChip-icon": { color: "inherit" },
  });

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
        spacing={1}
        sx={{ mt: 2 }}
        role="group"
        aria-label={t("tips.when.appliance")}
      >
        {APPLIANCES.map((item) => {
          const { Icon } = item;
          const selected = item.id === applianceId;
          return (
            <Chip
              key={item.id}
              icon={<Icon fontSize="small" />}
              label={selected ? `${item.label} · ${item.hours} h` : item.label}
              onClick={() => chooseAppliance(item)}
              variant="outlined"
              aria-pressed={selected}
              sx={chipSx(selected)}
            />
          );
        })}
        <Chip
          icon={<TuneIcon fontSize="small" />}
          label={t("tips.when.other")}
          onClick={() => setApplianceId(null)}
          variant="outlined"
          aria-pressed={showCustom}
          aria-expanded={showCustom}
          aria-controls="when-custom"
          sx={chipSx(showCustom)}
        />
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
      {bestRange ? (
        <Box
          aria-live="polite"
          sx={{
            mt: 2.5,
            pt: 2.5,
            borderTop: 1,
            borderColor: "divider",
            display: "grid",
            gap: { xs: 2.5, md: 4 },
            gridTemplateColumns: { xs: "1fr", md: "minmax(0, 5fr) minmax(0, 7fr)" },
            alignItems: "center",
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography color="text.secondary">
              {t("tips.when.start")}
            </Typography>
            <Stack direction="row" spacing={1.25} alignItems="baseline" flexWrap="wrap" useFlexGap>
              <Typography className="tabular" sx={{ fontSize: { xs: "2.25rem", sm: "2.5rem" }, fontWeight: 700, lineHeight: 1.1 }}>
                {hhmm(bestRange.startHour)}
              </Typography>
              <Typography color="text.secondary" className="tabular">
                {t("tips.when.until", { time: hhmm(bestRange.endHour) })}
              </Typography>
              {status && (
                <Typography variant="body2" sx={{ color: status.color, fontWeight: 600 }}>
                  · {status.label.toLocaleLowerCase()}
                </Typography>
              )}
            </Stack>
            <Typography sx={{ mt: 1, fontWeight: 600 }} className="tabular">
              {t("tips.when.costLine", { cost: formatEuros(bestCost) })}
            </Typography>
            {savingText && (
              <Typography variant="body2" sx={{ color: "price.cheapest", fontWeight: 600 }} className="tabular">
                {savingText}
              </Typography>
            )}
            <Typography variant="caption" color="text.secondary" component="p" className="tabular" sx={{ mt: 0.25 }}>
              {load} ·{" "}
              {t("tips.when.average", { price: formatPriceWithUnits(bestRange.avgPrice, units) })}
            </Typography>
          </Box>

          <DayBars energyCost={energyCost} best={bestRange} isToday={isToday} currentHour={currentHour} />

          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            flexWrap="wrap"
            useFlexGap
            sx={{ gridColumn: "1 / -1", ml: -0.5, rowGap: 0.5 }}
          >
            {/* Solo si la franja aún no ha pasado: un aviso para algo pasado no sirve. */}
            {(!isToday || bestRange.endHour > currentHour) && (
              <Button ref={setCalendarButton} size="small" onClick={addToCalendar} startIcon={<EventIcon />}>
                {t("tips.when.calendar")}
              </Button>
            )}
            <Hint id="calendar" anchor={calendarButton} enabled={touched} />
            <Button
              size="small"
              onClick={shareBest}
              startIcon={copied ? <CheckIcon /> : navigator.share ? <ShareIcon /> : <ContentCopyIcon />}
            >
              {copied ? t("common.actions.copied") : navigator.share ? t("common.actions.share") : t("common.actions.copy")}
            </Button>
            {alternative && (
              <Typography variant="body2" color="text.secondary" className="tabular" sx={{ ml: { sm: "auto" }, pl: 0.5 }}>
                {t("tips.when.alternative", {
                  range: formatRangeLabel(alternative),
                  cost: formatEuros(euroCost(alternative.sumPrice, kw)),
                })}
              </Typography>
            )}
          </Stack>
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
