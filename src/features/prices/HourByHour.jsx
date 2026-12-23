/* eslint-disable react/prop-types */
import { lazy, Suspense, useState } from "react";
import { Box, Button, Stack, ToggleButton, ToggleButtonGroup, Typography, useMediaQuery } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";

import HourlyTable from "./HourlyTable";
import PriceOptionsMenu from "./PriceOptionsMenu";
import { useAverageStyle } from "./averageStyle";
import PeriodStrip from "../../components/PeriodStrip";
import { useEnergyPrefs } from "../../hooks/useEnergyPrefs";
import { useNow } from "../../hooks/useNow";
import { t } from "../../i18n";

// ECharts es lo más pesado de la app: va en su propio archivo y se descarga
// a la vez que el resto, así el resumen del precio no lo espera.
const HourlyPriceChart = lazy(() => import("../../components/HourlyPriceChart"));

const VIEWS = { CHART: "chart", TABLE: "table" };
const VIEW_KEY = "precioenergia:hours-view";

const readStoredView = () => {
  try {
    if (window.localStorage.getItem(VIEW_KEY) === VIEWS.TABLE) return VIEWS.TABLE;
  } catch {
    // Sin localStorage: valor por defecto.
  }
  return VIEWS.CHART;
};

/**
 * "Hora a hora": las 24 horas en un solo bloque, como gráfico o como tabla.
 *
 * Eran dos secciones seguidas con los mismos datos, y en el móvil la tabla
 * sola ocupaba casi dos pantallas. En el móvil se ve una de las dos (el
 * gráfico da la forma del día; la tabla, la cifra exacta y lo que cuesta) y se
 * recuerda cuál; en escritorio caben ambas, una debajo de la otra.
 *
 * Lo que se cambia muy de vez en cuando (unidad, cómo comparar con la media,
 * descargar) está en el menú de opciones.
 */
export function HourByHour({ data, stats, units, onUnitsChange, date, onNavigateToTips, onExport }) {
  const { region } = useEnergyPrefs();
  const nowHour = useNow().getHours();
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"), { noSsr: true });
  const [view, setViewState] = useState(readStoredView);
  // La línea solo se dibuja animada la primera vez, no cada vez que se vuelve de la tabla.
  const [switched, setSwitched] = useState(false);
  const [averageStyle, setAverageStyle] = useAverageStyle();

  const setView = (value) => {
    setViewState(value);
    setSwitched(true);
    try {
      window.localStorage.setItem(VIEW_KEY, value);
    } catch {
      // Persistir es opcional.
    }
  };

  const showChart = isDesktop || view === VIEWS.CHART;
  const showTable = isDesktop || view === VIEWS.TABLE;

  return (
    <Box component="section" aria-labelledby="hours-heading" sx={{ pt: 3, borderTop: 1, borderColor: "divider" }}>
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
        <Typography variant="h2" component="h2" id="hours-heading" sx={{ flex: 1, minWidth: 0 }}>
          {t("prices.hours.title")}
        </Typography>
        {!isDesktop && (
          <ToggleButtonGroup
            exclusive
            aria-label={t("prices.hours.view")}
            value={view}
            onChange={(_, value) => value && setView(value)}
            sx={{ flexShrink: 0, "& .MuiToggleButton-root": { minHeight: 44, px: 1.5, lineHeight: 1.2 } }}
          >
            <ToggleButton value={VIEWS.CHART}>{t("prices.hours.asChart")}</ToggleButton>
            <ToggleButton value={VIEWS.TABLE}>{t("prices.hours.asTable")}</ToggleButton>
          </ToggleButtonGroup>
        )}
        <PriceOptionsMenu
          units={units}
          onUnitsChange={onUnitsChange}
          // Comparar con la media es cosa de la tabla: sin ella a la vista no se ofrece.
          averageStyle={showTable ? averageStyle : null}
          onAverageStyleChange={setAverageStyle}
          onExport={onExport}
        />
      </Stack>

      {showChart && (
        <>
          <Suspense fallback={<Box sx={{ height: { xs: 260, md: 340 } }} aria-busy="true" />}>
            <HourlyPriceChart data={data} units={units} isToday={stats.isToday} animate={!switched} />
          </Suspense>

          {/* Los tramos 2.0TD explican por qué la tarde es cara y, con precio por
              tramos, son lo único que decide la factura. */}
          <Box sx={{ mt: 2 }}>
            <PeriodStrip date={date} region={region} nowHour={stats.isToday ? nowHour : null} />
          </Box>
        </>
      )}

      {showTable && (
        <Box sx={{ mt: showChart ? 4 : 0 }}>
          <HourlyTable
            hours={stats.hours}
            units={units}
            average={stats.average}
            isToday={stats.isToday}
            averageStyle={averageStyle}
          />
        </Box>
      )}

      <Button endIcon={<ArrowForwardIcon />} onClick={onNavigateToTips} sx={{ mt: 1.5, ml: -1, minHeight: 44 }}>
        {t("prices.hours.toTips")}
      </Button>
    </Box>
  );
}

export default HourByHour;
