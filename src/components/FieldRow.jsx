/* eslint-disable react/prop-types */
import { useId } from "react";
import { Box, InputBase, Select, Typography } from "@mui/material";

import { useNumberText } from "../hooks/useNumberText";

/**
 * Datos que se cambian en su propia fila: qué es, a la izquierda, y lo que vale, a
 * la derecha, con un subrayado fino que dice que se puede tocar. Son las mismas
 * filas con línea de la portada, sin cajas.
 */

/** Cuánto cae el subrayado por debajo de la mitad del campo, que es más alto que el texto. */
const DROP = "calc(50% + 0.75em)";

/** El subrayado: fino y, con el foco, el doble de grueso y en tinta. */
const editable = {
  minHeight: 44,
  boxSizing: "border-box",
  borderRadius: 0,
  backgroundColor: "transparent",
  backgroundImage: (theme) => `linear-gradient(${theme.palette.text.secondary}, ${theme.palette.text.secondary})`,
  backgroundRepeat: "no-repeat",
  backgroundPosition: `0 ${DROP}`,
  backgroundSize: "100% 1px",
  "&:hover": { backgroundImage: (theme) => `linear-gradient(${theme.palette.text.primary}, ${theme.palette.text.primary})` },
  "&:focus": {
    backgroundColor: "transparent",
    backgroundImage: (theme) => `linear-gradient(${theme.palette.text.primary}, ${theme.palette.text.primary})`,
    backgroundSize: "100% 2px",
  },
};

/**
 * Lo que mide una cifra de IBM Plex Sans. No en `ch`, que depende de la letra que haya
 * en ese momento: con el ancho de la de reserva, más estrecha, y la nuestra recién
 * llegada, alguna vez la última cifra salía cortada.
 */
const DIGIT = "0.6em";

const helpId = (id, help) => (help ? `${id}-help` : undefined);

/** La fila: el nombre, una ayuda corta debajo y el control. */
function Row({ id, label, labelProps, help, children }) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "baseline",
        justifyContent: "space-between",
        columnGap: 2,
        minHeight: 52,
        pb: help ? 1.25 : 0,
        borderTop: 1,
        borderColor: "divider",
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography component="label" {...labelProps} sx={{ display: "block", fontWeight: 500 }}>
          {label}
        </Typography>
        {help && (
          <Typography id={helpId(id, help)} variant="body2" color="text.secondary" sx={{ textWrap: "pretty" }}>
            {help}
          </Typography>
        )}
      </Box>
      <Box sx={{ flexShrink: 0 }}>{children}</Box>
    </Box>
  );
}

/** Un número; con `whole`, solo enteros. `placeholder` enseña cómo se escribe si está vacío. */
export function NumberRow({ label, help, unit, placeholder, value, onChange, min, max, whole }) {
  const id = useId();
  const field = useNumberText({ value, onChange, min, max, whole });
  const length = field.value.length || placeholder?.length || 0;

  return (
    <Row id={id} label={label} labelProps={{ htmlFor: id }} help={help}>
      <Box sx={{ display: "flex", alignItems: "baseline", columnGap: 0.75 }}>
        <InputBase
          id={id}
          {...field}
          placeholder={placeholder}
          className="tabular"
          inputProps={{
            inputMode: whole ? "numeric" : "decimal",
            autoComplete: "off",
            "aria-describedby": helpId(id, help),
          }}
          sx={{
            font: "inherit",
            letterSpacing: "inherit",
            "& input": { ...editable, width: `calc(${Math.max(length, 3)} * ${DIGIT})`, p: 0, textAlign: "right" },
          }}
        />
        {unit && (
          <Typography component="label" htmlFor={id} color="text.secondary">
            {unit}
          </Typography>
        )}
      </Box>
    </Row>
  );
}

/** Una opción de una lista. `display` es lo elegido, en corto; `children`, los `MenuItem`. */
export function SelectRow({ label, help, value, display, onChange, children }) {
  const id = useId();

  return (
    <Row id={id} label={label} labelProps={{ id: `${id}-label` }} help={help}>
      <Select
        id={id}
        labelId={`${id}-label`}
        variant="standard"
        disableUnderline
        displayEmpty
        value={value}
        onChange={(event) => onChange(event.target.value)}
        renderValue={() => display}
        SelectDisplayProps={{ "aria-describedby": helpId(id, help) }}
        MenuProps={{
          anchorOrigin: { vertical: "bottom", horizontal: "right" },
          transformOrigin: { vertical: "top", horizontal: "right" },
        }}
        sx={{
          font: "inherit",
          letterSpacing: "inherit",
          "& .MuiSelect-select.MuiSelect-select": {
            ...editable,
            display: "flex",
            alignItems: "center",
            py: 0,
            pl: 0,
            // La flecha también se toca: el subrayado no pasa por debajo.
            pr: 3,
            backgroundOrigin: "content-box",
            // Con el teclado, sin cursor que parpadee dentro, el subrayado solo no basta.
            "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: 2, borderRadius: "4px" },
          },
          "& .MuiSelect-icon": { right: -5 },
        }}
      >
        {children}
      </Select>
    </Row>
  );
}

/** Un dato que ya se sabe y aquí no se cambia. */
export function ValueRow({ label, help, children }) {
  const id = useId();
  return (
    <Row id={id} label={label} labelProps={{ component: "span" }} help={help}>
      <Box className="tabular" sx={{ minHeight: 44, display: "flex", alignItems: "center" }}>
        {children}
      </Box>
    </Row>
  );
}
