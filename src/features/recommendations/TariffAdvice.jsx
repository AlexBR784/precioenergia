/* eslint-disable react/prop-types */
import { Box, Link, Typography } from "@mui/material";

import Headline from "../../components/Headline";
import PeriodStrip from "../../components/PeriodStrip";
import Section from "../../components/Section";
import { hourLabel } from "../../hooks/usePriceStats";
import { sectionHref } from "../../hooks/useSection";
import { PERIODS, allDayValleyReason, currentPeriod, periodsOfDay } from "../../utils/tariffPeriods";
import { openSettings } from "../settings/settingsStore";
import { TariffHelp, TariffOptions } from "../supply/TariffOptions";
import { goldLink, headline, lead } from "../../theme/sx";
import { t } from "../../i18n";
import { capitalize } from "../../i18n/format";

/** Con qué tarifa se está hablando y cómo cambiarla, al final de cada respuesta. */
function YourTariff({ children }) {
  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 2, minHeight: 44 }}>
      <Typography component="span" color="text.secondary">
        {children}
      </Typography>
      <Link component="button" type="button" onClick={openSettings} sx={{ ...goldLink, fontSize: "1rem", minHeight: 44 }}>
        {t("tips.tariff.change")}
      </Link>
    </Box>
  );
}

/** Primera visita: sin saber la tarifa, los consejos por horas pueden no servir. */
export function TariffQuestion({ onAnswer }) {
  return (
    <Section id="tariff-question" kicker={t("tips.tariff.first")} title={t("tips.tariff.question")}>
      <Typography color="text.secondary" sx={{ mt: -1, mb: 2, maxWidth: "65ch", textWrap: "pretty" }}>
        {t("tips.tariff.questionBody")}
      </Typography>
      <TariffOptions onChange={onAnswer} />
      <Box sx={{ mt: 1.5 }}>
        <TariffHelp />
      </Box>
    </Section>
  );
}

/**
 * La frase de quien paga por tramos: en cuál se está y hasta cuándo o, si se mira
 * otro día, cuándo es valle. El valle empieza siempre a medianoche.
 */
const periodsAnswer = ({ day, isToday, now, region }) => {
  const valley = PERIODS.P3.label;
  const reason = allDayValleyReason(day);
  if (reason) {
    return {
      state: PERIODS.P3.state,
      title: isToday ? t("tips.tariff.today", { period: valley.toLocaleLowerCase() }) : valley,
      when: t("prices.summary.allDay"),
      body: t("tips.tariff.allDay", { reason: capitalize(reason) }),
    };
  }
  if (!isToday) {
    const end = periodsOfDay(day, region).findIndex((period) => period !== "P3");
    return {
      state: PERIODS.P3.state,
      title: valley,
      when: t("prices.summary.range", { from: hourLabel(0), to: hourLabel(end) }),
      body: t("tips.tariff.otherDay"),
    };
  }
  const { period, until } = currentPeriod(now, region);
  return {
    state: PERIODS[period].state,
    title: t("tips.tariff.now", { period: PERIODS[period].label.toLocaleLowerCase() }),
    when: t("prices.summary.until", { time: hourLabel(until.getHours() || 24, { end: true }) }),
    body: t(period === "P3" ? "tips.tariff.valleyNow" : "tips.tariff.valleyLater"),
  };
};

/**
 * Mercado libre por tramos. Lo único que decide su factura es valle, llano o
 * punta, así que es lo único que sale: el precio de cada hora no es el suyo.
 */
export function PeriodsAdvice({ date, isToday, now, region }) {
  const day = isToday ? now : new Date(date);
  const { state, title, when, body } = periodsAnswer({ day, isToday, now, region });

  return (
    <Box component="section" aria-labelledby="tariff-answer">
      <Headline id="tariff-answer" state={state} title={title}>
        {when}
      </Headline>
      <Typography sx={{ ...lead, maxWidth: "36ch", textWrap: "pretty" }}>{body}</Typography>
      {/* Con todo el día en valle, una raya de un solo color no dice nada. */}
      {!allDayValleyReason(day) && (
        <Box sx={{ mt: { xs: 5, md: 7 } }}>
          <PeriodStrip date={date} region={region} nowHour={isToday ? now.getHours() : null} caption={false} />
        </Box>
      )}
      <Box sx={{ mt: { xs: 3, md: 4 } }}>
        <YourTariff>{t("tips.tariff.periodsKicker")}</YourTariff>
      </Box>
    </Box>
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
        <YourTariff>{t("tips.tariff.fixedKicker")}</YourTariff>
      </Box>
    </Box>
  );
}
