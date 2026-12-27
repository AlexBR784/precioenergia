/* eslint-disable react/prop-types */
import { useState } from "react";
import { ButtonBase } from "@mui/material";

import Hint from "../../guide/Hint";
import { useGuide } from "../../guide/guideStore";
import { useEnergyPrefs } from "../../hooks/useEnergyPrefs";
import { textButton } from "../../theme/sx";
import { t } from "../../i18n";
import { useInstallPrompt } from "./installPrompt";
import { openSettings, useSettingsOpen } from "./settingsStore";

/**
 * «Ajustes», en la cabecera, y las pistas de lo que hay dentro.
 *
 * `pricesShown`: hay precios a la vista. Las de los impuestos y la tarifa hablan de
 * ellos: no salen sobre la carga, sobre un error ni en otra sección.
 */
export function SettingsButton({ pricesShown }) {
  const [anchor, setAnchor] = useState(null);
  const { prefs } = useEnergyPrefs();
  const { visits, seen } = useGuide();
  const install = useInstallPrompt();
  const open = useSettingsOpen();
  // La cabecera no la tapa nada: aquí vale la pantalla entera.
  const place = { anchor, placement: "bottom-end", visibleArea: "0px" };

  // Solo sale una pista por visita y las tres señalan aquí, así que van en orden: qué
  // son los precios, dónde se elige la tarifa y, cuando no quede ninguna, instalarla.
  const taxes = !prefs.taxesChosen;
  const supply = taxes && !prefs.tariff && !prefs.region;
  const pending = (taxes && !seen.taxes) || (supply && !seen.supply);

  return (
    <>
      <ButtonBase id="ajustes" ref={setAnchor} onClick={openSettings} aria-haspopup="dialog" sx={textButton}>
        {t("layout.settings.title")}
      </ButtonBase>
      {/* Quien ya usaba la web ve subir todas las cifras: se le dice por qué. */}
      <Hint id="taxes" enabled={pricesShown && !open && taxes} {...place} />
      <Hint id="supply" enabled={pricesShown && supply && Boolean(seen.taxes)} {...place} />
      {/* Desde la tercera visita: quien vuelve tanto es quien la querrá a mano. */}
      <Hint id="install" enabled={Boolean(install) && !open && visits >= 3 && !pending} {...place} />
    </>
  );
}

export default SettingsButton;
