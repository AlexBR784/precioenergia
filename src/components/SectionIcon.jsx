/* eslint-disable react/prop-types */
import { SvgIcon } from "@mui/material";

/**
 * Los iconos de las secciones y de «Ajustes», dibujados con el mismo trazo fino
 * que la línea del día. Los de Material eran macizos y con otro peso: parecían de
 * otra web.
 */
const DRAWINGS = {
  prices: <path d="M13.4 3.2 5.6 13.4h5.6l-.8 7.4 8-10.4h-5.8z" />,
  tips: <path d="M9.4 17.2v-.9c0-.8-.4-1.5-1-2a5.7 5.7 0 1 1 7.2 0c-.6.5-1 1.2-1 2v.9zM10.2 20.4h3.6" />,
  bill: <path d="M6.4 3.6h11.2v16.8l-1.9-1.4-1.8 1.4-1.9-1.4-1.9 1.4-1.8-1.4-1.9 1.4zM9.6 8.2h4.8M9.6 12h4.8" />,
  fuel: (
    <path d="M5 20.4V5.6a2 2 0 0 1 2-2h4.6a2 2 0 0 1 2 2v14.8M3.6 20.4H15M7.6 7.2H11v3.4H7.6zM13.6 12.6h1.2a1.6 1.6 0 0 1 1.6 1.6v2.6a1.8 1.8 0 0 0 3.6 0V9.4a2 2 0 0 0-.6-1.4l-2.6-2.6" />
  ),
  settings: (
    <>
      <path d="M3.6 8h8.8M17.2 8h3.2M3.6 16h3.2M11.6 16h8.8" />
      <circle cx="14.8" cy="8" r="2.4" />
      <circle cx="9.2" cy="16" r="2.4" />
    </>
  ),
};

/** `id`: una sección de `SECTIONS` o "settings". */
export function SectionIcon({ id, sx, ...props }) {
  return (
    <SvgIcon
      aria-hidden="true"
      sx={{
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 1.5,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        ...sx,
      }}
      {...props}
    >
      {DRAWINGS[id]}
    </SvgIcon>
  );
}

export default SectionIcon;
