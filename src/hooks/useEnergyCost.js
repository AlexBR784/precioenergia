import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { REE_TIMEOUT_MS } from "../utils/ree";

const ENDPOINT =
  "https://apidatos.ree.es/es/datos/mercados/precios-mercados-tiempo-real";

/** Los precios PVPC de un día, hora a hora, o `null` si aún no se han publicado. */
const loadDay = async (day, signal) => {
  let response = null;
  try {
    response = await axios.get(`${ENDPOINT}?start_date=${day}T00:00&end_date=${day}T23:59&time_trunc=hour`, {
      withCredentials: false,
      timeout: REE_TIMEOUT_MS,
      signal,
    });
  } catch (error) {
    // La API responde 502 cuando aún no hay datos publicados para ese día.
    if (error?.response?.status === 502) return null;
    throw error;
  }

  // La respuesta trae dos series: PVPC (horaria) y "Precio mercado spot"
  // (cuartohoraria, 96 valores). Coger `included[0]` a ciegas funcionaba solo
  // por casualidad: para el día de mañana, hasta que se publica el PVPC sobre
  // las 20:15, la única serie que llega es la spot — y la app la mostraba como
  // si fueran precios horarios de PVPC, con 96 filas y tramos de 15 minutos
  // disfrazados de horas.
  const series = response?.data?.included?.find((item) =>
    /pvpc/i.test(item?.type ?? item?.attributes?.title ?? "")
  );
  const values = series?.attributes?.values;
  if (!values?.length) return null;

  // La hora se lee tal cual la publica REE ("2026-10-27T18:00:00.000+01:00"
  // -> "18:00") y no convertida a la zona del navegador: el PVPC se aplica en
  // la hora local de cada sitio, así que en Canarias las 18:00 del PVPC son
  // sus 18:00, no las 17:00.
  return values.map((item) => ({ ...item, datetime: item.datetime.slice(11, 16) }));
};

/**
 * Los precios de un día ("2026-12-31"); con `null` no se pide nada.
 *
 * Solo cuentan los del día que se pide ahora. Uno pasado puede tardar 10 s: al
 * volver a hoy, sus precios llegaban después y se enseñaban como si fueran los de hoy.
 */
export const useEnergyCost = (day) => {
  const [found, setFound] = useState(null); // { day, rows, failed }
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!day) return undefined;
    const controller = new AbortController();
    const finish = (value) => !controller.signal.aborted && setFound(value);
    loadDay(day, controller.signal)
      .then((rows) => finish({ day, rows }))
      // Si ya se tenían, se quedan: volver a un día y que falle no los borra.
      .catch(() => finish((last) => (last?.day === day && last.rows ? last : { day, rows: null, failed: true })));
    return () => controller.abort();
  }, [day, attempt]);

  const retry = useCallback(() => {
    setFound(null);
    setAttempt((count) => count + 1);
  }, []);

  const result = found?.day === day ? found : null;
  return {
    energyCost: result?.rows ?? null,
    loading: !result,
    timeoutFlag: Boolean(result?.failed),
    noData: Boolean(result) && !result.failed && !result.rows,
    retry,
  };
};

export default useEnergyCost;
