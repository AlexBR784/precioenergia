/* eslint-disable react/prop-types */
import { Box, ButtonBase, Typography } from "@mui/material";
import CarIcon from "@mui/icons-material/DirectionsCarOutlined";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import PlaceIcon from "@mui/icons-material/PlaceOutlined";

import { FUELS } from "./fuelData";
import { placeName, shortPlaceName } from "./fuelFormat";
import { formatNumber } from "../../i18n/format";
import { t } from "../../i18n";

function ControlButton({ Icon, title, fullTitle = title, detail, action, onClick, buttonRef }) {
  return (
    <ButtonBase
      ref={buttonRef}
      onClick={onClick}
      aria-haspopup="dialog"
      aria-label={`${fullTitle}, ${detail}. ${action}`}
      sx={{
        display: "flex",
        justifyContent: "flex-start",
        gap: { xs: 1, sm: 1.25 },
        px: { xs: 1.25, sm: 1.5 },
        minHeight: 56,
        minWidth: 0,
        textAlign: "left",
        border: 1,
        borderColor: "divider",
        borderRadius: 1,
        bgcolor: "background.paper",
        "&:hover": { borderColor: "text.secondary" },
      }}
    >
      <Icon fontSize="small" sx={{ color: "text.secondary", flexShrink: 0 }} aria-hidden="true" />
      <Box component="span" sx={{ minWidth: 0, flex: 1 }}>
        <Typography component="span" noWrap sx={{ display: "block", fontWeight: 600, fontSize: "0.9375rem", lineHeight: 1.3 }}>
          {title}
        </Typography>
        <Typography component="span" variant="caption" color="text.secondary" noWrap sx={{ display: "block" }}>
          {detail}
        </Typography>
      </Box>
      <ExpandMoreIcon fontSize="small" sx={{ color: "text.secondary", flexShrink: 0 }} aria-hidden="true" />
    </ButtonBase>
  );
}

/** Dónde y con qué coche: dos botones que dicen lo elegido y abren su diálogo. */
export function FuelControls({ place, radiusKm, fuel, liters, onPlaceClick, onCarClick, carRef }) {
  return (
    <Box sx={{ display: "grid", gap: 1, gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(2, minmax(0, 300px))" } }}>
      <ControlButton
        Icon={PlaceIcon}
        title={shortPlaceName(place)}
        fullTitle={placeName(place)}
        detail={place.type === "province" ? t("fuel.place.wholeProvince") : t("fuel.place.within", { km: radiusKm })}
        action={t("fuel.place.change")}
        onClick={onPlaceClick}
      />
      <ControlButton
        Icon={CarIcon}
        title={FUELS[fuel].label}
        detail={t("fuel.car.tank", { liters: formatNumber(liters) })}
        action={t("fuel.car.change")}
        onClick={onCarClick}
        buttonRef={carRef}
      />
    </Box>
  );
}

export default FuelControls;
