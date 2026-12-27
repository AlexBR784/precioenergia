/** Enlace de acción discreto: texto normal con un subrayado dorado. */
export const goldLink = {
  color: "text.primary",
  fontWeight: 500,
  textDecorationColor: (theme) => theme.palette.secondary.main,
  textDecorationThickness: 2,
  textUnderlineOffset: 6,
  "&:hover": { textDecorationColor: (theme) => theme.palette.text.primary },
};

/** La respuesta de una sección, dicha en grande: "Luz barata hasta las 16:00", "De 13:00 a 15:00". */
export const headline = {
  fontSize: { xs: "clamp(2rem, 10.6vw, 2.5rem)", sm: "3rem", md: "3.5rem" },
  fontWeight: 500,
  lineHeight: 1.1,
  letterSpacing: "-0.03em",
};
