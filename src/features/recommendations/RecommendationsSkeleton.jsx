import { Box, Skeleton, Stack } from "@mui/material";
import ProfileSkeleton from "../../components/ProfileSkeleton";
import { headline } from "../../theme/sx";
import { t } from "../../i18n";

/** Los mismos bloques que el contenido real y en su orden, para que no salte. */
export function RecommendationsSkeleton() {
  return (
    <Box aria-busy="true" aria-label={t("tips.loading")}>
      <Skeleton variant="text" width={240} height={22} />
      <Skeleton variant="text" width={330} height={24} sx={{ mt: 0.25, maxWidth: "100%" }} />
      <Stack direction="row" flexWrap="wrap" useFlexGap columnGap={2.5} sx={{ mt: 1 }}>
        {[68, 82, 67, 44, 46, 45, 103, 32].map((width, index) => (
          <Skeleton key={index} variant="text" width={width} height={44} />
        ))}
      </Stack>
      <Box sx={{ mt: { xs: 3, md: 4 } }}>
        <Box sx={headline}>
          <Skeleton variant="text" width="3em" sx={{ transform: "scale(1, 0.7)" }} />
          <Skeleton variant="text" width="7.2em" sx={{ transform: "scale(1, 0.7)" }} />
        </Box>
        <Skeleton variant="text" width={190} height={28} sx={{ mt: 1.5 }} />
        <Skeleton variant="text" width="70%" height={26} />
        <Box sx={{ mt: { xs: 6.5, md: 3.5 } }}>
          <ProfileSkeleton />
        </Box>
      </Box>
    </Box>
  );
}

export default RecommendationsSkeleton;
