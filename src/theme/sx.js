/** Enlace de acción discreto: texto normal con un subrayado dorado. */
export const goldLink = {
  color: "text.primary",
  fontWeight: 500,
  textDecorationColor: (theme) => theme.palette.secondary.main,
  textDecorationThickness: 2,
  textUnderlineOffset: 6,
  "&:hover": { textDecorationColor: (theme) => theme.palette.text.primary },
};

/** Un botón que es solo una palabra, sin subrayar: «Ajustes», «Cerrar». */
export const textButton = {
  minHeight: 44,
  // Un botón no hereda la letra de la página.
  fontFamily: "inherit",
  fontSize: "1rem",
  color: "text.secondary",
  // Solo se nota con el teclado, en las esquinas del anillo del foco.
  borderRadius: "4px",
  "&:hover": { color: "text.primary" },
};

/** La respuesta de una sección, dicha en grande: "Luz barata hasta las 16:00", "De 13:00 a 15:00". */
export const headline = {
  fontSize: { xs: "clamp(2rem, 10.6vw, 2.5rem)", sm: "3rem", md: "3.5rem" },
  fontWeight: 500,
  lineHeight: 1.1,
  letterSpacing: "-0.03em",
};

/** La línea que va justo debajo: el precio, lo que cuesta, qué hacer. */
export const lead = { mt: 1.5, fontSize: "1.25rem", lineHeight: 1.4 };
