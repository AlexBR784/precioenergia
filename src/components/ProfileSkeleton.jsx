import { Box } from "@mui/material";

/** La línea del día mientras carga: una raya quieta a media altura. */
export function ProfileSkeleton() {
  return (
    <Box sx={{ height: { xs: 228, sm: 280, md: 320 }, display: "flex", alignItems: "center" }} aria-hidden="true">
      <Box sx={{ flex: 1, mx: { xs: -2, sm: -3, md: 0 }, height: 2, bgcolor: "divider" }} />
    </Box>
  );
}

export default ProfileSkeleton;
