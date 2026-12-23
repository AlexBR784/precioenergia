import { PROVINCES } from "./provinces";
import dayjs from "dayjs";
import { t } from "../../i18n";

/**
 * Lógica pura de la pestaña de carburantes: catálogo de combustibles,
 * normalización de lo que devuelve el Ministerio y cálculos sobre las
 * gasolineras. Sin React ni red, para poder razonar sobre ella (y testearla)
 * aparte, igual que `dayInsights.js` y `cheapRanges.js`.
 */

/**
 * Combustibles que se ofrecen. `field` es el nombre exacto del campo en la
 * respuesta del Ministerio y `productId` su id en `Listados/ProductosPetroliferos`
 * (lo usa el histórico filtrado por producto). Quedan fuera los que se venden por kilo (gas
 * natural, hidrógeno) o casi no existen (E10, E85): el cálculo de "llenar el
 * depósito" y el ranking tienen sentido en €/L y con suficientes estaciones.
 */
export const FUELS = {
  g95: { get label() { return t("fuel.fuels.g95"); }, field: "Precio Gasolina 95 E5", productId: 1, main: true },
  diesel: { get label() { return t("fuel.fuels.diesel"); }, field: "Precio Gasoleo A", productId: 4, main: true },
  glp: { get label() { return t("fuel.fuels.glp"); }, field: "Precio Gases licuados del petróleo", productId: 17, main: true },
  g98: { get label() { return t("fuel.fuels.g98"); }, field: "Precio Gasolina 98 E5", productId: 3 },
  g95Premium: { get label() { return t("fuel.fuels.g95Premium"); }, field: "Precio Gasolina 95 E5 Premium", productId: 20 },
  dieselPremium: { get label() { return t("fuel.fuels.dieselPremium"); }, field: "Precio Gasoleo Premium", productId: 5 },
  // HVO: sirve en cualquier motor diésel y ya lo vende una de cada cinco
  // gasolineras de Madrid, más que el GLP.
  dieselRenewable: { get label() { return t("fuel.fuels.dieselRenewable"); }, field: "Precio Diésel Renovable", productId: 27 },
};

export const MAIN_FUELS = Object.keys(FUELS).filter((key) => FUELS[key].main);
export const OTHER_FUELS = Object.keys(FUELS).filter((key) => !FUELS[key].main);
export const DEFAULT_FUEL = "g95";

/** "1,829" -> 1.829; cadena vacía o basura -> null. */
export const parseNumber = (raw) => {
  if (typeof raw !== "string" || raw.trim() === "") return null;
  const value = parseFloat(raw.replace(",", "."));
  return Number.isFinite(value) ? value : null;
};

const SMALL_WORDS = new Set(["de", "del", "la", "las", "el", "los", "y", "a", "en", "al"]);

/**
 * La API devuelve todo en mayúsculas ("AVENIDA CASTILLA LA MANCHA, 26"). Se
 * pasa a mayúscula inicial, pero se respetan siglas ("CR", "BP") y vías con
 * número ("CM-332", "AP-7").
 */
export const titleCase = (text) =>
  String(text ?? "")
    .trim()
    .split(/(\s+)/)
    .map((token) => {
      if (/^\s*$/.test(token)) return token;
      if (/\d/.test(token)) return token.toUpperCase();
      const letters = token.replace(/[^\p{L}]/gu, "");
      const lower = token.toLowerCase();
      // También entre paréntesis: "PIRINEOS (DE LOS)".
      if (SMALL_WORDS.has(lower.replace(/[(),]/g, ""))) return lower;
      if (letters.length <= 2) return token.toUpperCase();
      return lower.replace(/(^|[(\-/])(\p{L})/gu, (_, sep, char) => sep + char.toUpperCase());
    })
    .join("")
    // "A 68" es la autovía, no la preposición.
    .replace(/(^|[\s(])a (?=\d)/g, "$1A ")
    // La primera palabra siempre empieza en mayúscula, aunque sea "de" o "la".
    .replace(/^\p{L}/u, (char) => char.toUpperCase());

/**
 * Rótulo "Nº 10.935" = sin marca reconocible: se guarda vacío y se nombra al
 * pintar ("Independiente" en el idioma activo), porque las gasolineras
 * normalizadas se quedan en caché aunque se cambie de idioma.
 */
const brandOf = (raw) => {
  const text = String(raw ?? "").trim();
  if (!text || /^n[º°o]\.?\s*\d/i.test(text)) return "";
  return titleCase(text);
};

/**
 * Convierte una gasolinera cruda del Ministerio en lo mínimo que usa la app.
 * Se guarda así (y no el objeto original de ~40 campos) porque una provincia
 * grande son ~1 MB de JSON y se mantiene en caché.
 */
export const normalizeStation = (raw) => {
  const prices = {};
  Object.entries(FUELS).forEach(([key, fuel]) => {
    prices[key] = parseNumber(raw[fuel.field]);
  });

  return {
    id: String(raw.IDEESS),
    brand: brandOf(raw["Rótulo"]),
    // Algunas acaban en coma, y detrás va el municipio.
    address: titleCase(raw["Dirección"]).replace(/[\s,]+$/, ""),
    postalCode: raw["C.P."] ?? "",
    locality: titleCase(raw.Localidad),
    municipality: titleCase(raw.Municipio),
    municipalityId: String(raw.IDMunicipio),
    provinceId: String(raw.IDProvincia),
    lat: parseNumber(raw.Latitud),
    lon: parseNumber(raw["Longitud (WGS84)"]),
    schedule: String(raw.Horario ?? "").trim(),
    // "R" = venta restringida (socios, flotas): no sirve a un particular.
    restricted: raw["Tipo Venta"] === "R",
    prices,
    // No es combustible, pero quien tiene un diésel moderno lo repone cada
    // pocos miles de kilómetros: se enseña junto a los datos de la gasolinera.
    adblue: parseNumber(raw["Precio Adblue"]),
  };
};

/** "24/10/2026 15:01:58" o "08/12/2026 9:45:12" (hora de Madrid) -> Date, o null. */
export const parseUpdatedAt = (raw) => {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4}) (\d{1,2}):(\d{2})/.exec(String(raw ?? "").trim());
  if (!match) return null;
  const [, day, month, year, hour, minute] = match.map(Number);
  return new Date(year, month - 1, day, hour, minute);
};

/**
 * El Ministerio regenera los precios cada media hora. Si los que se enseñan
 * tienen más de dos horas, no son los de ahora: casi siempre es que su
 * servicio no responde y el service worker ha servido la última copia
 * guardada, que puede tener días.
 */
const STALE_AFTER_MS = 2 * 60 * 60_000;

export const isStale = (updatedAt, now = new Date()) =>
  updatedAt instanceof Date && now - updatedAt > STALE_AFTER_MS;

/** Distancia en km entre dos coordenadas (fórmula de Haversine). */
export const haversineKm = (lat1, lon1, lat2, lon2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
};

/**
 * Las `count` provincias más cercanas a un punto. Se piden dos porque cerca de
 * un límite provincial la gasolinera más próxima puede estar en la vecina, y
 * con un solo punto por provincia la "más cercana" no siempre es la correcta.
 */
export const nearestProvinceIds = (lat, lon, count = 2) =>
  PROVINCES.map((province) => ({
    id: province.id,
    distance: Math.min(
      ...province.points.map(([pLat, pLon]) => haversineKm(lat, lon, pLat, pLon))
    ),
  }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, count)
    .map(({ id }) => id);

// ---------------------------------------------------------------------------
// Horarios
// ---------------------------------------------------------------------------

const DAY_INDEX = { L: 0, M: 1, X: 2, J: 3, V: 4, S: 5, D: 6 };

/** "L-V" -> [0..4]; "S-D" -> [5,6]; "D" -> [6]; con comas o "y" -> unión. */
const parseDays = (spec) => {
  const days = new Set();
  for (const part of spec.split(/[,y]/i)) {
    const range = /^\s*([LMXJVSD])\s*-\s*([LMXJVSD])\s*$/i.exec(part);
    const single = /^\s*([LMXJVSD])\s*$/i.exec(part);
    if (range) {
      let day = DAY_INDEX[range[1].toUpperCase()];
      const end = DAY_INDEX[range[2].toUpperCase()];
      // Un rango "S-L" daría la vuelta a la semana.
      for (let guard = 0; guard < 7; guard += 1) {
        days.add(day);
        if (day === end) break;
        day = (day + 1) % 7;
      }
    } else if (single) {
      days.add(DAY_INDEX[single[1].toUpperCase()]);
    } else if (part.trim()) {
      return null;
    }
  }
  return days.size ? days : null;
};

/** "07:00-14:00 y 16:00-20:00" o "24H" -> [[420, 840], [960, 1200]] (minutos). */
const parseTimes = (spec) => {
  if (/24\s*H/i.test(spec)) return [[0, 1440]];
  const ranges = [];
  const pattern = /(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/g;
  let match = pattern.exec(spec);
  while (match) {
    const open = Number(match[1]) * 60 + Number(match[2]);
    let close = Number(match[3]) * 60 + Number(match[4]);
    // "06:00-00:00" cierra a medianoche; "22:00-06:00" cruza al día siguiente.
    if (close <= open) close += 1440;
    ranges.push([open, close]);
    match = pattern.exec(spec);
  }
  return ranges.length ? ranges : null;
};

/**
 * Convierte el texto libre del Ministerio ("L-V: 06:00-22:00; S-D: 07:00-22:00")
 * en tramos por día de la semana. Devuelve null si no se entiende nada, para
 * no afirmar "cerrada" cuando solo es un formato que no conocemos.
 *
 * Unas 500 gasolineras publican un único tramo con "L" ("L: 24H",
 * "L: 06:00-22:00"): es el horario de todos los días mal rellenado, no una
 * gasolinera que solo abre los lunes.
 */
export const parseSchedule = (text) => {
  const week = Array.from({ length: 7 }, () => []);
  let understood = false;
  const segments = String(text ?? "").split(";").filter((segment) => segment.trim());

  for (const segment of segments) {
    const colon = segment.indexOf(":");
    if (colon === -1) continue;
    const spec = segment.slice(0, colon);
    const everyDay = segments.length === 1 && spec.trim().toUpperCase() === "L";
    const days = parseDays(everyDay ? "L-D" : spec);
    const times = parseTimes(segment.slice(colon + 1));
    if (!days || !times) continue;
    understood = true;
    days.forEach((day) => week[day].push(...times));
  }

  return understood ? week : null;
};

const DAY_MINUTES = 1440;
const WEEK_MINUTES = 7 * DAY_MINUTES;

/** Tramos de la semana en minutos desde el lunes a las 0:00, unidos si se tocan. */
const weekRanges = (week) => {
  const ranges = week
    .flatMap((day, index) => day.map(([open, close]) => [index * DAY_MINUTES + open, index * DAY_MINUTES + close]))
    .sort((a, b) => a[0] - b[0]);
  return ranges.reduce((merged, [open, close]) => {
    const last = merged[merged.length - 1];
    // "00:00-23:59" es todo el día: un minuto de hueco no es un cierre.
    if (last && open <= last[1] + 1) last[1] = Math.max(last[1], close);
    else merged.push([open, close]);
    return merged;
  }, []);
};

/**
 * Cómo está la gasolinera ahora, según su horario:
 *
 * - `{ state: "always" }`: abierta las 24 horas (o al menos un día entero más).
 * - `{ state: "open", at }`: abierta hasta `at`.
 * - `{ state: "closed", at, days }`: cerrada; abre a la hora `at`, dentro de
 *   `days` días (0 = hoy).
 * - `null` si el horario no se entiende.
 *
 * `at` es un Date. No tiene en cuenta los festivos: el Ministerio no los da.
 */
export const openStatus = (text, now = new Date()) => {
  const week = parseSchedule(text);
  if (!week) return null;

  const today = (now.getDay() + 6) % 7;
  const minute = today * DAY_MINUTES + now.getHours() * 60 + now.getMinutes();
  const dateAt = (target) => {
    const date = new Date(now);
    date.setHours(0, target - today * DAY_MINUTES, 0, 0);
    return date;
  };

  // La semana siguiente también, para el domingo por la noche.
  const base = weekRanges(week);
  const ranges = weekRanges([[...base, ...base.map(([open, close]) => [open + WEEK_MINUTES, close + WEEK_MINUTES])]]);
  // El último tramo del domingo puede acabar ya entrado el lunes.
  const spill = base.find(([open, close]) => close > WEEK_MINUTES && minute < close - WEEK_MINUTES && open < WEEK_MINUTES);
  const current = ranges.find(([open, close]) => minute >= open && minute < close) ?? (spill && [0, spill[1] - WEEK_MINUTES]);

  if (current) {
    return current[1] - minute >= DAY_MINUTES ? { state: "always" } : { state: "open", at: dateAt(current[1]) };
  }
  const next = ranges.find(([open]) => open > minute);
  if (!next) return null;
  return { state: "closed", at: dateAt(next[0]), days: Math.floor(next[0] / DAY_MINUTES) - today };
};

// ---------------------------------------------------------------------------
// Filtrado y estadísticas
// ---------------------------------------------------------------------------

/**
 * De línea recta a carretera: en ciudad y alrededores el recorrido real es de
 * media un 30 % más largo. Es una estimación, y la app lo dice.
 */
const ROAD_FACTOR = 1.3;

/**
 * Gasolineras que pueden aparecer en el ranking: venta al público y con precio
 * del combustible elegido. Añade `price` y, si hay origen, `distanceKm` (la
 * distancia estimada por carretera).
 */
export const priceStations = (stations, fuel, origin = null) =>
  stations
    .filter((station) => !station.restricted && station.prices[fuel] != null)
    .map((station) => ({
      ...station,
      brand: station.brand || t("fuel.independent"),
      price: station.prices[fuel],
      distanceKm:
        origin && station.lat != null && station.lon != null
          ? haversineKm(origin.lat, origin.lon, station.lat, station.lon) * ROAD_FACTOR
          : null,
    }));

const percentile = (sorted, fraction) => {
  if (!sorted.length) return null;
  const index = (sorted.length - 1) * fraction;
  const low = Math.floor(index);
  const high = Math.ceil(index);
  return sorted[low] + (sorted[high] - sorted[low]) * (index - low);
};

/**
 * Resumen de precios de un conjunto de gasolineras ya filtrado y con `price`.
 *
 * `low`/`high` son los percentiles 5 y 95, no el mínimo y el máximo: hay
 * estaciones con precios disparatados (un error de tecleo, una gasolinera en
 * una isla remota) que, usadas como extremos, dejarían casi todo en el mismo
 * tramo de color. Se usan solo para clasificar en `getPriceTier`.
 */
export const computeStats = (priced) => {
  if (!priced.length) return null;

  const sorted = priced.map((station) => station.price).sort((a, b) => a - b);
  const sum = sorted.reduce((acc, value) => acc + value, 0);
  const cheapest = priced.reduce((best, s) => (s.price < best.price ? s : best));
  const priciest = priced.reduce((worst, s) => (s.price > worst.price ? s : worst));

  return {
    count: sorted.length,
    cheapest,
    priciest,
    average: sum / sorted.length,
    median: percentile(sorted, 0.5),
    low: percentile(sorted, 0.05),
    high: percentile(sorted, 0.95),
  };
};

/** "MOEVE (antes CEPSA)" y "moeve" son la misma marca a efectos del descuento. */
const brandKey = (text) =>
  String(text ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();

/**
 * Aplica el descuento de fidelización del usuario (céntimos por litro en una
 * marca) a las gasolineras de esa marca. El ranking pasa a ordenarse por lo
 * que de verdad pagaría; `listPrice` guarda el precio del surtidor.
 */
export const applyDiscount = (priced, discount) => {
  if (!discount) return priced;
  const key = brandKey(discount.brand);
  return priced.map((station) =>
    brandKey(station.brand).includes(key)
      ? { ...station, listPrice: station.price, price: station.price - discount.cents / 100 }
      : station
  );
};

/** Nombre del día de la semana (0 = domingo) en el idioma activo. */
const weekdayName = (day) => dayjs().day(day).format("dddd");

/**
 * Día de la semana más barato según unas semanas de medias diarias
 * (`[{ date, average }]`). Cada día se compara con la media de su semana para
 * que una subida general no se confunda con "los jueves son caros".
 */
export const cheapestWeekday = (points) => {
  if (!points || points.length < 14) return null;
  const weekKey = (date) => {
    const monday = new Date(date);
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    return monday.toDateString();
  };
  const weeks = new Map();
  points.forEach((point) => {
    const key = weekKey(point.date);
    weeks.set(key, [...(weeks.get(key) ?? []), point]);
  });

  const deltas = Array.from({ length: 7 }, () => []);
  weeks.forEach((weekPoints) => {
    if (weekPoints.length < 4) return;
    const mean = weekPoints.reduce((sum, p) => sum + p.average, 0) / weekPoints.length;
    weekPoints.forEach((p) => deltas[p.date.getDay()].push(p.average - mean));
  });

  const byDay = deltas
    .map((values, day) => ({
      day,
      name: weekdayName(day),
      delta: values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : null,
    }))
    .filter((entry) => entry.delta != null);
  if (byDay.length < 7) return null;

  const cheapest = byDay.reduce((best, entry) => (entry.delta < best.delta ? entry : best));
  const priciest = byDay.reduce((worst, entry) => (entry.delta > worst.delta ? entry : worst));
  return { byDay, cheapest, priciest, spread: priciest.delta - cheapest.delta };
};

/** Coste de repostar `liters` litros a `price` €/L. */
export const fillCost = (price, liters) =>
  Number.isFinite(price) && Number.isFinite(liters) ? price * liters : null;

/**
 * Lo que de verdad cuesta repostar en cada gasolinera: llenar más el
 * combustible de ir y volver. Añade `fill`, `trip`, `total` y si está abierta
 * (`status`). Sin distancia (buscando en toda una provincia) el viaje es 0.
 */
export const withCosts = (priced, { liters, consumption, now }) =>
  priced.map((station) => {
    const fill = fillCost(station.price, liters);
    const trip = ((station.distanceKm ?? 0) * 2 * consumption * station.price) / 100;
    return { ...station, fill, trip, total: fill + trip, status: openStatus(station.schedule, now) };
  });

export const SORTS = {
  VALUE: "value",
  PRICE: "price",
  DISTANCE: "distance",
};

/** En el móvil la lista y el mapa se alternan; en escritorio se ven a la vez. */
export const VIEWS = { LIST: "list", MAP: "map" };

const SORT_KEYS = {
  [SORTS.VALUE]: ["total", "distanceKm"],
  [SORTS.PRICE]: ["price", "distanceKm"],
  [SORTS.DISTANCE]: ["distanceKm", "price"],
};

/** Ordena por lo que cuesta con el viaje, por precio o por distancia, con desempate. */
export const sortStations = (stations, sort) => {
  const [first, second] = SORT_KEYS[sort];
  const compare = (a, b, key) => (a[key] ?? Infinity) - (b[key] ?? Infinity) || 0;
  return [...stations].sort((a, b) => compare(a, b, first) || compare(a, b, second));
};

/**
 * La recomendación y con qué se compara.
 *
 * `pick` es la de menor coste total entre las que no están cerradas ahora (si
 * lo están todas, entre todas). Se compara con lo que haría el usuario sin
 * mirar la app: ir a su gasolinera guardada más próxima o, si no tiene, a la
 * más cercana. Lo de la más cercana solo vale con su ubicación (`exact`): desde
 * el centro de un municipio no se sabe cuál es, y se compara con el precio
 * medio de la zona.
 */
export const recommend = (stations, { favorites, liters, average, exact }) => {
  if (!stations.length) return null;
  const open = stations.filter((station) => station.status?.state !== "closed");
  const candidates = open.length ? open : stations;
  const pick = sortStations(candidates, SORTS.VALUE)[0];

  const byDistance = sortStations(candidates, SORTS.DISTANCE);
  const usual = byDistance.find((station) => favorites.includes(station.id));
  if (usual && usual.id !== pick.id) {
    return { pick, versus: { type: "usual", station: usual, saving: usual.total - pick.total } };
  }
  if (exact) {
    const [nearest] = byDistance;
    return nearest.id === pick.id
      ? { pick, versus: { type: "isNearest" } }
      : { pick, versus: { type: "nearest", station: nearest, saving: nearest.total - pick.total } };
  }
  // Con el viaje ya descontado: es lo que se ahorra de verdad.
  return { pick, versus: { type: "average", saving: fillCost(average, liters) - pick.total } };
};

// ---------------------------------------------------------------------------
// Tendencia
// ---------------------------------------------------------------------------

/**
 * Por debajo de medio céntimo por litro en una semana el precio se considera
 * estable: en un depósito de 50 L son 25 céntimos, nada por lo que esperar.
 */
const TREND_THRESHOLD = 0.005;

/**
 * Resume la evolución del precio medio (`[{ date, average }]`, el último es
 * hoy) en una dirección para la última semana y el cambio en todo el periodo.
 * La dirección se mira en la última semana y no en las dos: lo que pasó hace
 * 14 días dice poco de lo que pasará mañana.
 */
export const summarizeTrend = (points) => {
  if (!points || points.length < 3) return null;

  const sorted = [...points].sort((a, b) => a.date - b.date);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const weekAgo = new Date(last.date);
  weekAgo.setDate(weekAgo.getDate() - 6);
  const weekRef = [...sorted].reverse().find((point) => point.date <= weekAgo) ?? first;

  const weekChange = last.average - weekRef.average;
  let direction = "flat";
  if (weekChange <= -TREND_THRESHOLD) direction = "down";
  else if (weekChange >= TREND_THRESHOLD) direction = "up";

  const averages = sorted.map((point) => point.average);
  return {
    points: sorted,
    direction,
    weekChange,
    change: last.average - first.average,
    changePct: ((last.average - first.average) / first.average) * 100,
    first,
    last,
    min: Math.min(...averages),
    max: Math.max(...averages),
  };
};
