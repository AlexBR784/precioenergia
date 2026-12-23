/**
 * Genera `src/features/fuel/places.json`: los municipios y códigos postales con
 * gasolinera y su punto de referencia, para buscar "¿dónde repostas?" sin
 * mandar lo que se escribe a ningún servidor.
 *
 * El punto es la mediana de sus gasolineras (la mediana, y no la media, porque
 * alguna trae las coordenadas mal). Uso: `node scripts/build-places.mjs`. Los
 * municipios cambian poco: basta con repetirlo una o dos veces al año.
 */
import { writeFileSync } from "node:fs";

const ENDPOINT =
  "https://energia.serviciosmin.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/";
const OUTPUT = new URL("../src/features/fuel/places.json", import.meta.url);

const number = (raw) => Number(String(raw).replace(",", "."));
const round = (value) => Math.round(value * 1000) / 1000;
const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};
const center = (points) => [round(median(points.map(([lat]) => lat))), round(median(points.map(([, lon]) => lon)))];

/** "Rozas de Madrid (Las)" -> "Las Rozas de Madrid"; "Alcora (l')" -> "L'Alcora". */
const naturalName = (raw) => {
  const parts = raw.trim().split("/");
  const last = /^(.*?)\s*\(([^)]+)\)$/.exec(parts[parts.length - 1]);
  if (last) {
    const article = last[2].charAt(0).toUpperCase() + last[2].slice(1);
    parts[parts.length - 1] = `${article}${article.endsWith("'") ? "" : " "}${last[1]}`;
  }
  return parts.join("/");
};

const response = await fetch(ENDPOINT, { headers: { Accept: "application/json" } });
if (!response.ok) throw new Error(`El Ministerio ha respondido ${response.status}`);
const { ListaEESSPrecio: stations } = await response.json();

const towns = new Map();
const postal = new Map();
stations
  .filter((station) => station["Tipo Venta"] !== "R")
  .forEach((station) => {
    const point = [number(station.Latitud), number(station["Longitud (WGS84)"])];
    if (!point.every(Number.isFinite)) return;
    const town = towns.get(station.IDMunicipio) ?? {
      name: naturalName(station.Municipio),
      provinceId: station.IDProvincia,
      points: [],
    };
    town.points.push(point);
    towns.set(station.IDMunicipio, town);
    const code = station["C.P."];
    if (/^\d{5}$/.test(code)) postal.set(code, [...(postal.get(code) ?? []), point]);
  });

const places = {
  // [id, nombre, provincia, lat, lon], de más a menos gasolineras: al buscar,
  // a igual coincidencia sale antes la población más grande.
  towns: [...towns]
    .sort(([, a], [, b]) => b.points.length - a.points.length)
    .map(([id, town]) => [id, town.name, town.provinceId, ...center(town.points)]),
  // código -> [lat, lon]. Sus dos primeras cifras son la provincia.
  postal: Object.fromEntries([...postal].sort(([a], [b]) => a.localeCompare(b)).map(([code, points]) => [code, center(points)])),
};

writeFileSync(OUTPUT, JSON.stringify(places));
console.log(`${places.towns.length} municipios y ${postal.size} códigos postales (${stations.length} gasolineras).`);
