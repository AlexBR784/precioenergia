import { Box, Skeleton, Stack } from "@mui/material";
import ProfileSkeleton from "../../components/ProfileSkeleton";
import { headline } from "../../theme/sx";
import { t } from "../../i18n";

/**
 * Esqueleto de carga con la forma del contenido final, sin tarjetas: la frase,
 * el precio, la línea del día y las horas que hay que recordar. Así, al llegar
 * los datos, nada salta de sitio.
 *
 * Los ajustes no van aquí: la pestaña enseña los de verdad mientras carga.
 */
export function PricesSkeleton() {
  return (
    <Stack spacing={{ xs: 3, md: 5 }} aria-busy="true" aria-label={t("prices.loading")}>
      <Box
        sx={{
          display: "grid",
          columnGap: 9,
          gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) minmax(0, 400px)" },
          gridTemplateAreas: { xs: '"answer" "line" "hours"', md: '"answer hours" "line line"' },
          alignItems: "end",
        }}
      >
        <Box sx={{ gridArea: "answer" }}>
          <Box sx={headline}>
            <Skeleton variant="text" width="4.6em" sx={{ transform: "scale(1, 0.7)" }} />
            <Skeleton variant="text" width="6.6em" sx={{ transform: "scale(1, 0.7)" }} />
          </Box>
          <Skeleton variant="text" width={220} height={28} sx={{ mt: 1.5 }} />
        </Box>
        <Box sx={{ gridArea: "line", mt: { xs: 2, md: 4 } }}>
          <ProfileSkeleton />
        </Box>
        <Box sx={{ gridArea: "hours", mt: { xs: 2, md: 0 } }}>
          {[80, 60, 210].map((width) => (
            <Box key={width} sx={{ py: 1.5, borderTop: 1, borderColor: "divider" }}>
              <Skeleton variant="text" width={width} height={24} />
            </Box>
          ))}
        </Box>
      </Box>

      <Box sx={{ pt: 3, borderTop: 1, borderColor: "divider" }}>
        <Skeleton variant="text" width={110} height={44} />
        <Skeleton variant="rounded" height={260} sx={{ mt: 1 }} />
      </Box>
    </Stack>
  );
}

export default PricesSkeleton;
