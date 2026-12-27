/* eslint-disable react/prop-types */
import { Box, Container, Stack, Typography } from "@mui/material";

import Mascot from "../components/Mascot";
import SettingsButton from "../features/settings/SettingsButton";
import AdminButton from "./AdminButton";
import { HeaderNav } from "./SectionNav";
import { t } from "../i18n";
import { rich } from "../i18n/rich";

/**
 * La marca y «Ajustes»; en el ordenador, entre medias, las secciones.
 *
 * En el móvil no lleva fondo ni se queda arriba al bajar: las secciones van en su barra
 * (`BottomNav`), y entre las dos tapaban la quinta parte de una pantalla pequeña.
 */
export function AppHeader({ section, pricesShown }) {
  return (
    <Box
      component="header"
      sx={{
        position: { md: "sticky" },
        top: 0,
        zIndex: (theme) => theme.zIndex.appBar,
        bgcolor: { md: "background.paper" },
        borderBottom: { md: 1 },
        borderColor: { md: "divider" },
      }}
    >
      <Container maxWidth="lg">
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, minHeight: { xs: 60, sm: 68 } }}>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
            <Mascot size={{ xs: 36, sm: 40 }} />
            {/* El logotipo (design/marca): peso medio y la palabra clave en negrita. */}
            <Typography
              variant="h1"
              noWrap
              sx={{
                fontSize: { xs: "1.0625rem", sm: "1.25rem" },
                // Como el resto de la fila: así todos los textos apoyan en la misma línea.
                lineHeight: 1.5,
                fontWeight: 500,
                letterSpacing: "-0.02em",
              }}
            >
              {rich(
                t("layout.brand", {
                  strong: (text) => (
                    <Box component="strong" key="brand" sx={{ fontWeight: 700 }}>
                      {text}
                    </Box>
                  ),
                })
              )}
            </Typography>
          </Stack>

          <HeaderNav section={section} />

          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ ml: "auto", flexShrink: 0 }}>
            <AdminButton />
            <SettingsButton pricesShown={pricesShown} />
          </Stack>
        </Box>
      </Container>
    </Box>
  );
}

export default AppHeader;
