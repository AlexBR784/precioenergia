/* eslint-disable react/prop-types */
import { ButtonBase } from "@mui/material";

/** Una opción de una lista corta: solo texto, con la elegida subrayada en dorado. */
export function TextTab({ selected, children, ...props }) {
  return (
    <ButtonBase
      aria-pressed={selected}
      sx={{
        minHeight: 44,
        // Un botón no hereda la letra de la página.
        fontFamily: "inherit",
        fontSize: "1rem",
        fontWeight: selected ? 600 : 400,
        color: selected ? "text.primary" : "text.secondary",
        textDecoration: selected ? "underline" : "none",
        textDecorationColor: (theme) => theme.palette.secondary.main,
        textDecorationThickness: 2,
        textUnderlineOffset: 7,
        "&:hover": { color: "text.primary" },
      }}
      {...props}
    >
      {children}
    </ButtonBase>
  );
}

export default TextTab;
