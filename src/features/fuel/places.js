import { haversineKm, nearestProvinceIds } from "./fuelData";
import { PROVINCES } from "./provinces";

/**
 * Lugares donde buscar gasolineras: municipios, códigos postales y provincias.
 *
 * El índice (`places.json`, lo genera `scripts/build-places.mjs`) va en la
 * propia web y se carga al entrar en la pestaña. Así se busca al instante y lo
 * que se escribe no sale del navegador.
 *
 * Un lugar elegido se guarda así:
 * - `{ type: "gps" }`: la ubicación del navegador; las coordenadas no se guardan.
 * - `{ type: "town", id, name, provinceId, lat, lon }`
 * - `{ type: "postal", id: "28100", provinceId, lat, lon }`
 * - `{ type: "province", id, provinceId }`: sin punto de partida, sin distancias.
 */

/**
 * Otros nombres con los que se busca un municipio que el Ministerio publica
 * solo con el oficial: { nombre oficial: otros }, ya normalizados.
 */
const ALIASES = {
  "a coruna": ["la coruna"],
  "a estrada": ["la estrada"],
  banyoles: ["banolas"],
  barakaldo: ["baracaldo"],
  bilbao: ["bilbo"],
  eivissa: ["ibiza"],
  errenteria: ["renteria"],
  ferrol: ["el ferrol"],
  figueres: ["figueras"],
  getxo: ["guecho"],
  girona: ["gerona"],
  hondarribia: ["fuenterrabia"],
  leioa: ["lejona"],
  lleida: ["lerida"],
  ourense: ["orense"],
  ponteareas: ["puenteareas"],
  roses: ["rosas"],
  sanxenxo: ["sangenjo"],
  terrassa: ["tarrasa"],
  "vilagarcia de arousa": ["villagarcia de arosa"],
  zarautz: ["zarauz"],
};

const searchKeys = (name) => {
  const key = normalize(name);
  // "Sant Cugat" también se busca como "San Cugat".
  return [key, ...(ALIASES[key] ?? []), ...(key.startsWith("sant ") ? [key.replace("sant ", "san ")] : [])];
};

let loading = null;

export const loadPlaces = () => {
  loading ??= import("./places.json")
    .then(({ default: { towns, postal } }) => ({
      towns: towns.map(([id, name, provinceId, lat, lon]) => ({
        type: "town",
        id,
        name,
        provinceId,
        lat,
        lon,
        keys: searchKeys(name),
      })),
      postal,
    }))
    .catch((error) => {
      loading = null;
      throw error;
    });
  return loading;
};

const normalize = (text) =>
  String(text)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\d]+/gu, " ")
    .trim();

const MAX_RESULTS = 8;

/** Quita lo que solo sirve para buscar, para no guardarlo en las preferencias. */
const clean = ({ type, id, name, provinceId, lat, lon }) => ({ type, id, name, provinceId, lat, lon });

const keyRank = (key, query) => {
  if (key === query) return 0;
  if (key.startsWith(query)) return 1;
  // Principio de cualquier palabra: "rozas" encuentra "Las Rozas de Madrid".
  if (key.includes(` ${query}`)) return 2;
  return null;
};

const matchRank = (keys, query) => {
  const ranks = keys.map((key) => keyRank(key, query)).filter((rank) => rank != null);
  return ranks.length ? Math.min(...ranks) : null;
};

/**
 * Municipios para un código postal sin gasolinera (28009, en el centro de
 * Madrid): no está en el índice, pero el código más próximo que sí está dice
 * por dónde cae. Los que empiezan por provincia + 0 son de la capital y ahí
 * basta con uno; en el resto se ofrecen los tres más cercanos.
 */
const townsForPostal = (places, code) => {
  const [closest] = Object.keys(places.postal)
    .filter((known) => known.startsWith(code.slice(0, 3)))
    .sort((a, b) => Math.abs(a - code) - Math.abs(b - code));
  if (!closest) return [];
  const [lat, lon] = places.postal[closest];
  return places.towns
    .filter((town) => town.provinceId === code.slice(0, 2))
    .map((town) => ({ town, distance: haversineKm(lat, lon, town.lat, town.lon) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, code[2] === "0" ? 1 : 3)
    .map(({ town }) => clean(town));
};

/** Hasta ocho lugares para lo escrito: nombre de municipio o provincia, o código postal. */
export const searchPlaces = (places, text) => {
  const query = normalize(text);
  if (!places || query.length < 2) return [];

  if (/^\d+$/.test(query)) {
    const codes = Object.keys(places.postal).filter((code) => code.startsWith(query));
    if (!codes.length && query.length === 5) return townsForPostal(places, query);
    return codes.slice(0, MAX_RESULTS).map((code) => {
      const [lat, lon] = places.postal[code];
      return { type: "postal", id: code, provinceId: code.slice(0, 2), lat, lon };
    });
  }

  // El índice va de más a menos gasolineras y `sort` es estable: a igual
  // coincidencia sale antes la población más grande.
  const towns = places.towns
    .map((town) => ({ town, rank: matchRank(town.keys, query) }))
    .filter(({ rank }) => rank != null)
    .sort((a, b) => a.rank - b.rank)
    .map(({ town }) => clean(town));
  const provinces = PROVINCES.filter((province) => keyRank(normalize(province.name), query) != null).map(
    ({ id }) => ({ type: "province", id, provinceId: id })
  );
  return [...towns.slice(0, MAX_RESULTS - Math.min(provinces.length, 2)), ...provinces.slice(0, 2)];
};

const QUICK_CITIES = ["Madrid", "Barcelona", "Valencia", "Sevilla", "Zaragoza", "Málaga"];

/** Ciudades para probar la app con un toque, sin escribir ni dar la ubicación. */
export const quickCities = (places) =>
  QUICK_CITIES.map((name) => places?.towns.find((town) => town.name === name))
    .filter(Boolean)
    .map(clean);

/** Los municipios guardados con la versión anterior solo tienen el id. */
export const findTown = (places, id) => {
  const town = places?.towns.find((candidate) => candidate.id === id);
  return town ? clean(town) : null;
};

/** Una gasolinera puede estar lejos del centro de su municipio. */
const TOWN_MARGIN_KM = 8;
const MAX_PROVINCES = 4;

/**
 * Provincias que hay que descargar para ver las gasolineras a `radiusKm` de un
 * punto, empezando por la suya. Cerca de un límite provincial pueden ser dos o
 * tres; en el interior, una (cada una pesa hasta 1 MB).
 */
export const provincesAround = (places, point, radiusKm) => {
  if (!places) return nearestProvinceIds(point.lat, point.lon, 2);

  const closest = new Map();
  places.towns.forEach((town) => {
    const distance = haversineKm(point.lat, point.lon, town.lat, town.lon);
    if (distance < (closest.get(town.provinceId) ?? Infinity)) closest.set(town.provinceId, distance);
  });
  const sorted = [...closest].sort((a, b) => a[1] - b[1]);
  return sorted
    .filter(([, distance], index) => index === 0 || distance <= radiusKm + TOWN_MARGIN_KM)
    .slice(0, MAX_PROVINCES)
    .map(([id]) => id);
};
