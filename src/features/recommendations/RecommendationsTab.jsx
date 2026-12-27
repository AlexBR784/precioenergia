/* eslint-disable react/prop-types */
import dayjs from "dayjs";
import { Stack } from "@mui/material";

import DaySelector from "../../components/DaySelector";
import { EmptyState, ErrorState } from "../../components/StateViews";
import { usePriceStats } from "../../hooks/usePriceStats";
import { useNow } from "../../hooks/useNow";
import { useTomorrowForecast } from "../../hooks/useTomorrowForecast";
import { TARIFFS, hasContract, useEnergyPrefs } from "../../hooks/useEnergyPrefs";
import { focusContent, startPage } from "../../utils/page";
import { dayVerdict } from "./dayVerdict";
import DayOutlook from "./DayOutlook";
import RecommendationsSkeleton from "./RecommendationsSkeleton";
import TomorrowPreview from "./TomorrowPreview";
import { FixedAdvice, PeriodsAdvice, TariffQuestion } from "./TariffAdvice";
import WhenToRun from "./WhenToRun";
import { t } from "../../i18n";

/**
 * Con PVPC, o sin saber la tarifa: cuándo poner cada aparato y, en una frase cada
 * uno, cómo viene el día y cómo pinta mañana.
 */
function HourlyAdvice({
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
  onAnswerTariff,
}) {
  const stats = usePriceStats(energyCost, date, tomorrow);
  const { isToday } = stats;
  // Mañana solo se apunta mirando hoy.
  const { forecast } = useTomorrowForecast(isToday);

  if (noData) {
    const empty = <EmptyState pose="sleep" title={t("tips.noData.title")} description={t("tips.noData.body")} />;
    // Mañana sin PVPC: el avance con el mercado mayorista, si ya lo hay.
    const isTomorrow = dayjs(date).isSame(dayjs().add(1, "day"), "day");
    return isTomorrow ? <TomorrowPreview fallback={empty} /> : empty;
  }

  if (timeoutFlag) {
    return (
      <ErrorState
        title={t("tips.error.title")}
        description={t("tips.error.body")}
        onRetry={() => fetchEnergyCost(date)}
      />
    );
  }

  if (loading) return <RecommendationsSkeleton isToday={isToday} />;

  const showTomorrow = () => {
    onDateChange(dayjs().add(1, "day"));
    startPage();
  };
  const verdict = dayVerdict({
    average: stats.average,
    baseline,
    days: sampleDays,
    when: isToday ? "today" : dayjs(date).isAfter(dayjs(), "day") ? "future" : "past",
  });

  return (
    <>
      <WhenToRun
        // Otro día es otra respuesta: la hora elegida a mano no se arrastra.
        key={dayjs(date).format("YYYY-MM-DD")}
        energyCost={energyCost}
        rows={stats.horizon}
        line={stats.line}
        units={units}
        isToday={isToday}
        date={date}
        onShowTomorrow={showTomorrow}
      />
      <DayOutlook
        verdict={baselineLoading ? undefined : verdict}
        forecast={!isToday || forecast?.available === false ? null : (forecast ?? undefined)}
        onShowTomorrow={showTomorrow}
      />
      {/* La pregunta, al final: ocupa una pantalla del móvil y tapaba lo que se viene a buscar. */}
      {onAnswerTariff && <TariffQuestion onAnswer={onAnswerTariff} />}
    </>
  );
}

/**
 * Consejos: qué hacer con la luz de hoy, según lo que decide cada factura. Con
 * PVPC es la hora; con tramos, si es valle, llano o punta; con precio fijo la
 * hora da igual. Solo sale lo de la tarifa de cada uno: los consejos por horas
 * a quien paga por tramos le contradecían los suyos.
 */
export function RecommendationsTab({ date, onDateChange, ...prices }) {
  // El reloj entra por estado: con la pestaña abierta un rato, "ahora es valle"
  // dejaría de ser cierto.
  const now = useNow();
  const { prefs, region, updatePrefs } = useEnergyPrefs();
  const { tariff } = prefs;

  const answerTariff = (answer) => {
    updatePrefs({ tariff: answer });
    // Con PVPC la página es la misma, sin la pregunta; con las otras, otra.
    if (answer === TARIFFS.PVPC) focusContent();
    else startPage();
  };

  return (
    <Stack spacing={{ xs: 3, md: 5 }}>
      {tariff === TARIFFS.FIXED ? (
        <FixedAdvice />
      ) : (
        // El mismo selector de día que en Precios: cambiarlo aquí o allí da igual.
        <DaySelector value={date} onChange={onDateChange} />
      )}
      {tariff === TARIFFS.PERIODS && (
        <PeriodsAdvice date={date} isToday={dayjs(date).isSame(now, "day")} now={now} region={region} />
      )}
      {!hasContract(tariff) && (
        <HourlyAdvice
          {...prices}
          date={date}
          onDateChange={onDateChange}
          onAnswerTariff={tariff == null ? answerTariff : null}
        />
      )}
    </Stack>
  );
}

export default RecommendationsTab;
