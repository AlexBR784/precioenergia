/* eslint-disable react/prop-types */
import { Box, Typography } from "@mui/material";

import { STATE_COLORS } from "../theme/tokens";
import { headline } from "../theme/sx";

/**
 * La respuesta de una sección, en dos líneas: "Luz barata / hasta las 16:00". La
 * primera lleva el color de barato o caro; con `state="normal"`, ninguno.
 */
export function Headline({ id, state = "normal", title, children }) {
  return (
    <Typography component="h2" id={id} className="tabular" sx={headline}>
      <Box component="span" sx={{ display: "block", color: STATE_COLORS[state] }}>
        {title}{" "}
      </Box>
      {children}
    </Typography>
  );
}

export default Headline;
