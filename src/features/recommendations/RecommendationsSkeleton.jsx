import { Box, Skeleton, Stack } from "@mui/material";
import { t } from "../../i18n";

/** Los mismos bloques que el contenido real y en su orden, para que no salte. */
export function RecommendationsSkeleton() {
  return (
    <Stack spacing={{ xs: 4, md: 5 }} aria-busy="true" aria-label={t("tips.loading")}>
      <Skeleton variant="rounded" width={170} height={44} />

      {/* Cuándo poner cada aparato */}
      <Box>
        <Skeleton variant="text" width={240} height={30} />
        <Skeleton variant="text" width="70%" />
        <Stack direction="row" flexWrap="wrap" useFlexGap spacing={1} sx={{ mt: 2 }}>
          {[128, 118, 108, 88, 92, 142, 78].map((width, index) => (
            <Skeleton key={index} variant="rounded" width={width} height={36} />
          ))}
        </Stack>
        <Box sx={{ mt: 2.5, pt: 2.5, borderTop: 1, borderColor: "divider" }}>
          <Skeleton variant="text" width={170} />
          <Skeleton variant="text" width={130} height={52} />
          <Skeleton variant="text" width={150} />
          <Skeleton variant="text" width="60%" />
          <Skeleton variant="rounded" height={64} sx={{ mt: 2.5 }} />
        </Box>
      </Box>

      {/* Cómo viene el día */}
      <Stack direction="row" spacing={2} alignItems="center" sx={{ pt: 3, borderTop: 1, borderColor: "divider" }}>
        <Skeleton variant="circular" width={56} height={56} />
        <Box sx={{ flexGrow: 1 }}>
          <Skeleton variant="text" width={120} />
          <Skeleton variant="text" width="45%" height={32} />
          <Skeleton variant="text" width="65%" />
        </Box>
      </Stack>
    </Stack>
  );
}

export default RecommendationsSkeleton;
