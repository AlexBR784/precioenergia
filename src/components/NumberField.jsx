/* eslint-disable react/prop-types */
import { InputAdornment, TextField } from "@mui/material";

import { useNumberText } from "../hooks/useNumberText";

/** Campo numérico con su unidad y coma decimal (`useNumberText`). */
export function NumberField({ value, onChange, unit, min, max, ...props }) {
  const field = useNumberText({ value, onChange, min, max });

  return (
    <TextField
      {...props}
      {...field}
      inputProps={{ inputMode: "decimal", ...(props.inputProps ?? {}) }}
      InputProps={unit ? { endAdornment: <InputAdornment position="end">{unit}</InputAdornment> } : undefined}
    />
  );
}

export default NumberField;
