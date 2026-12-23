import { Box, Skeleton } from "@mui/material";

/** El reloj del día mientras carga: su línea y el hueco de la cifra. */
export function ClockSkeleton() {
  return (
    <Box
      sx={{
        width: "85%",
        maxWidth: { xs: 292, md: 340 },
        aspectRatio: "1",
        my: { xs: 3.25, md: 3.75 },
        mx: "auto",
        borderRadius: "50%",
        border: "1.5px solid",
        borderColor: "divider",
        display: "grid",
        placeItems: "center",
      }}
    >
      <Skeleton variant="rounded" width={160} height={52} />
    </Box>
  );
}

export default ClockSkeleton;
