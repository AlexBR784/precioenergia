/** Formateo de la pestaña de carburantes. Los euros sueltos usan `formatMoney`. */
import { fixed, formatDate, formatNumber } from "../../i18n/format";
import { t } from "../../i18n";
import { provinceName } from "./provinces";

/** 1.699 -> "1,699". El Ministerio publica tres decimales, y se ven los tres. */
export const formatLiterPrice = (price) =>
  price == null || !Number.isFinite(price) ? "—" : fixed(price, 3);

export const LITER_UNITS = "€/L";

/** 0.85 -> "900 m"; 3.4 -> "3,4 km"; 27.6 -> "28 km". */
export const formatDistance = (km) => {
  if (km == null || !Number.isFinite(km)) return "";
  if (km < 0.95) return `${Math.max(1, Math.round(km * 10)) * 100} m`;
  return `${formatNumber(km, { maximumFractionDigits: km < 10 ? 1 : 0 })} km`;
};

/** Fecha de actualización del Ministerio, p. ej. "24 oct, 15:01". */
export const formatUpdated = (date) =>
  date
    ? formatDate(date, {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

/** "abierta hasta las 22:00", "cerrada, abre mañana a las 7:00"… o null si no se sabe. */
export const formatStatus = (status) => {
  if (!status) return null;
  if (status.state === "always") return t("fuel.status.always");
  const time = formatDate(status.at, { hour: "numeric", minute: "2-digit" });
  if (status.state === "open") return t("fuel.status.open", { time });
  if (status.days === 0) return t("fuel.status.closedToday", { time });
  if (status.days === 1) return t("fuel.status.closedTomorrow", { time });
  return t("fuel.status.closedLater", { time, day: formatDate(status.at, { weekday: "long" }) });
};

/** Nombre del sitio elegido: "Alcobendas", "Código postal 28100", "Cerca de ti"… */
export const placeName = (place) => {
  if (place.type === "gps") return t("fuel.place.nearYou");
  if (place.type === "postal") return t("fuel.place.postal", { code: place.id });
  if (place.type === "province") return t("fuel.place.province", { province: provinceName(place.id) });
  return place.name ?? "";
};

/** Lo mismo cuando apenas hay sitio: el botón ya lleva el icono y el detalle debajo. */
export const shortPlaceName = (place) => {
  if (place.type === "postal") return place.id;
  if (place.type === "province") return provinceName(place.id);
  return placeName(place);
};

export const directionsUrl = (station) =>
  `https://www.google.com/maps/dir/?api=1&destination=${station.lat},${station.lon}`;
