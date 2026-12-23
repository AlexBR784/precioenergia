/* eslint-disable react/prop-types */
import { useMemo } from "react";
import dayjs from "dayjs";
import { Box, Stack } from "@mui/material";

import DaySelector from "../../components/DaySelector";
import { EmptyState, ErrorState } from "../../components/StateViews";
import { usePriceStats } from "../../hooks/usePriceStats";
import { useNow } from "../../hooks/useNow";
import { useTomorrowForecast } from "../../hooks/useTomorrowForecast";
import { TARIFFS, useEnergyPrefs } from "../../hooks/useEnergyPrefs";
import { buildInsights } from "./dayInsights";
import DayPlan from "./DayPlan";
import RecommendationsSkeleton from "./RecommendationsSkeleton";
import TomorrowPreview, { TomorrowNote } from "./TomorrowPreview";
import TariffAdvice from "./TariffAdvice";
import SupplyButton from "../supply/SupplyButton";
import WhenToRun from "./WhenToRun";
import { t } from "../../i18n";

/**
 * Lectura del día: qué hacer y qué evitar según los precios publicados.
 *
 * La pestaña de precios enseña los datos; esta los traduce. Toda la lógica vive
 * en `dayInsights.js`, que es puro; aquí solo se orquesta y se pinta.
 */
export function RecommendationsTab({
  energyCost,
  tomorrow,
  loading,
  timeoutFlag,
  noData,
  fetchEnergyCost,
  date,
  onDateChange,
  units,
  baseline,
  sampleDays,
  baselineLoading,
  onOpenBill,
}) {
  // El reloj entra por estado, no se lee dentro de la lógica: con la pestaña
  // abierta un rato, "ahora mismo estás en una hora cara" dejaría de ser cierto.
  const now = useNow();
  // Con tramos o precio fijo, lo primero es lo que decide su factura. Sin saber
  // la tarifa se pregunta después de los aparatos: la pregunta ocupaba la
  // pantalla entera del móvil y tapaba lo que se viene a buscar.
  const { prefs, priceFactor } = useEnergyPrefs();
  const otherTariff = prefs.tariff === TARIFFS.PERIODS || prefs.tariff === TARIFFS.FIXED;

  const stats = usePriceStats(energyCost, date, tomorrow);
  const isFuture = useMemo(() => dayjs(date).isAfter(dayjs(), "day"), [date]);
  const isTomorrow = useMemo(() => dayjs(date).isSame(dayjs().add(1, "day"), "day"), [date]);

  // El avance de mañana solo se apunta mirando hoy.
  const { forecast } = useTomorrowForecast(stats.isToday);

  const { verdict, insights } = useMemo(
    () =>
      buildInsights({
        energyCost,
        stats,
        baseline,
        sampleDays,
        units,
        priceFactor,
        isFuture,
        now,
      }),
    [
      energyCost,
      stats,
      baseline,
      sampleDays,
      units,
      priceFactor,
      isFuture,
      now,
    ]
  );

  // Resumen para compartir: veredicto y franjas, en una línea por idea.
  const share = useMemo(() => {
    if (!verdict) return null;
    const moments = insights
      .filter((insight) => insight.kind === "moment")
      .map((insight) => `${insight.label}: ${insight.when}`);
    const title = `${verdict.title.charAt(0).toLowerCase()}${verdict.title.slice(1)}`;
    const first = t("tips.plan.shareFirstLine", { date: dayjs(date).format(t("tips.plan.shareDate")), verdict: title });
    return [first, ...moments].join("\n");
  }, [verdict, insights, date]);

  // El mismo selector de día que en la pestaña de precios: el día es común a
  // las dos, así que cambiarlo aquí o allí da igual.
  const dateControl = (
    <Stack
      component="section"
      aria-label={t("tips.settings")}
      direction="row"
      spacing={1.5}
      alignItems="center"
      justifyContent="space-between"
      flexWrap="wrap"
      useFlexGap
    >
      <DaySelector value={date} onChange={onDateChange} />
      <SupplyButton />
    </Stack>
  );

  if (noData) {
    const empty = (
      <EmptyState
        pose="sleep"
        title={t("tips.noData.title")}
        description={t("tips.noData.body")}
      />
    );
    return (
      <Stack spacing={3}>
        {dateControl}
        {/* Mañana sin PVPC: el avance con el mercado mayorista, si ya lo hay. */}
        {isTomorrow ? <TomorrowPreview fallback={empty} /> : empty}
      </Stack>
    );
  }

  if (timeoutFlag) {
    return (
      <Stack spacing={3}>
        {dateControl}
        <ErrorState
          title={t("tips.error.title")}
          description={t("tips.error.body")}
          onRetry={() => fetchEnergyCost(date)}
        />
      </Stack>
    );
  }

  if (loading) {
    return (
      <Stack spacing={{ xs: 4, md: 5 }}>
        {dateControl}
        <RecommendationsSkeleton />
      </Stack>
    );
  }

  const showTomorrow = () => onDateChange(dayjs().add(1, "day"));
  const tariffAdvice = <TariffAdvice date={date} isToday={stats.isToday} now={now} onOpenBill={onOpenBill} />;

  return (
    <Stack spacing={{ xs: 4, md: 5 }}>
      {dateControl}

      {/* Sin PVPC los consejos por horas no ahorran: primero, lo que sí. */}
      {otherTariff && tariffAdvice}

      {/* La respuesta concreta ("la lavadora, a las 15:00"), lo primero. */}
      <WhenToRun
        // Otro día es otra respuesta: la hora elegida a mano no se arrastra.
        key={dayjs(date).format("YYYY-MM-DD")}
        energyCost={energyCost}
        rows={stats.horizon}
        units={units}
        isToday={stats.isToday}
        date={date}
        divider={otherTariff}
        onShowTomorrow={showTomorrow}
      />

      {!otherTariff && tariffAdvice}

      <Box sx={{ pt: 3, borderTop: 1, borderColor: "divider" }}>
        <DayPlan
          insights={insights}
          whenLabel={stats.isToday ? "today" : isFuture ? "future" : "past"}
          verdict={verdict}
          loadingBaseline={baselineLoading}
          share={share}
          aside={
            // Mañana como apunte, no como otro veredicto: aparece cuando REE ya
            // ha publicado el mercado de mañana (hacia mediodía).
            stats.isToday && forecast?.available ? (
              <TomorrowNote
                forecast={forecast}
                onShowTomorrow={showTomorrow}
              />
            ) : null
          }
        />
      </Box>
    </Stack>
  );
}

export default RecommendationsTab;
