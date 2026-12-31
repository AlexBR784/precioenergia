/* eslint-disable react/prop-types */
import { useMemo } from "react";
import { Box, Link, Stack, Typography } from "@mui/material";
import dayjs from "dayjs";

import PeriodStrip from "../../components/PeriodStrip";
import { StateDash } from "../../components/StateRow";
import { useEnergyPrefs } from "../../hooks/useEnergyPrefs";
import { useNow } from "../../hooks/useNow";
import { hourLabel } from "../../hooks/usePriceStats";
import { sectionHref } from "../../hooks/useSection";
import { PERIODS, allDayValleyReason, currentPeriod } from "../../utils/tariffPeriods";
import { openSettings } from "../settings/settingsStore";
import { goldLink, headline } from "../../theme/sx";
import { hasPeriodPrices, nextPeriodHours } from "./nextHours";
import WhenToRun from "./WhenToRun";
import { t } from "../../i18n";
import { capitalize } from "../../i18n/format";

/** La frase de quien paga por tramos: en cuál se está y hasta cuándo. El valle empieza siempre a medianoche. */
const periodsAnswer = (now, region) => {
  const reason = allDayValleyReason(now);
  if (reason) {
    return {
      state: PERIODS.P3.state,
      title: `${t("tips.tariff.today", { period: PERIODS.P3.label.toLocaleLowerCase() })} ${t("prices.summary.allDay")}`,
      body: t("tips.tariff.allDay", { reason: capitalize(reason) }),
    };
  }
  const { period, until } = currentPeriod(now, region);
  const end = hourLabel(until.getHours() || 24, { end: true });
  return {
    state: PERIODS[period].state,
    title: `${t("tips.tariff.now", { period: PERIODS[period].label.toLocaleLowerCase() })} ${t("prices.summary.until", { time: end })}`,
    body: t(period === "P3" ? "tips.tariff.valleyNow" : "tips.tariff.valleyLater"),
  };
};

/**
 * Mercado libre por tramos. Lo único que decide su factura es valle, llano o
 * punta: cuándo poner cada aparato sale de ahí, no del precio de cada hora, que
 * no es el suyo. Debajo, en cuál se está y los del día.
 */
export function PeriodsAdvice({ units }) {
  const now = useNow();
  const nowHour = now.getHours();
  const today = dayjs(now).format("YYYY-MM-DD");
  const { prefs, region, priceFactor } = useEnergyPrefs();
  const { state, title, body } = periodsAnswer(now, region);
  const rows = useMemo(
    () => nextPeriodHours({ day: dayjs(today).toDate(), nowHour, region, prices: prefs.myPrices, factor: priceFactor }),
    [today, nowHour, region, prefs.myPrices, priceFactor]
  );

  return (
    <Stack spacing={{ xs: 3, md: 5 }}>
      {/* Pasada la medianoche, la hora elegida a mano ya no es la misma. */}
      <WhenToRun key={today} rows={rows} units={units} priced={hasPeriodPrices(prefs.myPrices)} />

      <Box component="section" aria-labelledby="tariff-answer" sx={{ borderTop: 1, borderColor: "divider" }}>
        {/* La frase, con el color de su tramo a media altura de la primera línea. */}
        <Box sx={{ display: "flex", columnGap: 1.25, py: 2 }}>
          <StateDash state={state} sx={{ mt: "0.7rem" }} />
          <Box sx={{ minWidth: 0 }}>
            <Typography
              component="h2"
              id="tariff-answer"
              sx={{ fontSize: "1.25rem", fontWeight: 500, lineHeight: 1.3, textWrap: "balance" }}
            >
              {title}
            </Typography>
            <Typography color="text.secondary" className="tabular" sx={{ mt: 0.5, textWrap: "pretty" }}>
              {body}
            </Typography>
          </Box>
        </Box>
        {/* Con todo el día en valle, una raya de un solo color no dice nada. */}
        {!allDayValleyReason(now) && (
          <Box sx={{ mt: 3 }}>
            <PeriodStrip date={now} region={region} nowHour={nowHour} caption={false} />
          </Box>
        )}
      </Box>
    </Stack>
  );
}

/** Mercado libre con precio fijo: la hora no importa; lo que ahorra es otra cosa. */
export function FixedAdvice() {
  return (
    <Box component="section" aria-labelledby="tariff-answer" sx={{ pt: { xs: 1, md: 3 } }}>
      <Typography component="h2" id="tariff-answer" sx={{ ...headline, maxWidth: "15em", textWrap: "balance" }}>
        {t("tips.tariff.fixedTitle")}
      </Typography>
      <Typography sx={{ mt: 2.5, maxWidth: "65ch", lineHeight: 1.6, textWrap: "pretty" }}>{t("tips.tariff.fixedBody")}</Typography>
      <Link href={sectionHref("bill")} sx={{ ...goldLink, display: "inline-flex", alignItems: "center", minHeight: 44, mt: 1 }}>
        {t("tips.tariff.fixedButton")}
      </Link>
      <Box sx={{ mt: 3, pt: 1, borderTop: 1, borderColor: "divider" }}>
        <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 2, minHeight: 44 }}>
          <Typography component="span" color="text.secondary">
            {t("tips.tariff.fixedKicker")}
          </Typography>
          <Link component="button" type="button" onClick={openSettings} sx={{ ...goldLink, fontSize: "1rem", minHeight: 44 }}>
            {t("tips.tariff.change")}
          </Link>
        </Box>
      </Box>
    </Box>
  );
}
