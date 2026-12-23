/** Enlace de acción discreto: texto normal con un subrayado dorado. */
export const goldLink = {
  color: "text.primary",
  fontWeight: 500,
  textDecorationColor: (theme) => theme.palette.secondary.main,
  textDecorationThickness: 2,
  textUnderlineOffset: 6,
  "&:hover": { textDecorationColor: (theme) => theme.palette.text.primary },
};
