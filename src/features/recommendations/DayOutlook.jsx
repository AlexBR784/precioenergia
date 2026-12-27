/* eslint-disable react/prop-types */
import { Box, Link, Skeleton, Typography } from "@mui/material";

import { StateDash } from "../../components/StateRow";
import { hourLabel } from "../../hooks/usePriceStats";
import { goldLink } from "../../theme/sx";
import { trendOf } from "./tomorrowTrend";
import { t } from "../../i18n";

const cell = { display: "flex", columnGap: 1.25, py: 2, borderTop: 1, borderColor: "divider" };
const sentence = { fontSize: "1.25rem", fontWeight: 500, lineHeight: 1.3 };

/** Una frase con el color de lo que dice y, debajo, el dato que la sostiene. */
function Sentence({ state, title, children }) {
  return (
    <Box sx={cell}>
      {/* A media altura de la primera línea de la frase. */}
      <StateDash state={state} sx={{ mt: "0.7rem" }} />
      <Box sx={{ minWidth: 0 }}>
        <Typography component="h2" sx={{ ...sentence, textWrap: "balance" }}>
          {title}
        </Typography>
        <Typography color="text.secondary" className="tabular" sx={{ mt: 0.5, textWrap: "pretty" }}>
          {children}
        </Typography>
      </Box>
    </Box>
  );
}

function SentenceSkeleton() {
  return (
    <Box sx={cell} aria-hidden="true">
      <Skeleton variant="rounded" width={14} height={3} sx={{ mt: "0.7rem", flexShrink: 0 }} />
      <Box sx={{ flexGrow: 1 }}>
        <Skeleton variant="text" sx={sentence} width="60%" />
        <Skeleton variant="text" sx={{ mt: 0.5, fontSize: "1rem" }} width="85%" />
      </Box>
    </Box>
  );
}

const columns = { display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" }, columnGap: 9 };

/** El hueco de las frases mientras carga la sección entera: hoy y mañana o, mirando otro día, solo ese. */
export const DayOutlookSkeleton = ({ sentences }) => (
  <Box sx={columns}>
    {Array.from({ length: sentences }, (_, index) => (
      <SentenceSkeleton key={index} />
    ))}
  </Box>
);

/**
 * Cómo viene el día y, si se mira hoy, cómo pinta mañana: una frase cada uno. Lo
 * demás ya lo dicen la portada (el precio de ahora, las horas baratas y caras) y
 * la calculadora de arriba (cuándo poner cada cosa).
 *
 * `verdict` y `forecast` son `undefined` mientras llegan y `null` si no los hay.
 */
export function DayOutlook({ verdict, forecast, onShowTomorrow }) {
  if (verdict === null && forecast === null) return null;
  return (
    <Box component="section" aria-label={t("tips.verdict.label")} sx={columns}>
      {verdict === undefined && <SentenceSkeleton />}
      {verdict && (
        <Sentence state={verdict.state} title={verdict.title}>
          {verdict.body}
        </Sentence>
      )}

      {forecast === undefined && <SentenceSkeleton />}
      {forecast && (
        <Sentence state={trendOf(forecast)} title={t(`tips.tomorrow.trend.${trendOf(forecast)}`)}>
          {forecast.cheapest &&
            t(forecast.pvpcRows ? "tips.tomorrow.hours" : "tips.tomorrow.hoursAbout", {
              from: hourLabel(forecast.cheapest.startHour),
              to: hourLabel(forecast.cheapest.endHour, { end: true }),
            })}{" "}
          <Link component="button" type="button" onClick={onShowTomorrow} sx={{ ...goldLink, fontSize: "1rem", verticalAlign: "baseline" }}>
            {t("tips.tomorrow.show")}
          </Link>
        </Sentence>
      )}
    </Box>
  );
}

export default DayOutlook;
