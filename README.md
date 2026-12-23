# Precio de la luz

SPA en React para un particular que quiere saber cuánto le cuesta la luz que consume y cuándo le
sale más barata, y dónde repostar más barato. Usa la API pública de
[Red Eléctrica de España](https://www.ree.es/es/apidatos) y el servicio de precios de carburantes
del Ministerio para la Transición Ecológica, ambos sin necesidad de clave.

🔗 **Demo**: https://alexbr784.github.io/precioenergia/

## Funcionalidad

**Precios**
- Selector de día («‹ Hoy ›» con accesos a Hoy y Mañana) y unidad (€/kWh por defecto, recordada).
- Cabecera con el precio de ahora, su tramo y su diferencia con la media, más mínimo, máximo y media.
- Gráfica de línea escalonada con degradado térmico (de barato a caro), media, hora actual y extremos.
- Precio hora a hora en tres franjas del día, con la comparación frente a la media (porcentaje,
  barra o flecha, a elegir) y el coste de cada hora a tu potencia; ordenable por hora o de más
  barata a más cara, y exportable a CSV.
- Todo lo que depende de la hora actual avanza solo (reloj compartido `useNow`), también al cruzar
  la medianoche.

**Consejos**
- «Cuándo poner cada aparato», lo primero: eliges un aparato (lavadora, lavavajillas, coche
  eléctrico…) y te da la mejor hora para empezar, lo que cuesta, lo que ahorras frente a ponerlo al
  llegar a casa y una alternativa. El coste sale del consumo medio por uso (kWh) de cada aparato; con
  «Otro» se ponen horas y potencia a mano. La potencia se guarda (`usePowerKw`) y Precios la usa para
  el coste de cada hora.
- La tarifa: si no se sabe, se pregunta después de los aparatos; con tramos o precio fijo, lo que de
  verdad cambia esa factura va lo primero.
- «Cómo viene el día»: el veredicto (caro, normal o barato frente a los 7 días anteriores, con la
  mascota), lo que conviene ahora mismo, las franjas a evitar o casi gratis y el contexto del día,
  generado por reglas (`dayInsights.js`).

**Carburantes**
- La primera vez pregunta qué combustible usas y dónde repostas: con tu ubicación, un municipio, un
  código postal o una provincia entera. Después se entra directo a la respuesta.
- Recomienda una gasolinera: la que menos cuesta contando lo que se llena **y** el combustible de ir
  y volver (distancia en línea recta × 1,3), entre las que están abiertas. La compara con tu
  habitual, con la más cercana o con el precio medio de la zona.
- Lista y mapa con los precios (lista o mapa en el móvil, los dos a la vez en escritorio), por lo
  que compensa, por precio o por distancia; filtros de distancia, marca y «abiertas ahora». Al abrir
  una fila salen el desglose, el horario, los demás combustibles y el AdBlue.
- «Tu coche»: litros, consumo y el descuento de tu tarjeta o app, que los precios oficiales no traen.
- «¿Lleno ahora o espero?» con la tendencia de 14 días, y lo que cuesta un viaje frente a hacerlo en
  un eléctrico cargado en casa.
- La ubicación no se guarda ni se envía al Ministerio. El mapa sí pide al Instituto Geográfico
  Nacional las imágenes de la zona que se ve.

Las tres pestañas soportan modo claro / oscuro / según el sistema (persistido en `localStorage`).

Hubo una cuarta pestaña, «Intercambios» (mapa de importaciones y exportaciones de electricidad con
los países frontera), que se quitó: era un dato macro que no ayudaba a un particular a gastar menos.

## Stack técnico

- **React 18** + **Vite** — sin router ni gestor de estado global, tres pestañas con estado en `App.jsx`.
- **MUI v5** como sistema de componentes, con un tema propio (`src/theme/`) que centraliza paleta,
  tipografía y overrides; sin librerías de estilos adicionales.
- **ECharts 6** (`echarts-for-react`) para la gráfica de precios, importado por piezas
  (`src/theme/echarts.js`).
- **IBM Plex Sans** (variable), autoalojada — ver `src/theme/fonts.css`.
- **dayjs**, **axios** y `@mui/x-date-pickers`. La exportación a CSV no usa librerías.
- Política de seguridad de contenido (CSP) añadida en el build (`vite.config.js`).

## Estructura

```
src/
  theme/            tokens de color/tipografía, tema MUI, modo claro/oscuro, ECharts por piezas
  layout/           cabecera, pie, contenedor de página, selector de tema
  features/
    prices/         pestaña de precios: cabecera, gráfica, desglose hora a hora; y la búsqueda de
                    tramos baratos (cheapRanges.js) que usa la pestaña de consejos
    recommendations/ pestaña de consejos: motor de reglas (dayInsights.js), el plan del día con su
                     carita (DayPlan.jsx, MoodFace.jsx) y «¿Cuándo lo enciendo?» (WhenToRun.jsx)
    fuel/            pestaña de carburantes: lógica pura (fuelData.js), buscador de lugares
                     (places.js), recomendación (BestPick.jsx), lista y mapa (StationMap.jsx)
  components/        piezas compartidas: selector de día, gráfica de precios, mascota, estados
                     vacío/error…
  hooks/              useEnergyCost, useDailyBaseline, usePowerKw, usePriceStats, useNow,
                      useFuelPrices, useFuelPrefs, useGeolocation
  utils/              descarga de CSV
  assets/             mascota (WebP)
```

## Desarrollo

```bash
npm install
npm run dev       # servidor de desarrollo
npm run lint       # ESLint
npm run build      # build de producción en dist/
npm run preview    # sirve el build localmente
```

No hay suite de tests automatizados; los cambios se verifican con lint, build y comprobación
manual en el navegador.

## Despliegue

Publicado en GitHub Pages desde `dist/` con [`gh-pages`](https://www.npmjs.com/package/gh-pages):

```bash
npm run deploy
```

`vite.config.js` fija `base: '/precioenergia/'` para que las rutas funcionen bajo ese subpath.

## Fuente de datos

La luz proviene de la API pública de REE (`apidatos.ree.es`), sin autenticación. Los carburantes, del servicio REST público del Ministerio para la Transición
Ecológica (`energia.serviciosmin.gob.es/ServiciosRESTCarburantes`, el de
[geoportalgasolineras.es](https://geoportalgasolineras.es/)), también sin clave y con CORS abierto.
En 2026 se mudó desde `sedeaplicaciones.minetur.gob.es`, que devuelve 503; la app la sigue
probando de reserva si la nueva falla.
Como el listado de toda España pesa unos 12 MB, solo se pide la provincia elegida (≈0,3–1 MB) y se
cachea 15 minutos; si el sitio elegido está cerca de un límite provincial se piden también las
provincias vecinas que entran en la distancia elegida.

El buscador usa un índice propio de municipios y códigos postales con gasolinera
(`src/features/fuel/places.json`), sacado de las coordenadas del mismo listado. Se regenera con
`node scripts/build-places.mjs`; basta con hacerlo de vez en cuando.

El mapa usa las teselas del [Instituto Geográfico Nacional](https://www.ign.es/) (`IGNBaseTodo`,
CC BY 4.0, sin clave) con [Leaflet](https://leafletjs.com/), que solo se descarga al ver el mapa.

El endpoint `precios-mercados-tiempo-real` devuelve **dos** series: `PVPC` (horaria) y
`Precio mercado spot` (cuartohoraria). La app consume la primera, así que los precios que muestra
son los del **PVPC**, la tarifa regulada del pequeño consumidor: ya incluyen peajes de acceso y
cargos, y quedan fuera el IVA, el impuesto especial sobre la electricidad y el término fijo de
potencia. Solo aplican a quien tenga contratado el PVPC con una comercializadora de referencia;
en mercado libre el precio lo fija el contrato.
