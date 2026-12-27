/* eslint-disable react/prop-types */
import { ButtonBase } from "@mui/material";

import { textButton } from "../theme/sx";

/** Una opción de una lista corta: solo texto, con la elegida subrayada en dorado. */
export function TextTab({ selected, children, sx, ...props }) {
  return (
    <ButtonBase
      aria-pressed={selected}
      sx={{
        ...textButton,
        fontWeight: selected ? 600 : 400,
        color: selected ? "text.primary" : "text.secondary",
        textDecoration: selected ? "underline" : "none",
        textDecorationColor: (theme) => theme.palette.secondary.main,
        textDecorationThickness: 2,
        textUnderlineOffset: 7,
        ...sx,
      }}
      {...props}
    >
      {children}
    </ButtonBase>
  );
}

export default TextTab;
