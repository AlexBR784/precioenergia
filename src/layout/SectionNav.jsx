/* eslint-disable react/prop-types */
import { Box } from "@mui/material";

import SectionIcon from "../components/SectionIcon";
import { SECTIONS, sectionHref } from "../hooks/useSection";
import { t } from "../i18n";

/*
 * Navegación entre secciones. La activa se marca como todo lo elegido en la
 * web (`TextTab`): el nombre en tinta y una línea dorada fina.
 *
 * Seguía la barra de Material 3, con un óvalo dorado que se deslizaba detrás del
 * icono: al quedarse el resto sin cajas ni rellenos, era lo único con otra
 * manera de decir "estás aquí", y en Factura se veían las dos casi juntas.
 *
 * Semántica: enlaces dentro de un <nav> con `aria-current="page"` en la activa;
 * se recorren con Tab. Lo activo no se dice nunca solo con el color.
 */

/**
 * El nombre de una sección. Reserva su ancho en negrita: al cambiar de sección,
 * los de al lado no se mueven.
 */
function Name({ active, children, sx }) {
  return (
    <Box
      component="span"
      data-text={children}
      sx={{
        display: "block",
        maxWidth: "100%",
        textAlign: "center",
        whiteSpace: "nowrap",
        fontWeight: active ? 600 : 400,
        "&::after": {
          content: "attr(data-text)",
          display: "block",
          height: 0,
          overflow: "hidden",
          visibility: "hidden",
          fontWeight: 600,
        },
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}

/** El enlace a una sección; el color ya dice si es la activa. */
function SectionLink({ id, active, sx, children }) {
  return (
    <Box
      component="a"
      href={sectionHref(id)}
      aria-current={active ? "page" : undefined}
      sx={{
        color: active ? "text.primary" : "text.secondary",
        textDecoration: "none",
        WebkitTapHighlightColor: "transparent",
        "&:hover": { color: "text.primary" },
        // El anillo, por dentro: el enlace llega hasta el borde de la pantalla.
        "&:focus-visible": { outlineOffset: -4 },
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}

const list = { display: "flex", m: 0, p: 0, listStyle: "none" };

/**
 * Escritorio (desde `md`): los nombres en la fila de la cabecera, junto a la
 * marca, sin iconos. La línea de la activa va sobre el borde de la cabecera.
 */
export function HeaderNav({ section }) {
  return (
    <Box
      component="nav"
      aria-label={t("layout.sections")}
      sx={{ display: { xs: "none", md: "flex" }, alignSelf: "stretch", ml: 4 }}
    >
      <Box component="ul" sx={list}>
        {SECTIONS.map((id) => {
          const active = id === section;
          return (
            <Box component="li" key={id} sx={{ display: "flex" }}>
              <SectionLink
                id={id}
                active={active}
                sx={{
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                  px: 2,
                  "&::after": {
                    content: '""',
                    position: "absolute",
                    left: 16,
                    right: 16,
                    bottom: -1,
                    height: 2,
                    bgcolor: active ? "secondary.main" : "transparent",
                  },
                }}
              >
                <Name active={active}>{t(`layout.tabs.${id}`)}</Name>
              </SectionLink>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}

/**
 * Móvil y tableta (hasta `md`): barra fija abajo, al alcance del pulgar. Los
 * nombres van de margen a margen del contenido, con el mismo hueco entre ellos.
 * Se toca toda la barra: cada enlace llega hasta la mitad del hueco, y los de los
 * extremos, hasta el borde. Por eso estos crecen la mitad: solo tienen hueco a un lado.
 *
 * Respeta la barra de inicio del iPhone (`safe-area-inset-bottom`).
 */
export function BottomNav({ section }) {
  return (
    <Box
      component="nav"
      aria-label={t("layout.sections")}
      sx={{
        display: { xs: "block", md: "none" },
        position: "fixed",
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: (theme) => theme.zIndex.appBar,
        pb: "env(safe-area-inset-bottom)",
        bgcolor: "background.paper",
        borderTop: 1,
        borderColor: "divider",
      }}
    >
      <Box
        component="ul"
        sx={{
          ...list,
          maxWidth: 640,
          mx: "auto",
          "& > li": { display: "flex", flex: "2 1 auto", minWidth: 0 },
          "& > li:first-of-type, & > li:last-of-type": { flexGrow: 1 },
          "& > li:first-of-type > a": { justifyContent: "flex-start", pl: { xs: 2, sm: 3 } },
          "& > li:last-of-type > a": { justifyContent: "flex-end", pr: { xs: 2, sm: 3 } },
        }}
      >
        {SECTIONS.map((id) => {
          const active = id === section;
          return (
            <li key={id}>
              <SectionLink
                id={id}
                active={active}
                sx={{
                  display: "flex",
                  flexGrow: 1,
                  minWidth: 0,
                  justifyContent: "center",
                }}
              >
                <Box
                  component="span"
                  sx={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 0.5,
                    minWidth: 0,
                    height: 62,
                    pt: 1.25,
                  }}
                >
                  <SectionIcon id={id} />
                  <Name
                    active={active}
                    sx={{
                      fontSize: "0.8125rem",
                      lineHeight: 1.2,
                      // Con la letra del sistema muy grande no caben: se cortan, no se pisan.
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      // Sitio para la línea, que `overflow` recortaría.
                      pb: 0.75,
                      textDecoration: active ? "underline" : "none",
                      textDecorationColor: (theme) => theme.palette.secondary.main,
                      textDecorationThickness: 2,
                      textUnderlineOffset: 5,
                    }}
                  >
                    {t(`layout.tabs.${id}`)}
                  </Name>
                </Box>
              </SectionLink>
            </li>
          );
        })}
      </Box>
    </Box>
  );
}
