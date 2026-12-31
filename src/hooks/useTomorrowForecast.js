import { useEffect, useState } from "react";
import axios from "axios";
import dayjs from "dayjs";
import { useNow } from "./useNow";
import { hourOf } from "./usePriceStats";
import { periodAt } from "../utils/tariffPeriods";
import { findRanges } from "../features/prices/cheapRanges";

const ENDPOINT =
  "https://apidatos.ree.es/es/datos/mercados/precios-mercados-tiempo-real";

// El mercado mayorista de mañana se publica hacia mediodía y no cambia: basta
// con pedirlo de vez en cuando. La caché es de módulo porque el avance se
// enseña en dos pestañas que se desmontan al cambiar.
const CACHE_TTL_MS = 15 * 60_000;
let cache = null; // { key, at, value }
let inflight = null; // { key, request }
const UNKNOWN = { available: false, pvpcRows: null, rows: null };
/** Consejos espera a esto para contestar; suele tardar menos de un segundo y, si no llega, se sigue sin mañana. */
const TIMEOUT_MS = 8_000;

/**
 * Medias horarias de una serie cuartohoraria, agrupadas por día. Día y hora se
 * leen tal cual los publica REE (hora peninsular), igual que el PVPC: en
 * Canarias se aplican a su hora local.
 */
const hourlyByDay = (values = []) => {
  const days = new Map();
  values.forEach(({ value, datetime = "" }) => {
    const dayKey = datetime.slice(0, 10);
    const hour = Number(datetime.slice(11, 13));
    if (!days.has(dayKey)) days.set(dayKey, new Map());
    const hours = days.get(dayKey);
    const bucket = hours.get(hour) ?? { sum: 0, count: 0 };
    bucket.sum += value;
    bucket.count += 1;
    hours.set(hour, bucket);
  });

  const result = new Map();
  days.forEach((hours, dayKey) => {
    result.set(
      dayKey,
      [...hours.entries()]
        .sort(([a], [b]) => a - b)
        .map(([hour, { sum, count }]) => ({
          datetime: `${String(hour).padStart(2, "0")}:00`,
          value: sum / count,
        }))
    );
  });
  return result;
};

const average = (rows) => rows.reduce((sum, row) => sum + row.value, 0) / rows.length;

/**
 * Del mercado al PVPC, en €/MWh: cuánto pesa el mercado y lo que suman los peajes
 * y cargos de cada tramo. El mercado solo no sirve para decir las horas buenas:
 * mandaba al mediodía días en los que lo barato era la madrugada. Son cifras
 * redondas a propósito: con otras parecidas sale casi igual, así que no hay que
 * revisarlas cada enero.
 */
const MARKET_WEIGHT = 0.8;
const PERIOD_EXTRA = { P1: 90, P2: 20, P3: 0 };

const byHour = (rows) => new Map(rows.map(({ datetime, value }) => [hourOf(datetime), value]));

/**
 * El PVPC de mañana antes de que salga: lo que cuesta hoy cada hora, más lo que
 * cambien el mercado y los peajes de su tramo (los del sábado no son los del
 * viernes). Mientras el mercado de mañana tampoco se sepa (`after`, vacío), como
 * si fuera el de hoy.
 *
 * Probado con 358 días de 2026: se queda a 1,4 céntimos por kWh, un 7 %, y las
 * mejores horas salen clavadas o a una de las reales el 83 % de los días. Por la
 * mañana, sin el mercado, la madrugada siguiente sale con un 12 % de error.
 */
const anticipate = ({ today, tomorrow, pvpcToday, before, after }) => {
  const [price, marketToday, marketTomorrow] = [pvpcToday, before, after].map(byHour);
  const extra = (day, hour) => PERIOD_EXTRA[periodAt(day.hour(hour).toDate())];
  return Array.from({ length: 24 }, (_, hour) => {
    const known = marketToday.has(hour) && marketTomorrow.has(hour);
    const market = known ? marketTomorrow.get(hour) - marketToday.get(hour) : 0;
    return {
      datetime: `${String(hour).padStart(2, "0")}:00`,
      // El día que se adelanta el reloj no hay 02:00: vale la hora anterior.
      value:
        (price.get(hour) ?? price.get(hour - 1)) + market * MARKET_WEIGHT + extra(tomorrow, hour) - extra(today, hour),
    };
  });
};

const load = async (today) => {
  const tomorrow = today.add(1, "day");
  const url = `${ENDPOINT}?start_date=${today.format("YYYY-MM-DD")}T00:00&end_date=${tomorrow.format(
    "YYYY-MM-DD"
  )}T23:59&time_trunc=hour`;

  const response = await axios.get(url, { withCredentials: false, timeout: TIMEOUT_MS });
  const included = response?.data?.included ?? [];
  const spot = included.find((item) => /spot/i.test(item?.type ?? item?.attributes?.title ?? ""));
  const pvpc = included.find((item) => /pvpc/i.test(item?.type ?? item?.attributes?.title ?? ""));

  const market = hourlyByDay(spot?.attributes?.values);
  const marketOf = (day) => market.get(day.format("YYYY-MM-DD")) ?? [];
  const pvpcOf = (day) =>
    (pvpc?.attributes?.values ?? [])
      .filter((item) => item.datetime?.slice(0, 10) === day.format("YYYY-MM-DD"))
      .map(({ value, datetime }) => ({ value, datetime: datetime.slice(11, 16) }));

  // Un día completo tiene 23-25 horas; con menos, aún no está publicado.
  const complete = (rows) => rows.length >= 23;
  const pvpcOfTomorrow = pvpcOf(tomorrow);
  /** Los precios PVPC de mañana, hora a hora, o `null` si aún no han salido. */
  const pvpcRows = complete(pvpcOfTomorrow) ? pvpcOfTomorrow : null;

  const pvpcToday = pvpcOf(today);
  if (!complete(pvpcToday)) return { ...UNKNOWN, pvpcRows, rows: pvpcRows };

  const before = marketOf(today);
  const after = complete(marketOf(tomorrow)) ? marketOf(tomorrow) : [];
  /** Mañana, hora a hora: los precios oficiales o, hasta que salen, los calculados. */
  const rows = pvpcRows ?? anticipate({ today, tomorrow, pvpcToday, before, after });
  // Sin el mercado aún se puede decir algo de esta noche, pero no de cómo viene el día.
  if (!pvpcRows && !(before.length && after.length)) return { ...UNKNOWN, rows };
  const ranges = findRanges(rows, { hours: 3, topN: 1 });

  return {
    available: true,
    pvpcRows,
    rows,
    /** Lo que cambia mañana, sobre lo que cuesta hoy de media. */
    changePct: ((average(rows) - average(pvpcToday)) / average(pvpcToday)) * 100,
    cheapest: ranges.best[0] ?? null,
    priciest: ranges.worst,
  };
};

const dayKey = (day) => day.format("YYYY-MM-DD");

/**
 * Los datos de mañana, compartidos por quien los necesite: la petición se hace
 * una vez y se guarda mientras `isValid(value, age)` la dé por buena.
 */
export const loadTomorrow = (today, isValid) => {
  const key = dayKey(today);
  if (cache?.key === key && isValid(cache.value, Date.now() - cache.at)) return Promise.resolve(cache.value);
  if (inflight?.key !== key) {
    const request = load(today)
      .then((value) => {
        cache = { key, at: Date.now(), value };
        return value;
      })
      .finally(() => {
        if (inflight?.request === request) inflight = null;
      });
    inflight = { key, request };
  }
  return inflight.request;
};

/**
 * Avance de la luz de mañana a partir del precio del mercado mayorista (spot).
 *
 * REE publica el mercado de mañana hacia mediodía, pero el PVPC no sale hasta
 * las 20:15. Con él se calcula lo que costará cada hora (`anticipate`): si mañana
 * será más barata o más cara, cuáles serán sus horas buenas y, en Consejos, si
 * compensa esperar. No son precios PVPC y la interfaz lo dice siempre.
 *
 * Con la pestaña abierta se vuelve a mirar cada cuarto de hora, hasta que salen
 * los oficiales.
 */
export const useTomorrowForecast = () => {
  const now = useNow();
  const key = dayKey(dayjs(now));
  const quarter = Math.floor(now.getTime() / CACHE_TTL_MS);
  const [found, setFound] = useState(null); // { key, value }

  useEffect(() => {
    let cancelled = false;
    loadTomorrow(dayjs(key), (value, age) => Boolean(value.pvpcRows) || age < CACHE_TTL_MS)
      .then((value) => !cancelled && setFound({ key, value }))
      // Es un extra: si falla, se queda lo que hubiera o, simplemente, no se enseña.
      .catch(() => !cancelled && setFound((last) => (last?.key === key ? last : { key, value: UNKNOWN })));
    return () => {
      cancelled = true;
    };
  }, [key, quarter]);

  // Pasada la medianoche, "mañana" es otro día: lo de ayer no vale ni un momento.
  const forecast = [found, cache].find((item) => item?.key === key)?.value ?? null;
  return { loading: !forecast, forecast };
};

export default useTomorrowForecast;
