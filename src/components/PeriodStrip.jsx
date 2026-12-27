/* eslint-disable react/prop-types */
import { useMemo } from "react";
import { Box, Stack, Typography } from "@mui/material";

import { PERIODS, allDayValleyReason, periodsOfDay } from "../utils/tariffPeriods";
import { STATE_COLORS } from "../theme/tokens";
import { t } from "../i18n";

/** Los mismos tres colores que la línea del precio; el nombre va siempre escrito. */
const TONES = { P1: STATE_COLORS.dear, P2: STATE_COLORS.normal, P3: STATE_COLORS.cheap };

const pad = (hour) => `${String(hour).padStart(2, "0")}:00`;

/** [{ period, from, to }] con las horas seguidas del mismo tramo juntas. */
const blocksOf = (periods) =>
  periods.reduce((blocks, period, hour) => {
    const last = blocks[blocks.length - 1];
    if (last && last.period === period) last.to = hour + 1;
    else blocks.push({ period, from: hour, to: hour + 1 });
    return blocks;
  }, []);

/**
 * Los tramos de la tarifa 2.0TD (valle, llano, punta) de un día, como una
 * línea de 24 horas. Sirven a todos: con PVPC explican por qué la tarde es
 * cara, y con precio por tramos son lo único que decide cuánto se paga.
 */
export function PeriodStrip({ date, region, nowHour = null }) {
  const day = useMemo(() => new Date(date), [date]);
  const blocks = useMemo(() => blocksOf(periodsOfDay(day, region)), [day, region]);
  const allDay = allDayValleyReason(day);

  return (
    <Box component="figure" sx={{ m: 0 }}>
      <Stack direction="row" spacing={1} alignItems="baseline" justifyContent="space-between" sx={{ mb: 1.5 }}>
        <Typography variant="body2" component="figcaption" sx={{ fontWeight: 600 }}>
          {t("common.periodStrip.title")}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {allDay ? t("common.periodStrip.allDay", { reason: allDay }) : t("common.periodStrip.subtitle")}
        </Typography>
      </Stack>

      <Box
        role="img"
        aria-label={blocks
          .map((block) =>
            t("common.periodStrip.block", { period: PERIODS[block.period].label, from: pad(block.from), to: pad(block.to % 24) })
          )
          .join(", ")}
        sx={{ position: "relative", display: "flex", gap: "3px" }}
      >
        {blocks.map((block) => (
          <Box key={block.from} aria-hidden="true" sx={{ flex: block.to - block.from, minWidth: 0, textAlign: "center" }}>
            <Box sx={{ height: 3, borderRadius: 1, bgcolor: TONES[block.period] }} />
            {/* Dos horas no dan para la palabra en móvil: se queda la inicial. */}
            <Typography variant="caption" noWrap component="div" sx={{ mt: 0.75, fontWeight: 500 }}>
              {block.to - block.from >= 3 ? (
                PERIODS[block.period].label
              ) : (
                <>
                  <Box component="span" sx={{ display: { xs: "inline", sm: "none" } }}>
                    {PERIODS[block.period].label.charAt(0)}
                  </Box>
                  <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
                    {PERIODS[block.period].label}
                  </Box>
                </>
              )}
            </Typography>
          </Box>
        ))}

        {/* Ahora, con el mismo punto que en la línea del precio. */}
        {nowHour != null && (
          <Box
            aria-hidden="true"
            sx={{
              position: "absolute",
              top: 1.5,
              left: `${((nowHour + 0.5) / 24) * 100}%`,
              width: 16,
              height: 16,
              transform: "translate(-50%, -50%)",
              borderRadius: "50%",
              bgcolor: "text.primary",
              border: 4,
              borderColor: "background.default",
            }}
          />
        )}
      </Box>

      <Stack direction="row" justifyContent="space-between" sx={{ mt: 0.5 }}>
        {[0, 6, 12, 18, 24].map((hour) => (
          <Typography key={hour} variant="caption" color="text.secondary" className="tabular">
            {pad(hour)}
          </Typography>
        ))}
      </Stack>
    </Box>
  );
}

export default PeriodStrip;
