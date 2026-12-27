import { Box, Skeleton, Stack } from "@mui/material";
import ProfileSkeleton from "../../components/ProfileSkeleton";
import { headline } from "../../theme/sx";
import { t } from "../../i18n";

/** Los mismos bloques que el contenido real y en su orden, para que no salte. */
export function RecommendationsSkeleton() {
  return (
    <Stack spacing={{ xs: 3, md: 5 }} aria-busy="true" aria-label={t("tips.loading")}>
      {/* Cuándo poner cada aparato */}
      <Box>
        <Skeleton variant="text" width={240} height={30} />
        <Skeleton variant="text" width="70%" />
        <Stack direction="row" flexWrap="wrap" useFlexGap columnGap={2.5} sx={{ mt: 1 }}>
          {[72, 88, 74, 46, 50, 112, 38].map((width, index) => (
            <Skeleton key={index} variant="text" width={width} height={44} />
          ))}
        </Stack>
        <Box sx={{ mt: { xs: 3, md: 4 } }}>
          <Box sx={headline}>
            <Skeleton variant="text" width="6.6em" sx={{ transform: "scale(1, 0.7)" }} />
          </Box>
          <Skeleton variant="text" width={190} height={28} sx={{ mt: 1.5 }} />
          <Skeleton variant="text" width="70%" height={26} />
          <Box sx={{ mt: { xs: 6.5, md: 3.5 } }}>
            <ProfileSkeleton />
          </Box>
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
