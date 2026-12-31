/* eslint-disable react/prop-types */
import { useMemo } from "react";
import dayjs from "dayjs";

import { ErrorState } from "../../components/StateViews";
import { TARIFFS, useEnergyPrefs } from "../../hooks/useEnergyPrefs";
import { useNow } from "../../hooks/useNow";
import { useTomorrowForecast } from "../../hooks/useTomorrowForecast";
import { nextHours } from "./nextHours";
import RecommendationsSkeleton from "./RecommendationsSkeleton";
import { FixedAdvice, PeriodsAdvice } from "./TariffAdvice";
import WhenToRun from "./WhenToRun";
import { t } from "../../i18n";

/** Con PVPC, o sin saber la tarifa: la mejor hora sale del precio de cada una. */
function HourlyAdvice({ energyCost, tomorrow, loading, timeoutFlag, noData, onRetry, units }) {
  const now = useNow();
  const nowHour = now.getHours();
  const { priceFactor } = useEnergyPrefs();
  const { forecast, loading: forecastLoading } = useTomorrowForecast();

  // Las próximas 24 horas: las de mañana, con los precios oficiales en cuanto salen
  // y, hasta entonces, con los calculados.
  const rows = useMemo(() => {
    if (!energyCost) return [];
    const ahead = forecast?.rows?.map((row) => ({ ...row, value: row.value * priceFactor, estimated: !forecast.pvpcRows }));
    return nextHours({ today: energyCost, tomorrow: tomorrow ?? ahead, nowHour });
  }, [energyCost, tomorrow, forecast, priceFactor, nowHour]);

  if (timeoutFlag || noData) {
    return (
      <ErrorState
        title={t("tips.error.title")}
        description={t(noData ? "tips.error.notYet" : "tips.error.body")}
        onRetry={onRetry}
      />
    );
  }

  // Sin mañana, la respuesta sería otra: se espera a tenerla para no cambiarla a la vista.
  if (loading || forecastLoading) return <RecommendationsSkeleton />;

  // Pasada la medianoche, la hora elegida a mano ya no es la misma.
  return <WhenToRun key={dayjs(now).format("YYYY-MM-DD")} rows={rows} units={units} pvpc />;
}

/**
 * Consejos: cuándo poner cada cosa en las próximas 24 horas, según lo que decide cada
 * factura. Con PVPC es la hora; con tramos, si es valle, llano o punta; con precio fijo
 * la hora da igual. Solo sale lo de la tarifa de cada uno: el precio de cada hora a
 * quien paga por tramos le contradecía los suyos.
 *
 * `prices` son siempre los de hoy (y los de mañana, si ya han salido): aquí no se elige
 * el día. Para ver otro está Precios.
 */
export function RecommendationsTab({ units, ...prices }) {
  const { tariff } = useEnergyPrefs().prefs;
  if (tariff === TARIFFS.FIXED) return <FixedAdvice />;
  if (tariff === TARIFFS.PERIODS) return <PeriodsAdvice units={units} />;
  return <HourlyAdvice units={units} {...prices} />;
}

export default RecommendationsTab;
