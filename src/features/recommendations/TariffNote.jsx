import { useRef, useState } from "react";
import { Box, Link, Typography } from "@mui/material";

import { TARIFFS, useEnergyPrefs } from "../../hooks/useEnergyPrefs";
import { goldLink } from "../../theme/sx";
import { startPage } from "../../utils/page";
import { TariffHelp, TariffOptions } from "../supply/TariffOptions";
import { t } from "../../i18n";

/** Una palabra más de la frase que, para el dedo, mide 46 px: hacia arriba sobra sitio. */
const inlineLink = {
  ...goldLink,
  fontSize: "1rem",
  verticalAlign: "baseline",
  "&::after": { content: '""', position: "absolute", inset: "-14px -8px -8px" },
};

/**
 * Para qué tarifa es la mejor hora y, ahí mismo, cómo decir que se tiene otra.
 *
 * Mientras no se sepa se cuenta con PVPC, pero la mayoría de los hogares tiene un
 * contrato de mercado libre, y su hora buena puede ser otra o no haberla: va arriba,
 * antes de la respuesta, y no al final, donde solo la veía quien bajaba del todo.
 */
export function TariffNote() {
  const { prefs, updatePrefs } = useEnergyPrefs();
  const [open, setOpen] = useState(false);
  const link = useRef(null);
  const tariff = prefs.tariff ?? TARIFFS.PVPC;

  const answer = (value) => {
    setOpen(false);
    updatePrefs({ tariff: value });
    // Con la misma, la respuesta no cambia y se sigue donde se estaba; con otra, es otra página.
    if (value === tariff) link.current.focus();
    else startPage();
  };

  return (
    <>
      <Typography color="text.secondary" sx={{ mt: 0.25 }}>
        {t(`tips.tariff.note.${tariff}`)}{" "}
        <Link
          ref={link}
          component="button"
          type="button"
          aria-expanded={open}
          aria-controls="tariff-options"
          // «Cambiar», leído suelto, no dice el qué.
          aria-label={prefs.tariff ? t("tips.tariff.change") : undefined}
          onClick={() => setOpen(!open)}
          sx={inlineLink}
        >
          {t(prefs.tariff ? "tips.tariff.changeShort" : "tips.tariff.other")}
        </Link>
      </Typography>
      {open && (
        <Box id="tariff-options" sx={{ mt: 2, mb: 2.5 }}>
          <TariffOptions value={prefs.tariff} onChange={answer} />
          <Box sx={{ mt: 1.5, maxWidth: "65ch" }}>
            <TariffHelp />
          </Box>
        </Box>
      )}
    </>
  );
}

export default TariffNote;
