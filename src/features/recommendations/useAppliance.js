import { useState } from "react";

import { readStoredPower } from "../../hooks/usePowerKw";
import { APPLIANCE_IDS, CHARGERS, OTHER, usageOf } from "./appliances";

/**
 * Lo último que se eligió en "Cuándo poner cada aparato", guardado en el
 * navegador: quien viene cada tarde a mirar el coche no tiene que buscarlo cada
 * vez. Es una sola cosa y no una lista de lo que hay en casa, para no preguntar
 * nada antes de contestar.
 *
 * - `id`: el aparato, u "other".
 * - `hours`: lo que dura "Otro". Su potencia va aparte (`usePowerKw`), que
 *   también la usa Precios.
 * - `km`, `charger` (kW) y `ready` (la hora a la que hace falta): del coche.
 */
const KEY = "precioenergia:appliance";

/** Las horas que puede durar algo puesto a mano. */
export const MAX_HOURS = 12;
/** Los de una batería grande. */
export const MAX_KM = 500;

const DEFAULTS = { id: APPLIANCE_IDS[0], hours: 2, km: 100, charger: 7.4, ready: 8 };

const within = (value, min, max, otherwise) => (Number.isInteger(value) && value >= min && value <= max ? value : otherwise);

/**
 * Potencias que pusieron los aparatos de versiones anteriores, cuando no se
 * guardaba cuál era. Cualquier otra la escribió el usuario: se abre en "Otro".
 */
const wasTyped = () => {
  const { value, isCustom } = readStoredPower();
  const known = [2, 1.5, 2.5, 7.4, ...APPLIANCE_IDS.map((id) => usageOf({ ...DEFAULTS, id }).kw)];
  return isCustom && !known.includes(value);
};

const read = () => {
  let stored = null;
  try {
    stored = JSON.parse(window.localStorage.getItem(KEY));
  } catch {
    // Sin localStorage, o con algo ilegible: lo de siempre.
  }
  if (!stored || typeof stored !== "object") return wasTyped() ? { ...DEFAULTS, id: OTHER } : DEFAULTS;
  return {
    id: [...APPLIANCE_IDS, OTHER].includes(stored.id) ? stored.id : DEFAULTS.id,
    hours: within(stored.hours, 1, MAX_HOURS, DEFAULTS.hours),
    km: within(stored.km, 1, MAX_KM, DEFAULTS.km),
    charger: CHARGERS.includes(stored.charger) ? stored.charger : DEFAULTS.charger,
    ready: within(stored.ready, 0, 23, DEFAULTS.ready),
  };
};

export const useAppliance = () => {
  const [choice, setChoice] = useState(read);

  const updateChoice = (patch) => {
    const next = { ...choice, ...patch };
    setChoice(next);
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // Recordarlo es opcional; la elección sigue viva en esta sesión.
    }
  };

  return { choice, updateChoice };
};

export default useAppliance;
