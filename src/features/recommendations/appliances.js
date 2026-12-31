import { EV_KWH_100 } from "../../data/ev";
import { t } from "../../i18n";

/**
 * Aparatos típicos de una casa, con lo que dura y lo que gasta (kWh) cada uso.
 * Un particular no sabe que su lavadora son "2 kW": sabe que tiene lavadora.
 * "Otro" deja poner duración y potencia a mano.
 *
 * Se guarda el gasto y no la potencia de la placa: una lavadora de 2 kW solo
 * los pide mientras calienta el agua. Contarlos las dos horas daba 4 kWh por
 * lavado, cuatro veces lo real, y un coste y un ahorro igual de inflados.
 *
 * Lavadora, lavavajillas, secadora y horno: media por uso de los análisis de la
 * OCU (1,03 · 0,76 · 2,0 · 0,9 kWh). Termo: calentar unos 80 L. Bici o patinete:
 * una batería de 500 Wh y un 10 % que se pierde. El coche depende de los
 * kilómetros y del cargador de cada uno.
 * https://www.ocu.org/vivienda-y-energia/equipamiento-hogar/consejos/electrodomesticos-cuanto-consumen
 *
 * `alone`: se deja programado, así que también vale de madrugada. Los demás hay
 * que ponerlos, sacarlos o vigilarlos. Una batería de litio, además, mejor no
 * dejarla cargando mientras se duerme:
 * https://www.comunidad.madrid/servicios/seguridad-emergencias-asem-112/baterias-seguras
 */
const APPLIANCES = [
  { id: "washer", hours: 2, kwh: 1 },
  { id: "dishwasher", hours: 2, kwh: 0.8 },
  { id: "dryer", hours: 1, kwh: 2 },
  { id: "oven", hours: 1, kwh: 0.9 },
  { id: "heater", hours: 3, kwh: 4.5, alone: true },
  { id: "ev", alone: true },
  { id: "bike", hours: 5, kwh: 0.55 },
];

export const APPLIANCE_IDS = APPLIANCES.map(({ id }) => id);

/** "Otro": duración y potencia a mano. */
export const OTHER = "other";

export const applianceLabel = (id) => t(id === OTHER ? "tips.when.other" : `tips.when.appliances.${id}`);

/** Un enchufe normal, los dos cargadores de casa más habituales y el trifásico, en kW. */
export const CHARGERS = [2.3, 3.7, 7.4, 11];

/** El cargador va a tope y, la última hora, solo con lo que falte. */
const atFullPower = (kwh, kw) =>
  Array.from({ length: Math.ceil(kwh / kw - 1e-9) }, (_, hour) => Math.min(kw, kwh - kw * hour));

const evenly = (kwh, hours) => Array(hours).fill(kwh / hours);

/**
 * Lo que pide lo elegido.
 *
 * @param choice lo que guarda `useAppliance`
 * @param {number} powerKw la potencia puesta a mano, para "Otro"
 * @returns {{ id: string, alone: boolean, kwh: number, kw: number, loads: number[] }}
 *   `loads` son los kWh de cada hora de uso, y `kw`, la potencia con la que se
 *   calcula en Precios lo que cuesta una hora
 */
export const usageOf = ({ id, hours, km, charger }, powerKw) => {
  if (id === OTHER) return { id, alone: false, kwh: powerKw * hours, kw: powerKw, loads: evenly(powerKw * hours, hours) };
  if (id === "ev") {
    const kwh = (km * EV_KWH_100) / 100;
    return { id, alone: true, kwh, kw: charger, loads: atFullPower(kwh, charger) };
  }
  const { alone = false, kwh, hours: length } = APPLIANCES.find((appliance) => appliance.id === id);
  return { id, alone, kwh, kw: kwh / length, loads: evenly(kwh, length) };
};

/** Los kilómetros que dan unos kWh del enchufe. */
export const kmOf = (kwh) => (kwh / EV_KWH_100) * 100;
