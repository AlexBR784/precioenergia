/* eslint-disable react/prop-types */
import { useState } from "react";
import { Box, Popover, Stack } from "@mui/material";
import { DateCalendar } from "@mui/x-date-pickers/DateCalendar";
import CalendarIcon from "@mui/icons-material/CalendarMonthOutlined";
import dayjs from "dayjs";

import TextTab from "./TextTab";
import { useNow } from "../hooks/useNow";
import { t } from "../i18n";
import { capitalize } from "../i18n/format";

/** REE publica los precios del día siguiente sobre las 20:15 h. */
const PUBLISH_HOUR = 20;
const PUBLISH_MINUTE = 15;

const tomorrowPublished = (now = dayjs()) =>
  now.hour() > PUBLISH_HOUR || (now.hour() === PUBLISH_HOUR && now.minute() >= PUBLISH_MINUTE);

/** "Hoy", "Mañana", "Ayer" o el día de la semana ("Viernes"). */
const relativeName = (day, now) => {
  const today = dayjs(now).startOf("day");
  const diff = day.startOf("day").diff(today, "day");
  if (diff === 0) return t("common.days.today");
  if (diff === 1) return t("common.days.tomorrow");
  if (diff === -1) return t("common.days.yesterday");
  return capitalize(day.format("dddd"));
};

/**
 * Selector del día de los precios, compartido por Precios y Consejos.
 *
 * Casi siempre se mira hoy o mañana, así que esos dos van a un toque, y la fecha
 * que se está viendo abre el calendario para cualquier otra. Tenía además dos
 * flechas para pasar de día en día y todo dentro de cajas: en el móvil ocupaba
 * dos filas antes del precio.
 *
 * El límite es mañana: no hay precios publicados más allá. "Mañana" avisa de
 * cuándo se publica si todavía no son las 20:15.
 */
export function DaySelector({ value, onChange }) {
  const now = useNow();
  const [anchor, setAnchor] = useState(null);

  // dayjs usa el idioma activo (lo fija `loadLanguage`).
  const day = dayjs(value);
  const today = dayjs(now).startOf("day");
  const tomorrow = today.add(1, "day");
  const isToday = day.isSame(today, "day");
  const isTomorrow = day.isSame(tomorrow, "day");

  const go = (next) => onChange(next.startOf("day"));

  return (
    <Stack
      direction="row"
      alignItems="center"
      flexWrap="wrap"
      role="group"
      aria-label={t("common.days.group")}
      sx={{ columnGap: { xs: 2, sm: 2.5 }, minWidth: 0 }}
    >
      <TextTab selected={isToday} onClick={() => go(today)}>
        {t("common.days.today")}
      </TextTab>
      {/* Si aún no hay precios se puede elegir igual: la pestaña lo explica. */}
      <TextTab
        selected={isTomorrow}
        title={tomorrowPublished(dayjs(now)) ? undefined : t("common.days.tomorrowNotYet")}
        onClick={() => go(tomorrow)}
      >
        {t("common.days.tomorrow")}
      </TextTab>
      <TextTab
        selected={!isToday && !isTomorrow}
        aria-pressed={undefined}
        aria-haspopup="dialog"
        aria-expanded={anchor ? "true" : undefined}
        aria-label={t("common.days.pick", { name: relativeName(day, now), date: day.format("LL") })}
        onClick={(event) => setAnchor(event.currentTarget)}
      >
        <CalendarIcon aria-hidden="true" sx={{ fontSize: 18, mr: 0.75 }} />
        <Box component="span" className="tabular" sx={{ whiteSpace: "nowrap" }}>
          {day.format(day.isSame(today, "year") ? "D MMM" : "D MMM YYYY").replace(".", "")}
        </Box>
      </TextTab>

      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        transformOrigin={{ vertical: "top", horizontal: "left" }}
        slotProps={{ paper: { sx: { mt: 1 } } }}
      >
        <DateCalendar
          value={day}
          maxDate={tomorrow}
          onChange={(next, state) => {
            // Al cambiar de año también avisa, sin que se haya elegido el día.
            if (state !== "finish" || !next?.isValid?.()) return;
            go(next);
            setAnchor(null);
          }}
        />
      </Popover>
    </Stack>
  );
}

export default DaySelector;
