import { useEffect, useState } from "react";
import axios from "axios";
import dayjs from "dayjs";
import { REE_TIMEOUT_MS } from "../utils/ree";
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
let inflight = null;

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
 * mandaba al mediodía días en los que lo barato era la madrugada.
 *
 * Probado con 219 días de 2026: la mejor franja sale clavada o a una hora de la
 * real el 84 % de los días (sin los peajes, el 57 %), y hacerle caso cuesta como
 * mucho un 10 % más que acertar (antes, hasta el triple). Son cifras redondas a
 * propósito: con otras parecidas sale casi igual, así que no hay que revisarlas
 * cada enero.
 */
const MARKET_WEIGHT = 0.8;
const PERIOD_EXTRA = { P1: 90, P2: 20, P3: 0 };

const toPvpc = (rows, day) =>
  rows.map(({ datetime, value }) => ({
    datetime,
    value: value * MARKET_WEIGHT + PERIOD_EXTRA[periodAt(day.hour(hourOf(datetime)).toDate())],
  }));

const load = async (today) => {
  const tomorrow = today.add(1, "day");
  const url = `${ENDPOINT}?start_date=${today.format("YYYY-MM-DD")}T00:00&end_date=${tomorrow.format(
    "YYYY-MM-DD"
  )}T23:59&time_trunc=hour`;

  const response = await axios.get(url, { withCredentials: false, timeout: REE_TIMEOUT_MS });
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
  const known = complete(marketOf(tomorrow)) && marketOf(today).length;
  if (!pvpcToday.length || !(pvpcRows || known)) return { available: false, pvpcRows };

  // Con los precios oficiales ya publicados no hay nada que calcular.
  const [before, after] = pvpcRows
    ? [pvpcToday, pvpcRows]
    : [toPvpc(marketOf(today), today), toPvpc(marketOf(tomorrow), tomorrow)];
  const ranges = findRanges(after, { hours: 3, topN: 1 });

  return {
    available: true,
    pvpcRows,
    /** Lo que cambia mañana, sobre lo que cuesta hoy de media. */
    changePct: ((average(after) - average(before)) / average(pvpcToday)) * 100,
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
  inflight =
    inflight ??
    load(today)
      .then((value) => {
        cache = { key, at: Date.now(), value };
        return value;
      })
      .finally(() => {
        inflight = null;
      });
  return inflight;
};

/**
 * Avance de la luz de mañana a partir del precio del mercado mayorista (spot).
 *
 * REE publica el mercado de mañana hacia mediodía, pero el PVPC no sale hasta
 * las 20:15. Sumándole lo que añade cada tramo (`toPvpc`) se anticipa si mañana
 * será más barata o más cara y cuáles serán sus horas buenas. No son precios
 * PVPC: la interfaz lo presenta siempre como avance y en términos relativos.
 */
export const useTomorrowForecast = (enabled = true) => {
  const [state, setState] = useState(() => ({
    loading: enabled && !cache,
    forecast: cache?.value ?? null,
  }));

  useEffect(() => {
    if (!enabled) return undefined;
    const today = dayjs().startOf("day");
    const fresh = (_, age) => age < CACHE_TTL_MS;

    if (cache?.key === dayKey(today) && fresh(null, Date.now() - cache.at)) {
      setState({ loading: false, forecast: cache.value });
      return undefined;
    }

    let cancelled = false;
    loadTomorrow(today, fresh)
      .then((value) => !cancelled && setState({ loading: false, forecast: value }))
      // Es un extra: si falla, simplemente no se enseña.
      .catch(() => !cancelled && setState({ loading: false, forecast: { available: false } }));

    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return state;
};

export default useTomorrowForecast;
