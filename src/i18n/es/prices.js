import { theHour } from "./hour.js";

/** Pestaña Precios. */
export default {
  loading: "Cargando precios",

  noData: {
    title: "Todavía no hay precios para este día",
    body: "Red Eléctrica publica los precios del día siguiente sobre las 20:15 h. Prueba con otra fecha.",
  },
  /** Mañana, antes de que salgan los precios oficiales. */
  tomorrow: {
    similar: "Mañana pinta parecida a hoy",
    change: ({ percent, cheaper }) => `Mañana pinta un ${percent}\u00a0% ${cheaper ? "más barata" : "más cara"} que hoy`,
    best: "Mejores horas",
    avoid: "Evita",
    note: "Avance calculado con el mercado mayorista y los peajes de cada tramo. Los precios oficiales se publican sobre las 20:15 h.",
  },
  error: {
    title: "No se han podido cargar los precios",
    body: "Red Eléctrica no ha respondido a tiempo. Puedes volver a intentarlo.",
  },
  csv: {
    file: "Precios luz {date}.csv",
    hour: "Hora",
    price: "Precio ({units})",
    priceTaxes: "Precio ({units}, con impuestos)",
  },

  // Lo que cuenta la portada: "Luz barata / hasta las 16:00".
  summary: {
    label: "Resumen del día",
    states: {
      cheap: "Luz barata",
      normal: "Precio normal",
      dear: "Luz cara",
    },
    until: ({ time }) => (time === "24:00" ? "hasta medianoche" : `hasta ${theHour(time)}`),
    restOfDay: "el resto del día",
    allDay: "todo el día",
    range: "de {from} a {to}",
    at: ({ time }) => `a ${theHour(time)}`,
    onAverage: "de media, {taxes}",
    compare: ({ percent, dearer, now }) => `${percent}\u00a0% ${dearer ? "más" : "menos"} que ${now ? "ahora" : "la media"}`,
    sameNow: "igual que ahora",
    sameAverage: "igual que la media",
    valleyAllDay: "Todo el día es {period} ({reason}).",
    periodUntil: "Tramo {period} hasta las {time}.",
    periodUntilDay: "Tramo {period} hasta el {day} a las {time}.",
    cheap: "Barata",
    dear: "Cara",
    best: "Lo mejor que queda",
    bestIsNow: "ahora",
    hours: "{range} h",
    hoursTomorrow: "mañana, {range} h",
    line: "Precio por horas",
    backNow: "Volver a ahora",
    backDay: "Ver el día",
    toTips: "Ver cuándo poner cada aparato",
    toTariffTips: "Ver qué te conviene con tu tarifa",
    and: " y ",
    flat: "La hora apenas importa",
    flatBody: "Entre la hora más barata y la más cara solo hay {spread}. Mover los electrodomésticos de hora apenas cambia la factura.",
  },

  options: {
    open: "Más opciones",
    unit: "Unidad",
    average: "Comparar con la media",
    csv: "Descargar en CSV",
    csvHelp: "Se abre en Excel, Numbers o Google Sheets",
  },

  hours: {
    title: "Hora a hora",
    order: "Orden de las horas",
    byHour: "Por hora",
    cheapestFirst: "Más baratas primero",
    stylePercent: "Porcentaje",
    styleBar: "Barra",
    styleArrow: "Flecha",
    night: "Madrugada",
    day: "Mañana y mediodía",
    evening: "Tarde y noche",
    periodSubtitle: "media {mean}",
    cheapest: "Las {count} más baratas",
    middle: "Intermedias",
    dearest: "Las más caras",
    colHour: "Hora",
    colPrice: "Precio",
    colVsAverage: "vs. media",
    colCost: "1 h a {kw} kW",
    nearAverage: "≈ media",
    rowAtAverage: "en la media del día",
    rowVsAverage: ({ percent, below }) => `un ${percent}\u00a0% ${below ? "más barata" : "más cara"} que la media`,
    rowNow: "Hora actual. ",
    rowSummary: "{state}, {relation}. Coste de esa hora: {cost}.",
    legendBar:
      "La raya del centro es la media del día ({mean}). La barra crece a la izquierda si la hora es más barata y a la derecha si es más cara: cuanto más larga, más se aleja.",
    legendArrow:
      "Frente a la media del día ({mean}): ↓ más barata, ↑ más cara y «–» en la media. Con color, solo las más baratas y las más caras.",
    legendPercent: "El % compara cada hora con la media del día ({mean}): en negativo, más barata; en positivo, más cara.",
    footnote: ({ kw }) =>
      `«1 h a ${kw} kW»: lo que cuesta una hora de consumo a esa potencia. Cambia la potencia en «Cuándo poner cada aparato».`,
  },

  month: {
    title: "Cómo va el mes",
    body: "La media de la luz este mes frente al anterior y al mismo mes del año pasado: lo que notarás en la factura.",
    load: "Ver cómo va el mes",
    loading: "Cargando tres meses de precios…",
    error: "Red Eléctrica no ha respondido. Vuelve a intentarlo en un rato.",
    similar: "{current} va parecido a {previous}",
    change: ({ current, previous, percent, cheaper }) =>
      `${current} va un ${percent}\u00a0% ${cheaper ? "más barato" : "más caro"} que ${previous}`,
    throughDay: "{month} (hasta el día {day})",
    vsYear: ({ percent, cheaper }) => `Este mes va un ${percent}\u00a0% ${cheaper ? "más barato" : "más caro"} que hace un año`,
    daily: "Media de cada día",
    dailyAria: "Media diaria de {days} días de {month}.",
    dailyLegend: "En verde, los días más baratos; en rojo, los más caros.",
  },
};
