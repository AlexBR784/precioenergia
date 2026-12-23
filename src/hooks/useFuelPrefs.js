import { useCallback, useState } from "react";
import { DEFAULT_FUEL, FUELS } from "../features/fuel/fuelData";

/**
 * Lo que se sabe del usuario en Carburantes: dónde reposta, qué coche tiene y
 * qué gasolineras ha guardado. Se pregunta una vez y se recuerda en el
 * navegador, así que la siguiente visita entra directa al resultado.
 */

export const FUEL_PREFS_KEY = "precioenergia:fuel-prefs";

export const RADIUS_OPTIONS = [5, 10, 25, 50];

export const DEFAULT_PREFS = {
  // Dónde repostar (ver `places.js`), o null si aún no se ha elegido.
  place: null,
  radiusKm: 10,
  fuel: DEFAULT_FUEL,
  liters: 50,
  // L/100 km: para contar lo que se gasta en ir y para "¿cuánto cuesta un viaje?".
  consumption: 6.5,
  // Descuento de fidelización: { brand: "Repsol", cents: 5 } o null.
  discount: null,
  // Gasolineras guardadas (ids del Ministerio).
  favorites: [],
  tripKm: 100,
};

const MAX_FAVORITES = 20;

const isPoint = (place) => Number.isFinite(place.lat) && Number.isFinite(place.lon);

const sanitizePlace = (place) => {
  if (!place || typeof place !== "object") return null;
  if (place.type === "gps") return { type: "gps" };
  if (typeof place.id !== "string" || !place.id || typeof place.provinceId !== "string") return null;
  if (place.type === "province") return { type: "province", id: place.id, provinceId: place.id };
  if (place.type === "postal" && isPoint(place)) {
    return { type: "postal", id: place.id, provinceId: place.provinceId, lat: place.lat, lon: place.lon };
  }
  if (place.type === "town") {
    return {
      type: "town",
      id: place.id,
      provinceId: place.provinceId,
      // Un municipio traído de la versión anterior aún no tiene nombre ni
      // coordenadas: los completa la pestaña al cargar el índice de lugares.
      ...(isPoint(place) && typeof place.name === "string"
        ? { name: place.name, lat: place.lat, lon: place.lon }
        : {}),
    };
  }
  return null;
};

/** La versión anterior guardaba `mode`, `provinceId` y `municipalityId`. */
const migratePlace = (raw) => {
  if (raw.place !== undefined) return raw.place;
  if (raw.mode === "nearby") return { type: "gps" };
  if (!raw.provinceId) return null;
  return raw.municipalityId
    ? { type: "town", id: raw.municipalityId, provinceId: raw.provinceId }
    : { type: "province", id: raw.provinceId, provinceId: raw.provinceId };
};

const sanitize = (raw) => {
  const prefs = { ...DEFAULT_PREFS };
  if (!raw || typeof raw !== "object") return prefs;

  prefs.place = sanitizePlace(migratePlace(raw));
  if (raw.fuel in FUELS) prefs.fuel = raw.fuel;
  if (Number.isFinite(raw.liters) && raw.liters > 0 && raw.liters <= 500) {
    prefs.liters = raw.liters;
  }
  if (RADIUS_OPTIONS.includes(raw.radiusKm)) prefs.radiusKm = raw.radiusKm;
  if (Array.isArray(raw.favorites)) {
    prefs.favorites = [...new Set(raw.favorites.filter((id) => typeof id === "string"))].slice(0, MAX_FAVORITES);
  }
  if (
    raw.discount &&
    typeof raw.discount.brand === "string" &&
    raw.discount.brand.trim() &&
    Number.isFinite(raw.discount.cents) &&
    raw.discount.cents > 0 &&
    raw.discount.cents <= 50
  ) {
    prefs.discount = { brand: raw.discount.brand.trim(), cents: raw.discount.cents };
  }
  if (Number.isFinite(raw.consumption) && raw.consumption > 0 && raw.consumption <= 40) {
    prefs.consumption = raw.consumption;
  }
  if (Number.isFinite(raw.tripKm) && raw.tripKm > 0 && raw.tripKm <= 5000) prefs.tripKm = raw.tripKm;
  return prefs;
};

const readPrefs = () => {
  try {
    return sanitize(JSON.parse(window.localStorage.getItem(FUEL_PREFS_KEY)));
  } catch {
    // Sin localStorage (modo privado, permisos) o JSON corrupto: valores por defecto.
    return { ...DEFAULT_PREFS };
  }
};

export const useFuelPrefs = () => {
  const [prefs, setPrefs] = useState(readPrefs);

  const updatePrefs = useCallback((patch) => {
    setPrefs((prev) => {
      const next = sanitize({ ...prev, ...patch });
      try {
        window.localStorage.setItem(FUEL_PREFS_KEY, JSON.stringify(next));
      } catch {
        // Persistir es opcional; la preferencia sigue viva en esta sesión.
      }
      return next;
    });
  }, []);

  return { prefs, updatePrefs };
};

export default useFuelPrefs;
