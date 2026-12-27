/* eslint-disable react/prop-types */
import { Box, Typography } from "@mui/material";

import { STATE_COLORS } from "../theme/tokens";

/** Una raya con el color de barato, normal o caro. Lo que significa va siempre escrito al lado. */
export function StateDash({ state, sx }) {
  return (
    <Box
      component="span"
      aria-hidden="true"
      sx={{ flexShrink: 0, width: 14, height: 3, borderRadius: 1, bgcolor: STATE_COLORS[state], ...sx }}
    />
  );
}

/** Una fila de una lista `dl`: qué es, con el color que lleva en la línea del día si lo tiene, y cuándo o cuánto. */
export function StateRow({ state, label, children }) {
  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "space-between",
        gap: 2,
        py: 1.5,
        borderTop: 1,
        borderColor: "divider",
      }}
    >
      <Typography component="dt" sx={{ display: "flex", alignItems: "center", gap: 1.25, fontWeight: 500, flexShrink: 0 }}>
        {state && <StateDash state={state} />}
        {label}
      </Typography>
      <Typography component="dd" className="tabular" sx={{ m: 0, textAlign: "right" }}>
        {children}
      </Typography>
    </Box>
  );
}

export default StateRow;
