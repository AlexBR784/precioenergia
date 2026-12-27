/* eslint-disable react/prop-types */
import { useEffect, useRef } from "react";
import { Box, ButtonBase, Dialog, Link, MenuItem, Typography, useMediaQuery } from "@mui/material";

import { SelectRow } from "../../components/FieldRow";
import { REGIONS } from "../../data/spain";
import { openTour, skipHint } from "../../guide/guideStore";
import { useEnergyPrefs } from "../../hooks/useEnergyPrefs";
import { COLOR_MODE_OPTIONS, useColorMode } from "../../theme/colorMode";
import { goldLink, headline, textButton } from "../../theme/sx";
import { startPage } from "../../utils/page";
import { LANGUAGES, t } from "../../i18n";
import { useLanguage } from "../../i18n/LanguageProvider";
import { PowerRow, RegionRow, TariffRow, TaxesRow } from "../supply/SupplyRows";
import { TariffHelp } from "../supply/TariffOptions";
import { useInstallPrompt } from "./installPrompt";
import { closeSettings, settingsOpener, useSettingsOpen } from "./settingsStore";

/** Una acción en la misma lista que los datos, con su línea arriba. */
function ActionRow({ onClick, children }) {
  return (
    <Box sx={{ borderTop: 1, borderColor: "divider" }}>
      <Link component="button" type="button" onClick={onClick} sx={{ ...goldLink, fontSize: "1rem", minHeight: 52 }}>
        {children}
      </Link>
    </Box>
  );
}

/**
 * «Ajustes»: todo lo que se elige una vez y vale en toda la web. Primero la luz de cada
 * uno, que cambia los precios y los consejos; después, el idioma y el tema.
 *
 * Eran cuatro sitios (tres iconos en la cabecera, otro en la fila del día y un enlace
 * en el pie) y había que saber cuál tocaba. En el móvil ocupa la pantalla entera, con
 * «Cerrar» donde estaba «Ajustes».
 *
 * Va fuera de `App`: al cambiar de idioma la web se pinta entera otra vez, y así sigue
 * abierto y con el foco en su sitio.
 */
export function SettingsDialog() {
  const open = useSettingsOpen();
  const fullScreen = useMediaQuery((theme) => theme.breakpoints.down("sm"));
  const { prefs, region } = useEnergyPrefs();
  const { language, setLanguage } = useLanguage();
  const { preference, setPreference } = useColorMode();
  const install = useInstallPrompt();
  const wantsTour = useRef(false);

  // Quien ya ha entrado no necesita que le digan qué hay aquí.
  useEffect(() => {
    if (open) skipHint("supply");
  }, [open]);

  // El foco vuelve a lo que se pulsó. Con otro idioma hay un botón nuevo en su lugar; con
  // otra tarifa, Consejos es otra página y se empieza por arriba. MUI ya lo devuelve,
  // pero en Safari no: allí tocar un botón no le da el foco, y no sabe quién fue.
  const afterClose = () => {
    const opener = settingsOpener();
    const target = opener?.isConnected ? opener : opener?.id && document.getElementById(opener.id);
    if (target) target.focus({ preventScroll: true });
    else if (opener) startPage();
    if (wantsTour.current) openTour();
    wantsTour.current = false;
  };

  return (
    <Dialog
      open={open}
      onClose={closeSettings}
      fullScreen={fullScreen}
      fullWidth
      maxWidth="xs"
      aria-labelledby="settings-title"
      TransitionProps={{ onExited: afterClose }}
      PaperProps={{ sx: { bgcolor: fullScreen ? "background.default" : "background.paper" } }}
    >
      <Box sx={{ px: { xs: 2, sm: 4 }, pt: { xs: 1, sm: 3 }, pb: { xs: 3, sm: 4 } }}>
        <Box
          sx={{
            display: "flex",
            flexDirection: { xs: "column-reverse", sm: "row" },
            justifyContent: "space-between",
            alignItems: { xs: "flex-start", sm: "center" },
            mb: { xs: 3.5, sm: 2 },
          }}
        >
          <Typography component="h2" id="settings-title" sx={{ ...headline, fontSize: { xs: "2.5rem", sm: "2rem" }, mt: { xs: 1.5, sm: 0 } }}>
            {t("layout.settings.title")}
          </Typography>
          {/* En euskera es «Itxi»: sin un mínimo, estrecha para el dedo. */}
          <ButtonBase
            onClick={closeSettings}
            sx={{ ...textButton, minWidth: 44, justifyContent: "flex-end", alignSelf: { xs: "flex-end", sm: "auto" } }}
          >
            {t("common.actions.close")}
          </ButtonBase>
        </Box>

        <TariffRow />
        {!prefs.tariff && (
          <Box sx={{ pb: 1.5 }}>
            <TariffHelp />
          </Box>
        )}
        <RegionRow />
        {REGIONS[region].ownPrices && (
          <Typography variant="body2" color="text.secondary" sx={{ pb: 1.5 }}>
            {t("supply.ownPrices", { region: REGIONS[region].label })}
          </Typography>
        )}
        <PowerRow />
        <TaxesRow />

        <Box sx={{ mt: 3.5 }}>
          <SelectRow
            label={t("layout.settings.language")}
            value={language}
            display={LANGUAGES[language].label}
            onChange={setLanguage}
          >
            {/* Cada idioma se escribe en sí mismo: quien no entiende el actual tiene que encontrar el suyo. */}
            {Object.entries(LANGUAGES).map(([code, { label }]) => (
              <MenuItem key={code} value={code} lang={code}>
                {label}
              </MenuItem>
            ))}
          </SelectRow>
          <SelectRow
            label={t("layout.settings.theme")}
            value={preference}
            display={t(`layout.settings.themes.${preference}`)}
            onChange={setPreference}
          >
            {COLOR_MODE_OPTIONS.map((value) => (
              <MenuItem key={value} value={value}>
                {t(`layout.settings.themes.${value}`)}
              </MenuItem>
            ))}
          </SelectRow>
          {install && <ActionRow onClick={install}>{t("layout.settings.install")}</ActionRow>}
          <ActionRow
            onClick={() => {
              // Espera a que esto se cierre: así, al terminarlo, el foco vuelve a «Ajustes».
              wantsTour.current = true;
              closeSettings();
            }}
          >
            {t("guide.tour.open")}
          </ActionRow>
        </Box>
      </Box>
    </Dialog>
  );
}

export default SettingsDialog;
