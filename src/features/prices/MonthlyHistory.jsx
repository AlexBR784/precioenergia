/* eslint-disable react/prop-types */
import { useMemo, useRef, useState } from "react";
import dayjs from "dayjs";
import { Alert, Box, Button, CircularProgress, Typography } from "@mui/material";

import { PriceLine } from "../../components/DayProfile";
import { makeScale } from "../../components/profileGeometry";
import { useElementSize } from "../../hooks/useElementSize";
import { getPriceTier, stateOfTier } from "../../theme/tokens";
import { useEnergyPrefs } from "../../hooks/useEnergyPrefs";
import { averageOf, fetchPvpcRange } from "../../hooks/usePvpcRange";
import { formatPriceWithUnits } from "./priceFormat";
import { t } from "../../i18n";
import { capitalize } from "../../i18n/format";

// dayjs ya está en el idioma activo (lo fija `loadLanguage`).
const monthName = (date) => dayjs(date).format("MMMM");
/** "Noviembre"; el año, solo si no es este. */
const monthLabel = (date) => capitalize(dayjs(date).format(dayjs(date).isSame(dayjs(), "year") ? "MMMM" : "MMMM YYYY"));
const shortDay = (date) => dayjs(date).format("D MMM").replace(".", "");

/** Media de cada día ([{ date, average }]) a partir de las horas. */
const dailyAverages = (rows) => {
  const byDay = new Map();
  rows.forEach((row) => byDay.set(row.date, [...(byDay.get(row.date) ?? []), row.value]));
  return [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, values]) => ({ date, average: values.reduce((sum, v) => sum + v, 0) / values.length }));
};

/** Un mes y su media, como las filas de la portada. */
function Row({ label, value }) {
  return (
    <Box
      sx={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "space-between",
        columnGap: 2,
        py: 1.5,
        borderTop: 1,
        borderColor: "divider",
      }}
    >
      <Typography component="dt">{label}</Typography>
      <Typography component="dd" className="tabular" sx={{ m: 0, ml: "auto", fontWeight: 500 }}>
        {value}
      </Typography>
    </Box>
  );
}

const LINE_HEIGHT = 96;

/** La media de cada día, con la misma línea que las horas de arriba. */
function MonthLine({ days, label }) {
  const box = useRef(null);
  const { width } = useElementSize(box);
  const rows = useMemo(() => {
    const averages = days.map((day) => day.average);
    const min = Math.min(...averages);
    const max = Math.max(...averages);
    return averages.map((value) => ({ value, state: stateOfTier(getPriceTier(value, min, max)) }));
  }, [days]);

  return (
    <Box role="img" aria-label={label}>
      <Box ref={box} sx={{ height: LINE_HEIGHT, "& svg": { display: "block", overflow: "visible" } }}>
        {width > 0 && (
          <svg width={width} height={LINE_HEIGHT} aria-hidden="true">
            <PriceLine
              rows={rows}
              scale={makeScale(rows, { width, height: LINE_HEIGHT, top: 4 })}
              height={LINE_HEIGHT}
            />
          </svg>
        )}
      </Box>
      <Box
        className="tabular"
        sx={{ display: "flex", justifyContent: "space-between", color: "text.secondary", fontSize: "0.8125rem" }}
      >
        <span>{shortDay(days[0].date)}</span>
        <span>{shortDay(days[days.length - 1].date)}</span>
      </Box>
    </Box>
  );
}

/**
 * "Cómo va el mes": la media de este mes frente al anterior y al mismo mes del
 * año pasado. Es lo que explica la factura que llega. Son tres meses de
 * precios horarios (unos 900 KB), así que se piden solo al pulsar.
 */
export function MonthlyHistory({ units }) {
  const { priceFactor: factor } = useEnergyPrefs();
  const [state, setState] = useState({ loading: false, data: null, error: false });

  const load = async () => {
    setState({ loading: true, data: null, error: false });
    const today = dayjs().startOf("day");
    // A primeros de mes aún no hay días cerrados: se mira el mes anterior.
    const current = today.date() === 1 ? today.subtract(1, "month").startOf("month") : today.startOf("month");
    const currentEnd = today.date() === 1 ? current.endOf("month") : today.subtract(1, "day");
    const previous = current.subtract(1, "month");
    const lastYear = current.subtract(1, "year");
    try {
      const [now, before, yearAgo] = await Promise.all([
        fetchPvpcRange(current.format("YYYY-MM-DD"), currentEnd.format("YYYY-MM-DD")),
        fetchPvpcRange(previous.format("YYYY-MM-DD"), previous.endOf("month").format("YYYY-MM-DD")),
        fetchPvpcRange(lastYear.format("YYYY-MM-DD"), lastYear.endOf("month").format("YYYY-MM-DD")).catch(() => []),
      ]);
      setState({
        loading: false,
        error: false,
        data: {
          current: { date: current, average: averageOf(now), days: dailyAverages(now) },
          previous: { date: previous, average: averageOf(before) },
          lastYear: { date: lastYear, average: averageOf(yearAgo) },
          throughDay: currentEnd.date(),
        },
      });
    } catch {
      setState({ loading: false, data: null, error: true });
    }
  };

  const data = state.data;
  const change = (a, b) => (a != null && b ? ((a - b) / b) * 100 : null);
  const vsPrevious = data && change(data.current.average, data.previous.average);
  const vsYear = data && change(data.current.average, data.lastYear.average);
  const days = data?.current.days ?? [];
  const price = (average) => (average != null ? formatPriceWithUnits(average * factor, units) : "—");

  return (
    <Box component="section" aria-labelledby="month-heading" sx={{ pt: 3, borderTop: 1, borderColor: "divider" }}>
      <Typography variant="h2" component="h2" id="month-heading">
        {t("prices.month.title")}
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 0.25, maxWidth: "65ch", textWrap: "pretty" }}>
        {t("prices.month.body")}
      </Typography>

      {!data && (
        <Button
          variant="outlined"
          onClick={load}
          disabled={state.loading}
          startIcon={state.loading ? <CircularProgress size={16} color="inherit" /> : null}
          sx={{ mt: 2 }}
        >
          {state.loading ? t("prices.month.loading") : t("prices.month.load")}
        </Button>
      )}
      {state.error && (
        <Alert severity="warning" sx={{ mt: 2 }}>
          {t("prices.month.error")}
        </Alert>
      )}

      {data && (
        <>
          <Box
            sx={{
              mt: 3,
              display: "grid",
              columnGap: 9,
              rowGap: 2,
              alignItems: "start",
              gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) minmax(0, 400px)" },
            }}
          >
            <Box>
              {vsPrevious != null && (
                <Typography sx={{ fontSize: "1.5rem", fontWeight: 500, lineHeight: 1.25, letterSpacing: "-0.01em", textWrap: "balance" }}>
                  {capitalize(
                    Math.abs(vsPrevious) < 3
                      ? t("prices.month.similar", { current: monthName(data.current.date), previous: monthName(data.previous.date) })
                      : t("prices.month.change", {
                          current: monthName(data.current.date),
                          previous: monthName(data.previous.date),
                          percent: Math.round(Math.abs(vsPrevious)),
                          cheaper: vsPrevious < 0,
                        })
                  )}
                </Typography>
              )}
              {vsYear != null && (
                <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                  {t("prices.month.vsYear", { percent: Math.round(Math.abs(vsYear)), cheaper: vsYear < 0 })}
                </Typography>
              )}
            </Box>
            <Box component="dl" sx={{ m: 0 }}>
              <Row
                label={t("prices.month.throughDay", { month: monthLabel(data.current.date), day: data.throughDay })}
                value={price(data.current.average)}
              />
              <Row label={monthLabel(data.previous.date)} value={price(data.previous.average)} />
              <Row label={monthLabel(data.lastYear.date)} value={price(data.lastYear.average)} />
            </Box>
          </Box>

          {days.length > 1 && (
            <Box sx={{ mt: 3 }}>
              <Typography sx={{ fontWeight: 600 }}>{t("prices.month.daily")}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {t("prices.month.dailyLegend")}
              </Typography>
              <MonthLine
                days={days}
                label={t("prices.month.dailyAria", { days: days.length, month: monthName(data.current.date) })}
              />
            </Box>
          )}
        </>
      )}
    </Box>
  );
}

export default MonthlyHistory;
