/**
 * Datos de referencia de España que cambian por ley o por decreto: impuestos,
 * peajes, bono social, butano, gas regulado y calendario.
 *
 * Están todos aquí, con la fecha de la última revisión y de dónde salen, para
 * que actualizarlos sea tocar un solo archivo. Nada de esto viene de una API:
 * si una cifra cambia en el BOE, hay que cambiarla a mano.
 *
 * Última revisión: 31 de diciembre de 2026.
 */

import { t } from "../i18n";

export const REVIEWED_AT = "2026-12-31";

// ---------------------------------------------------------------------------
// Regiones
// ---------------------------------------------------------------------------

/**
 * El PVPC es el mismo en la Península, Baleares y Canarias (cada uno en su
 * hora local). Ceuta y Melilla tienen algunas horas distintas que la API
 * pública de REE no ofrece, y sus tramos horarios van una hora más tarde.
 * Lo que sí cambia en cada región es el impuesto indirecto.
 */
/** Impuesto indirecto: `id` fijo y nombre en el idioma activo (IVA, BEZ, VAT…). */
const tax = (id, rate) => ({
  id,
  rate,
  get name() {
    return t(`common.taxes.${id}`);
  },
});

export const REGIONS = {
  peninsula: { get label() { return t("common.regions.peninsula"); }, tax: tax("IVA", 0.21) },
  baleares: { get label() { return t("common.regions.baleares"); }, tax: tax("IVA", 0.21) },
  // IGIC al 0 % para personas físicas en su vivienda con hasta 10 kW
  // contratados (Decreto Legislativo 1/2025, art. 33.Uno.22.º); 3 % en el resto.
  canarias: { get label() { return t("common.regions.canarias"); }, tax: tax("IGIC", 0) },
  // IPSI: la luz paga el 1 % en las dos ciudades, no el 4 % general de los
  // servicios (Ceuta, art. 33.Cuatro de su ordenanza; Melilla, BOME-A-2021-410).
  ceuta: { get label() { return t("common.regions.ceuta"); }, tax: tax("IPSI", 0.01), ownPeriods: true, ownPrices: true },
  melilla: { get label() { return t("common.regions.melilla"); }, tax: tax("IPSI", 0.01), ownPeriods: true, ownPrices: true },
};

export const DEFAULT_REGION = "peninsula";

/** Región probable según la zona horaria del navegador (solo Canarias se distingue). */
export const guessRegion = () => {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (zone === "Atlantic/Canary") return "canarias";
    if (zone === "Africa/Ceuta") return "ceuta";
  } catch {
    // Sin Intl completo: Península.
  }
  return DEFAULT_REGION;
};

// ---------------------------------------------------------------------------
// Impuestos de la electricidad
// ---------------------------------------------------------------------------

/**
 * Impuesto especial sobre la electricidad: 5,11269632 % sobre energía y
 * potencia (estuvo al 0,5 % entre marzo y mayo de 2026). El IVA general de la
 * luz es del 21 % desde el 1 de junio de 2026. El Gobierno puede rebajarlos de
 * nuevo si el IPC eléctrico se dispara: revisar en cada cambio.
 */
export const ELECTRICITY_TAX = 0.0511269632;

/**
 * Fechas en las que conviene mirar si han cambiado el IVA o el impuesto
 * eléctrico. No tienen calendario fijo (van por real decreto-ley). La cláusula
 * que podía rebajarlos en noviembre y diciembre de 2026 no se activó (el IPC
 * eléctrico no pasó del 15 %) y el RDL 49/2026 no los toca en enero; sus
 * medidas acaban el 31-01-2027, así que toca mirar en febrero. Lo usa la
 * página de mantenimiento.
 */
export const TAX_WATCH_DATES = ["2027-02-01"];

/** Factor que convierte un precio de energía sin impuestos en precio final. */
export const taxFactor = (region = DEFAULT_REGION) =>
  (1 + ELECTRICITY_TAX) * (1 + (REGIONS[region] ?? REGIONS[DEFAULT_REGION]).tax.rate);

// ---------------------------------------------------------------------------
// Tarifa 2.0TD: término de potencia y otros fijos
// ---------------------------------------------------------------------------

/**
 * Término de potencia en 2027, en €/kW y año: los peajes (23,054645 y 0,431288;
 * CNMC, Resolución de 23-12-2026, BOE-A-2026-27471) más los cargos (4,194775 y
 * 0,269775; Orden TED/1395/2026, BOE-A-2026-27419). Con PVPC se suma el margen
 * de comercialización, que va solo en P1.
 */
export const POWER_TERM = {
  p1: 27.24942,
  p2: 0.701063,
  pvpcMargin: 3.113,
  /** Se fijan cada año (la CNMC en diciembre, los cargos por orden ministerial). */
  validUntil: "2027-12-31",
};

/** Alquiler del contador monofásico más habitual, en €/mes. */
export const METER_RENT_MONTH = 0.81;

// ---------------------------------------------------------------------------
// Bono social eléctrico
// ---------------------------------------------------------------------------

/**
 * Descuentos vigentes hasta el 31-01-2027 (prórroga del RDL 49/2026, art. 17)
 * sobre energía y potencia, solo con PVPC, en vivienda habitual y con hasta
 * 10 kW. Sin otra prórroga, en febrero bajan al 35 % y al 50 %. Se aplican hasta un límite de
 * consumo anual que depende del hogar; lo que lo supera se paga sin descuento.
 */
export const SOCIAL_BONUS = {
  validUntil: "2027-01-31",
  discount: { vulnerable: 0.425, severe: 0.575 },
  /**
   * IPREM anual de 14 pagas. Lo fijan los Presupuestos, y en 2027 siguen
   * prorrogados los de 2023.
   */
  iprem: 8400,
  ipremYear: 2027,
  /** kWh al año con descuento. */
  annualLimitKwh: {
    small: 1587, // una o dos personas
    three: 2222, // tres personas, o dos con un menor, o pensionistas
    four: 2698, // cuatro personas, o dos adultos con dos menores
    large: 4761, // familia numerosa
  },
  officialUrl: "https://www.bonosocial.gob.es/",
};

// ---------------------------------------------------------------------------
// Precios regulados de otros suministros
// ---------------------------------------------------------------------------

/**
 * Bombona de butano de 12,5 kg (Península y Baleares), precio máximo con
 * impuestos. Se revisa cada dos meses (el tercer martes de enero, marzo, mayo,
 * julio, septiembre y noviembre) con un tope de subida del 5 %; además hay un
 * techo de 19,55 € hasta el 30-06-2027.
 *
 * Ojo: el BOE publica el precio SIN impuestos, y el final puede cambiar entre
 * revisiones si cambia el impuesto de hidrocarburos (epígrafe 1.8, 15 €/t de
 * tipo normal). Se calcula así, sin redondear hacia arriba:
 *   (cént./kg ÷ 100 × 12,5 + €/t ÷ 1000 × 12,5) × 1,21
 * Desde el 17-11-2026 son 127,7838 cént./kg (BOE-A-2026-23896): 19,55 € con el
 * impuesto normal y 19,32 € con el impuesto a 0, que va del 1-12-2026 al
 * 31-01-2027 (RDL 25/2026, art. 15, y RDL 49/2026, art. 1).
 */
export const BUTANE = {
  price: 19.32,
  previousPrice: 19.55,
  since: "2026-12-01",
  nextReview: "2027-01-19",
  /** Hasta cuándo dura el impuesto de hidrocarburos a 0; luego sube el precio. */
  taxCutUntil: "2027-01-31",
  cap: { price: 19.55, until: "2027-06-30" },
};

/**
 * Tarifa de último recurso (TUR) del gas natural, sin impuestos. Se revisa
 * cada trimestre (enero, abril, julio y octubre). El tramo de consumo de
 * cada una está en `bill.regulated.tiers` (textos traducidos). Las de ahora,
 * en BOE-A-2026-27477.
 */
export const GAS_TUR = {
  since: "2027-01-01",
  nextReview: "2027-04-01",
  tiers: [
    { id: "TUR1", label: "TUR 1", fixedMonth: 3.82, variableKwh: 0.057922, previousVariableKwh: 0.052526 },
    { id: "TUR2", label: "TUR 2", fixedMonth: 8.15, variableKwh: 0.055823, previousVariableKwh: 0.050428 },
    { id: "TUR3", label: "TUR 3", fixedMonth: 19.28, variableKwh: 0.052384, previousVariableKwh: 0.046988 },
  ],
};

// ---------------------------------------------------------------------------
// Calendario
// ---------------------------------------------------------------------------

/**
 * Festivos que cuentan como valle todo el día en la tarifa 2.0TD: los
 * nacionales de fecha fija que no se pueden sustituir (y el 6 de enero). Los
 * autonómicos y locales NO cuentan, ni el Viernes Santo (no tiene fecha fija).
 * El nombre de cada uno sale del idioma activo.
 */
export const NATIONAL_FIXED_HOLIDAYS = ["01-01", "01-06", "05-01", "08-15", "10-12", "11-01", "12-06", "12-08", "12-25"].map(
  (md) => ({
    md,
    get name() {
      return t(`common.holidays.${md}`);
    },
  })
);

/** Domingo de Pascua (algoritmo de Meeus/Butcher), para Semana Santa. */
export const easterSunday = (year) => {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
};

export const CNMC_COMPARATOR_URL = "https://comparador.cnmc.gob.es/";
