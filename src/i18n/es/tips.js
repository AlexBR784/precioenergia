import { theHour } from "./hour.js";

/** Pestaña Consejos. */
export default {
  loading: "Cargando consejos",
  error: {
    title: "No se han podido cargar los precios",
    body: "Red Eléctrica no ha respondido a tiempo. Puedes volver a intentarlo.",
    notYet: "Red Eléctrica todavía no tiene los de hoy. Prueba otra vez en un rato.",
  },

  when: {
    title: "Cuándo poner cada aparato",
    appliance: "Aparato",
    appliances: {
      washer: "Lavadora",
      dishwasher: "Lavavajillas",
      dryer: "Secadora",
      oven: "Horno",
      heater: "Termo",
      ev: "Coche",
      bike: "Bici o patinete",
    },
    genericAppliance: "Aparato de {kw} kW",
    duration: "Duración",
    lessHour: "Una hora menos",
    moreHour: "Una hora más",
    power: "Potencia",
    powerAria: "Potencia en kilovatios",
    average: "{price} de media",
    costContext: "{hours} h a {kw} kW",
    energy: "≈ {kwh} kWh en {hours} h",
    other: "Otro",
    rightNow: "Ahora mismo",
    goodTime: "es buen momento",
    tonight: "Esta noche",
    range: "de {from} a {to}",
    costLine: "Te cuesta {cost}",
    underCent: "menos de 1\u00a0céntimo",
    carLine: "{km} km por {cost}",
    /** Frente a otra hora o, sin `time`, frente a ahora; sin `amount`, no se sabe cuánto. */
    versus: ({ sign, amount, time }) => {
      const when = time ? `a ${theHour(time)}` : "ahora";
      if (!sign) return `Cuesta lo mismo que ${when}.`;
      const word = sign > 0 ? "más" : "menos";
      return amount ? `Son ${amount} ${word} que ${when}.` : `Cuesta ${word} que ${when}.`;
    },
    sooner: ({ time }) => `Si no puede esperar, hoy mejor a ${theHour(time)}.`,
    noWait: "Esperar no compensa.",
    bestDaytime: "Es la mejor hora, sin contar la madrugada.",
    fallsShort: "Para los {km} km harían falta unas {hours} horas.",
    bike: ({ amount }) => `${amount ? `Si hace falta antes, ahora son ${amount} más. ` : ""}Mejor que no cargue mientras duermes.`,
    inP1: "En punta, lo más caro",
    inP2: "En llano, el precio intermedio",
    inP3: "En valle, lo más barato",
    between: "Entre {from} y {to}",
    estimated: "El precio de mañana es aproximado: el oficial sale sobre las 20:15.",
    addPrices: "Pon los precios de tu contrato y verás lo que cuesta",
    dragHint: "Arrastra la marca dorada para elegir otra hora.",
    backBest: ({ time }) => `Volver a ${theHour(time)}`,
    startTime: "Hora de empezar",
    calendar: "Añadir al calendario",
    calendarTitle: "{task}: hora barata de luz",
    shareTitle: "Cuándo encenderlo",
    none: "Hoy ya no quedan {hours} h seguidas y los precios de mañana aún no han llegado. Vuelve a mirar en un rato.",
    canWait: "¿Puede esperar?",
    waitLater: "{when}, saldría por {cost}.",
    waitWeekend: "El fin de semana, de día, saldría por {cost} si es como el pasado.",
    km: "Kilómetros",
    kmHelp: "Unos {kwh} kWh del enchufe.",
    charger: "Cargador",
    chargerHelp: ({ hours }) => (hours === 1 ? "Tarda una hora." : `Tarda unas ${hours} horas.`),
    plug: "{kw} kW, enchufe normal",
    ready: "Listo a las",
  },

  tariff: {
    /** Para qué tarifa es la mejor hora, debajo del título. */
    note: { pvpc: "Con PVPC, la tarifa regulada.", periods: "Con tu tarifa por tramos." },
    other: "¿Tienes otra?",
    change: "Cambiar tarifa",
    changeShort: "Cambiar",
    now: "Ahora es {period}",
    today: "Hoy es {period}",
    valleyNow: "Es lo más barato: aprovecha para lo que se deja programado, como el termo o el coche.",
    valleyLater: "El valle, lo más barato, empieza a medianoche.",
    allDay: "{reason}: cualquier hora te sale al mismo precio, el más bajo.",
    fixedKicker: "Tu tarifa: precio fijo",
    fixedTitle: "Con precio fijo, la hora no cambia tu factura",
    fixedBody: "Pagas lo mismo a las 3:00 que a las 20:00. Lo que sí ahorra: gastar menos, no tener más potencia contratada de la que usas y comprobar si con PVPC o con otra oferta pagarías menos.",
    fixedButton: "Calcular mi factura y compararla",
  },
};
