/** Pestaña Carburantes. */
export default {
  loading: "Cargando gasolineras",
  fuels: {
    g95: "Gasolina 95",
    diesel: "Gasóleo A",
    glp: "GLP",
    g98: "Gasolina 98",
    g95Premium: "Gasolina 95 Premium",
    dieselPremium: "Gasóleo Premium",
    dieselRenewable: "Diésel renovable (HVO)",
  },
  independent: "Independiente",

  welcome: {
    title: "Encuentra la gasolinera que más te compensa",
    body: "Comparamos el precio oficial de todas y contamos también lo que gastas en ir y volver.",
    fuel: "¿Qué combustible usas?",
    otherFuel: "Otro",
    place: "¿Dónde repostas?",
  },

  place: {
    title: "¿Dónde repostas?",
    useLocation: "Usar mi ubicación",
    locating: "Obteniendo tu ubicación…",
    search: "Municipio o código postal",
    searchHelp: "En una ciudad grande, el código postal afina más.",
    noMatch: "Sin resultados. Solo salen los sitios con gasolinera: prueba con un municipio cercano.",
    typeMore: "Escribe al menos dos letras",
    try: "O prueba con",
    privacy: "Tu ubicación no se guarda: solo se usa en tu navegador, para calcular distancias. El mapa pide al Instituto Geográfico Nacional las imágenes de la zona.",
    nearYou: "Cerca de ti",
    postal: "Código postal {code}",
    province: "Provincia de {province}",
    within: "hasta {km} km",
    wholeProvince: "toda la provincia",
    change: "Cambiar dónde repostas",
    geo: {
      denied: "Tu navegador no nos deja usar la ubicación. Escribe tu municipio o código postal, o actívala en los ajustes del navegador.",
      unavailable: "Este navegador no puede dar tu ubicación. Escribe tu municipio o código postal.",
      error: "No hemos podido obtener tu ubicación. Prueba otra vez o escribe tu municipio o código postal.",
    },
  },

  car: {
    title: "Tu coche",
    tank: "llenas {liters} L",
    change: "Cambiar los datos de tu coche",
    intro: "Con esto calculamos cuánto te cuesta repostar en cada gasolinera. Se guarda solo en este navegador.",
    fuel: "Combustible",
    liters: "Litros que llenas",
    litersHelp: "Lo normal en un turismo: 40 a 55.",
    consumption: "Consumo",
    consumptionHelp: "A los 100 km. Lo normal: 5 a 7.",
    discount: "¿Tienes descuento en alguna marca?",
    discountHelp: "Los precios oficiales no incluyen las tarjetas ni las apps de descuento. Apunta aquí el tuyo.",
    brand: "Marca",
    amount: "Descuento",
    unit: "cént./L",
  },

  tab: {
    errorTitle: "No se han podido cargar las gasolineras",
    errorBody: "El servicio del Ministerio no ha respondido a tiempo. Suele ser algo puntual.",
    stale: "Estos precios son del {updated}: el servicio del Ministerio no responde ahora mismo y pueden haber cambiado.",
    emptyTitle: "No hay gasolineras con {fuel} aquí",
    emptyFilters: "Ninguna cumple los filtros que has puesto.",
    emptyNearby: "Ninguna a menos de {km} km vende este combustible.",
    emptyArea: "Prueba con otro sitio u otro combustible.",
    clearFilters: "Quitar filtros",
    widen: "Buscar hasta {km} km",
    source: ({ updated }) =>
      `Precios que cada gasolinera comunica al Ministerio para la Transición Ecológica${
        updated ? `, actualizados el ${updated}` : ""
      }. Confírmalos en el surtidor. Los horarios no cuentan los festivos.`,
  },

  best: {
    title: "{brand} es la que más te compensa",
    titleArea: "{brand} es la más barata",
    away: "a {distance}",
    totalTrip: ({ liters, total }) => [`Llenar ${liters} L te sale por `, total, " contando la ida y la vuelta"],
    totalFill: ({ liters, total }) => [`Llenar ${liters} L te cuesta `, total],
    usual: "Te ahorras {saving} frente a tu habitual ({brand}).",
    nearest: "Te ahorras {saving} frente a la más cercana ({brand}, a {distance}).",
    nearestSame: "En la más cercana ({brand}, a {distance}) son solo {saving} más: ve a la que mejor te venga.",
    isNearest: "Y es la que tienes más cerca.",
    average: "Te ahorras {saving} frente al precio medio de la zona.",
    noTrip: "No contamos el viaje.",
    setPlace: "Pon tu municipio y te decimos cuál te compensa",
    trend: {
      down: "Los precios están bajando: si no tienes prisa, espera unos días.",
      downPeak: "Los precios están bajando, pero llena antes del festivo: suelen subir.",
      up: "Los precios están subiendo: mejor llena ahora.",
      flat: "Los precios están estables: llena cuando te venga bien.",
    },
    trendMore: "Ver la evolución",
    save: "Guardar",
    saved: "Guardada",
  },

  status: {
    always: "abierta 24 horas",
    open: "abierta hasta las {time}",
    closedToday: "cerrada, abre a las {time}",
    closedTomorrow: "cerrada, abre mañana a las {time}",
    closedLater: "cerrada, abre el {day} a las {time}",
    closed: "cerrada ahora",
  },

  list: {
    title: "Gasolineras",
    from: "Distancias por carretera estimadas desde el centro de la zona. Con tu ubicación son más exactas.",
    fromYou: "Distancias por carretera estimadas desde donde estás.",
    count: ({ shown, total }) => `${shown} de ${total}`,
    view: "Ver como",
    asList: "Lista",
    asMap: "Mapa",
    sortBy: "Ordenar por",
    sortValue: "Compensa",
    sortPrice: "Más barata",
    sortDistance: "Más cerca",
    onlyOpen: "Abiertas ahora",
    radius: "Distancia",
    radiusOption: "{km} km",
    brand: "Marca",
    allBrands: "Marcas",
    colPrice: "€/L",
    colStation: "Gasolinera",
    colTotal: "{liters} L con el viaje",
    colFill: "Llenar {liters} L",
    directions: "Cómo llegar",
    directionsAria: "Cómo llegar a {brand}, {address}, {locality}",
    detailsAria: "Más datos de {brand}, {address}",
    discounted: "con tu descuento",
    more: "Ver {count} más",
  },

  details: {
    fill: "Llenar {liters} L",
    trip: "Ir y volver, unos {km}",
    total: "En total",
    pump: "Precio en el surtidor, sin tu descuento",
    schedule: "Horario",
    others: "Otros precios",
    save: "Guardar como habitual",
    saved: "Quitar de tus habituales",
    close: "Cerrar",
  },

  map: {
    aria: "Mapa de gasolineras con su precio. Los mismos datos están en la lista.",
    you: "Tu punto de partida",
    zoomIn: "Acercar",
    zoomOut: "Alejar",
    hint: "Toca un precio para ver la gasolinera.",
    loading: "Cargando el mapa",
  },

  mine: {
    title: "Tus habituales",
    hidden: ({ count }) =>
      count === 1
        ? "Tienes otra guardada que no sale aquí: está fuera de esta zona o no vende este combustible."
        : `Tienes otras ${count} guardadas que no salen aquí: están fuera de esta zona o no venden este combustible.`,
  },

  trend: {
    title: "¿Lleno ahora o espero?",
    down: "Están bajando. Si no tienes prisa, espera unos días.",
    downPeak: "Están bajando, pero llena antes del festivo.",
    up: "Están subiendo. Mejor llena ahora.",
    flat: "Están estables. Llena cuando te venga bien.",
    average: ({ province, price, comparison }) => [`La media en ${province} está hoy a `, price, `, ${comparison}.`],
    almostSame: "casi igual que hace dos semanas",
    change: ({ cents, cheaper, amount, liters }) =>
      `${cents} céntimos ${cheaper ? "menos" : "más"} por litro que hace dos semanas (${amount} ${
        cheaper ? "menos" : "más"
      } al llenar ${liters} L)`,
    sparkAria: "Precio medio de {from} {units} el {date} a {to} {units} hoy.",
    today: "Hoy, {price}",
    peak: ({ date, name }) =>
      `El ${date} es ${name}. Antes de puentes y vacaciones los precios suelen subir: si vas a viajar, no esperes al último día.`,
    note: "Es la tendencia de los últimos 14 días, no una predicción.",
    weekdayButton: "¿Qué día de la semana sale más barato?",
    weekdayLoading: "Mirando las últimas 4 semanas…",
    weekdayNoData: "No hay datos suficientes para comparar los días de la semana.",
    weekdayFlat: "En {province} apenas cambia según el día: llena cuando te venga bien.",
    weekdayResult: ({ province, cheapest, cents, priciest }) => [
      `En ${province}, el día más barato suele ser el `,
      cheapest,
      ` (${cents} cént. menos que la media de su semana) y el más caro, el `,
      priciest,
      ".",
    ],
    weekdayAria: ({ day, cheaper, cents }) => `${day}: ${cheaper ? "menos" : "más"} ${cents} cént.`,
    weekdayLegend: "Arriba, más caro que la media de su semana; abajo, más barato. Con solo cuatro semanas, tómalo como pista.",
    shortDays: { 0: "D", 1: "L", 2: "M", 3: "X", 4: "J", 5: "V", 6: "S" },
  },

  trip: {
    title: "¿Cuánto cuesta un viaje?",
    km: "Kilómetros",
    cheapest: "Repostando en {brand}",
    average: "A precio medio de la zona",
    electric: "En un coche eléctrico, cargado en casa",
    note: "Con el consumo de tu coche, {consumption} L a los 100 km: {liters} L.",
    evNote:
      "El eléctrico, con {kwh100} kWh a los 100 km y la luz de {range}, las {hours} horas más baratas del día que estás viendo en Precios. En un punto público cuesta bastante más.",
    evNoteNoTaxes:
      "El eléctrico, con {kwh100} kWh a los 100 km y la luz de {range}, sin impuestos: las {hours} horas más baratas del día que estás viendo en Precios. En un punto público cuesta bastante más.",
  },
};
