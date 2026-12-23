/* eslint-disable react/prop-types */
import { useId, useState } from "react";
import { Divider, IconButton, ListItemIcon, ListItemText, ListSubheader, Menu, MenuItem } from "@mui/material";
import CheckIcon from "@mui/icons-material/Check";
import DownloadIcon from "@mui/icons-material/FileDownloadOutlined";
import MoreIcon from "@mui/icons-material/MoreVert";

import { STYLES } from "./averageStyle";
import { UNITS } from "./priceFormat";
import { t } from "../../i18n";

const STYLE_LABELS = [
  [STYLES.PERCENT, "stylePercent"],
  [STYLES.BAR, "styleBar"],
  [STYLES.ARROW, "styleArrow"],
];

/**
 * Lo que casi nadie cambia y ocupaba tres filas de botones: la unidad, cómo
 * comparar cada hora con la media y la descarga en CSV.
 *
 * `averageStyle` a null esconde la comparación (la tabla no está a la vista).
 */
export function PriceOptionsMenu({ units, onUnitsChange, averageStyle, onAverageStyleChange, onExport }) {
  const [anchor, setAnchor] = useState(null);
  const id = useId();
  const close = () => setAnchor(null);

  // MUI recorre los hijos directos del menú: listas con `key`, no fragmentos.
  const group = (name, label, options, value, onChange) => [
    <ListSubheader key={name} role="presentation" sx={{ lineHeight: "32px", bgcolor: "transparent" }}>
      {label}
    </ListSubheader>,
    ...options.map(([option, text]) => (
      <MenuItem
        key={`${name}-${option}`}
        role="menuitemradio"
        aria-checked={option === value}
        aria-label={`${label}: ${text}`}
        onClick={() => {
          onChange(option);
          close();
        }}
        sx={{ minHeight: 44 }}
      >
        <ListItemIcon>{option === value && <CheckIcon fontSize="small" sx={{ color: "text.primary" }} />}</ListItemIcon>
        <ListItemText>{text}</ListItemText>
      </MenuItem>
    )),
  ];

  return (
    <>
      <IconButton
        id={`${id}-button`}
        aria-label={t("prices.options.open")}
        title={t("prices.options.open")}
        aria-haspopup="menu"
        aria-expanded={anchor ? "true" : undefined}
        onClick={(event) => setAnchor(event.currentTarget)}
        sx={{ width: 44, height: 44, mr: -1.25, flexShrink: 0 }}
      >
        <MoreIcon />
      </IconButton>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={close}
        MenuListProps={{ "aria-labelledby": `${id}-button` }}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        {group(
          "unit",
          t("prices.options.unit"),
          Object.values(UNITS)
            .reverse()
            .map((unit) => [unit, unit]),
          units,
          onUnitsChange
        )}
        {averageStyle && <Divider />}
        {averageStyle &&
          group(
            "average",
            t("prices.options.average"),
            STYLE_LABELS.map(([value, key]) => [value, t(`prices.hours.${key}`)]),
            averageStyle,
            onAverageStyleChange
          )}
        {onExport && <Divider />}
        {onExport && (
          <MenuItem
            onClick={() => {
              onExport();
              close();
            }}
            sx={{ minHeight: 44 }}
          >
            <ListItemIcon>
              <DownloadIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary={t("prices.options.csv")} secondary={t("prices.options.csvHelp")} />
          </MenuItem>
        )}
      </Menu>
    </>
  );
}

export default PriceOptionsMenu;
