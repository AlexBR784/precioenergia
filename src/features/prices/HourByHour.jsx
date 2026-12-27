/* eslint-disable react/prop-types */
import { Box, Stack, Typography } from "@mui/material";

import HourlyTable from "./HourlyTable";
import PriceOptionsMenu from "./PriceOptionsMenu";
import { useAverageStyle } from "./averageStyle";
import PeriodStrip from "../../components/PeriodStrip";
import { useEnergyPrefs } from "../../hooks/useEnergyPrefs";
import { useNow } from "../../hooks/useNow";
import { t } from "../../i18n";

/**
 * "Hora a hora": la tabla con la cifra exacta de cada hora y lo que cuesta. La
 * forma del día ya la da la línea de arriba; aquí se viene a mirar un número.
 *
 * Lo que se cambia muy de vez en cuando (unidad, cómo comparar con la media,
 * descargar) está en el menú de opciones.
 */
export function HourByHour({ stats, units, onUnitsChange, date, onExport }) {
  const { region } = useEnergyPrefs();
  const nowHour = useNow().getHours();
  const [averageStyle, setAverageStyle] = useAverageStyle();

  return (
    <Box component="section" aria-labelledby="hours-heading" sx={{ pt: 3, borderTop: 1, borderColor: "divider" }}>
      <Stack direction="row" spacing={1} alignItems="center">
        <Typography variant="h2" component="h2" id="hours-heading" sx={{ flex: 1, minWidth: 0 }}>
          {t("prices.hours.title")}
        </Typography>
        <PriceOptionsMenu
          units={units}
          onUnitsChange={onUnitsChange}
          averageStyle={averageStyle}
          onAverageStyleChange={setAverageStyle}
          onExport={onExport}
        />
      </Stack>

      <HourlyTable
        hours={stats.hours}
        units={units}
        average={stats.average}
        isToday={stats.isToday}
        averageStyle={averageStyle}
      />

      {/* Los tramos 2.0TD explican por qué la tarde es cara y, con precio por
          tramos, son lo único que decide la factura. */}
      <Box sx={{ mt: 4 }}>
        <PeriodStrip date={date} region={region} nowHour={stats.isToday ? nowHour : null} />
      </Box>
    </Box>
  );
}

export default HourByHour;
