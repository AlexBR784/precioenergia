/** Cabecera, secciones, ajustes y pie. */
export default {
  skipLink: "Saltar al contenido",
  /** Logotipo de la cabecera: la palabra que se busca, en negrita (ver design/marca). */
  brand: ({ strong }) => ["Precio de la ", strong("luz")],
  sections: "Secciones de la aplicación",
  tabs: {
    prices: "Precios",
    tips: "Consejos",
    bill: "Factura",
    fuel: "Carburantes",
  },
  /** Lo que se elige una vez y vale en toda la web (la tarifa y la zona, en `supply`). */
  settings: {
    title: "Ajustes",
    language: "Idioma",
    theme: "Tema",
    themes: {
      light: "Claro",
      dark: "Oscuro",
      system: "Según el sistema",
    },
    install: "Instalar la app",
  },
  /** Aviso cuando no hay red: se ven los datos guardados. */
  offline: {
    title: "Sin conexión",
    body: "Puede que veas los últimos datos guardados, no los de ahora.",
  },
  /** Si una sección se rompe al pintarse. */
  crash: {
    title: "Algo ha fallado en esta sección",
    body: "Recarga la página para volver a intentarlo. Si sigue pasando, prueba otra sección.",
    reload: "Recargar",
  },
  footer: {
    data: "Datos:",
    ree: "Red Eléctrica de España — apidatos.ree.es",
    fuel: "Geoportal Gasolineras (MITECO)",
    withTaxes: "Luz: precio PVPC con impuesto eléctrico e {tax} ({rate}). No incluye el término de potencia ni el alquiler del contador.",
    withoutTaxes: "Luz: precio PVPC (tarifa regulada). No incluye IVA, impuesto eléctrico ni el término fijo de potencia.",
  },
};
