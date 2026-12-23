import { Box, Skeleton, Stack } from "@mui/material";
import ClockSkeleton from "../../components/ClockSkeleton";
import { t } from "../../i18n";

/**
 * Esqueleto de carga con la forma del contenido final, sin tarjetas: el
 * reloj con el precio, las próximas horas y el gráfico. Así, al llegar los
 * datos, nada salta de sitio.
 *
 * Los ajustes no van aquí: la pestaña enseña los de verdad mientras carga.
 */
export function PricesSkeleton() {
  return (
    <Stack spacing={{ xs: 4, md: 5 }} aria-busy="true" aria-label={t("prices.loading")}>
      <Box
        sx={{
          display: "grid",
          columnGap: 9,
          rowGap: 3.5,
          alignItems: "center",
          gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 5fr) minmax(0, 6fr)" },
        }}
      >
        <ClockSkeleton />
        <Box>
          <Skeleton variant="text" width="70%" height={36} />
          <Skeleton variant="text" sx={{ mt: 1 }} />
          <Skeleton variant="text" width="80%" />
          <Skeleton variant="text" width={130} sx={{ mt: 5 }} />
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} variant="text" height={46} />
          ))}
        </Box>
      </Box>

      <Box sx={{ pt: 3, borderTop: 1, borderColor: "divider" }}>
        <Skeleton variant="text" width={110} height={44} />
        <Skeleton variant="rounded" sx={{ mt: 1.5, height: { xs: 260, md: 340 } }} />
      </Box>
    </Stack>
  );
}

export default PricesSkeleton;
