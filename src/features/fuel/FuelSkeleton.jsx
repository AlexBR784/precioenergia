/* eslint-disable react/prop-types */
import { Box, Skeleton, Stack, Typography } from "@mui/material";
import { t } from "../../i18n";

/** La silueta del resultado (cartel, texto y filas) mientras llegan los precios. */
export function FuelSkeleton({ message }) {
  return (
    <Stack spacing={4} aria-busy="true" aria-label={t("fuel.loading")}>
      <Stack direction="row" spacing={2} alignItems="center">
        <Skeleton variant="rounded" sx={{ width: { xs: 124, sm: 156 }, height: 104, borderRadius: "8px" }} />
        <Box sx={{ flex: 1, maxWidth: 420 }}>
          <Skeleton variant="text" height={32} />
          <Skeleton variant="text" width="70%" />
          <Skeleton variant="text" width="85%" />
        </Box>
      </Stack>
      <Typography variant="body2" color="text.secondary" role="status">
        {message}
      </Typography>
      <Box>
        {Array.from({ length: 5 }).map((_, index) => (
          <Box key={index} sx={{ py: 1.5, borderTop: 1, borderColor: "divider" }}>
            <Skeleton variant="text" width="55%" />
            <Skeleton variant="text" width="80%" />
          </Box>
        ))}
      </Box>
    </Stack>
  );
}

export default FuelSkeleton;
