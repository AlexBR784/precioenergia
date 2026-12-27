import { useEffect, useState } from "react";
import dayjs from "dayjs";
import { loadTomorrow } from "./useTomorrowForecast";

/** El PVPC de mañana se publica a las 20:15 (en Canarias llega antes; aquí, una hora después). */
const PUBLISHED_AT = 20 * 60 + 15;
/** Si aún no ha salido, se vuelve a mirar cada pocos minutos. */
const RETRY_MINUTES = 5;

/**
 * Los precios PVPC de mañana, sin cambiar de día, en cuanto se publican.
 *
 * Mirando hoy por la noche, lo barato suele ser la madrugada: sin esto, a las
 * 22:30 la portada solo podía hablar de la hora y media que quedaba. Es un
 * extra: si falla o no están, la página sigue como si no existiera.
 *
 * @param {boolean} enabled solo mientras se mira el día de hoy
 * @param {Date} now el reloj compartido (`useNow`)
 * @returns {Array<{datetime: string, value: number}> | null}
 */
export const useTomorrowPrices = (enabled, now) => {
  const [found, setFound] = useState(null);

  const minutes = now.getHours() * 60 + now.getMinutes();
  const key = dayjs(now).format("YYYY-MM-DD");
  const ready = found?.key === key;
  const attempt = enabled && !ready && minutes >= PUBLISHED_AT ? Math.floor(minutes / RETRY_MINUTES) : null;

  useEffect(() => {
    if (attempt == null) return undefined;
    let cancelled = false;
    loadTomorrow(dayjs(key), (value) => Boolean(value.pvpcRows))
      .then((value) => !cancelled && value.pvpcRows && setFound({ key, rows: value.pvpcRows }))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [attempt, key]);

  return enabled && ready ? found.rows : null;
};

export default useTomorrowPrices;
