/* eslint-disable react/prop-types */
import { Box } from "@mui/material";

import { formatLiterPrice, LITER_UNITS } from "./fuelFormat";

/**
 * Precio por litro como en los carteles de las gasolineras: la tercera cifra
 * decimal, pequeña y en alto (1,42⁹). Se leen antes los céntimos, que es lo
 * que se compara, y la milésima sigue ahí para desempatar.
 */
export function LiterPrice({ price, units = false, sx }) {
  const text = formatLiterPrice(price);
  const hasThousandth = /\d{3}$/.test(text);

  return (
    <Box component="span" className="tabular" sx={{ whiteSpace: "nowrap", ...sx }}>
      {hasThousandth ? text.slice(0, -1) : text}
      {hasThousandth && (
        // Algo más grande y menos alto que un superíndice normal: un "0"
        // diminuto en alto se confunde con el símbolo de grado.
        <Box component="sup" sx={{ fontSize: "0.72em", lineHeight: 0, verticalAlign: "0.3em", ml: "1px" }}>
          {text.slice(-1)}
        </Box>
      )}
      {units && (
        <Box component="span" sx={{ ml: 0.5, fontSize: "0.75em", fontWeight: 600, color: "text.secondary" }}>
          {LITER_UNITS}
        </Box>
      )}
    </Box>
  );
}

export default LiterPrice;
