# Precio de la luz

SPA en React para un particular que quiere saber cuánto le cuesta la luz que consume y cuándo le
sale más barata, y dónde repostar más barato. Usa la API pública de
[Red Eléctrica de España](https://www.ree.es/es/apidatos) y el servicio de precios de carburantes
del Ministerio para la Transición Ecológica, ambos sin necesidad de clave.

🔗 **Demo**: https://alexbr784.github.io/precioenergia/

## Funcionalidad

**Precios**
- Selector de día: Hoy, Mañana y un calendario para cualquier otra fecha. «Mañana», antes de las 20:15,
  dice cómo pinta y cuáles serán sus mejores y peores horas (`TomorrowPreview.jsx`).
- Los precios se enseñan **con impuestos** (impuesto eléctrico e IVA, IGIC o IPSI según la zona): lo
  que se paga de verdad por kWh. Se dice junto a la cifra y se pueden quitar en «Ajustes» para verlos
  como los publica Red Eléctrica.
- La portada (`PriceSummary.jsx`) contesta con una frase («Luz barata hasta las 16:00»), el precio de
  ahora y la línea del día (`DayProfile.jsx`), que se lee de izquierda a derecha: en verde lo barato,
  en rojo lo caro y en sombra lo que ya ha pasado. Debajo, solo las horas que conviene recordar.
- Al recorrer la línea con el dedo, el ratón o las flechas del teclado, la frase y el precio pasan a
  ser los de esa hora, sin que nada se mueva de sitio (en Android, con un toque de vibración por
  hora). Desde las 20:15 la línea sigue con las primeras horas de mañana (`useTomorrowPrices`).
- «Hora a hora»: la tabla con el precio de cada hora, su comparación con la media y lo que cuesta a tu
  potencia, por hora o de más barata a más cara. En el móvil, por partes del día que se abren y se
  cierran. Debajo, los tramos de la tarifa.
- En su menú: €/kWh o €/MWh, cómo comparar con la media (porcentaje, barra o flecha) y descarga en CSV.
- «Cómo va el mes»: la media de este mes frente al anterior y al mismo mes del año pasado, y la de
  cada día.
- Todo lo que depende de la hora actual avanza solo (reloj compartido `useNow`), también al cruzar
  la medianoche.

**Consejos**
- «Cuándo poner cada aparato»: eliges uno (lavadora, horno, termo, coche, bici…) y sale la mejor hora
  de las próximas 24 para empezar, con lo que cuesta y lo que ahorras frente a ponerlo ahora mismo. Si
  es mañana, dice también la mejor de hoy, por si no puede esperar. Cuenta siempre desde ahora, se mire
  el día que se mire en Precios.
- Antes de la respuesta, en una frase, con qué tarifa se ha calculado; mientras no se diga otra, PVPC.
  Ahí mismo se cambia (`TariffNote.jsx`). Con tramos, la mejor hora se busca igual, con los precios del
  contrato (sin ellos dice cuándo, pero no cuánto), y debajo, en qué tramo se está y hasta cuándo. Con
  precio fijo, que la hora da igual y qué es lo que sí ahorra.
- Lo que hay que poner, sacar o vigilar se aconseja de 8:00 a 23:00; de madrugada, solo lo que se deja
  programado (el termo y el coche).
- La hora va marcada en dorado en la línea de las próximas horas: la marca se arrastra (o se lleva
  tocando otra hora, o con las flechas) para ver cuánto más costaría, y el calendario y compartir usan
  la hora marcada.
- El coste sale del consumo medio por uso (kWh) de cada aparato, sin rellenar nada. Con «Otro» se ponen
  horas y potencia a mano. Se recuerda lo último elegido (`useAppliance`), y Precios usa su potencia
  para el coste de cada hora (`usePowerKw`).
- Con el coche se puede decir cuántos kilómetros se cargan, con qué cargador y para qué hora; si no da
  tiempo a todo, dice hasta dónde llega. Y si cargarlo mañana de día o el fin de semana sale bastante
  mejor, lo avisa. Con la bici o el patinete, que cuestan céntimos, lo que cuenta es no cargarlos
  mientras se duerme.
- Antes de las 20:15, cuando salen los precios oficiales, los de mañana se adelantan hora a hora con el
  mercado mayorista y los peajes de cada tramo (`useTomorrowForecast`), y se avisa de que son
  aproximados.

**Factura**

Cuatro pestañas de texto:
- «Luz»: primero la respuesta, lo que se paga al mes con PVPC o, con un contrato de mercado libre, cuánto
  se pagaría de menos y con cuál. Después, los datos de los que sale, que se cambian en su propia fila
  (`FieldRow.jsx`), y el recibo concepto a concepto, con las dos facturas en la misma tabla. El cálculo,
  sin React, está en `billMath.js`.
- «Consumo real»: el CSV de consumo hora a hora de la distribuidora o de Datadis, cruzado con el PVPC de
  cada hora. Se lee en el navegador: no se envía ni se guarda.
- «Bono social»: si le corresponde a tu hogar, según la renta y la situación, y cuánto cambia la factura.
- «Butano y gas»: el precio de la bombona y la tarifa regulada del gas natural (TUR).

Las cifras que fija la ley (peajes, impuestos, bono social, butano, gas) están en `src/data/spain.js`;
cuándo toca revisar cada una, en `docs/ideas.md`.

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

Las cuatro secciones soportan modo claro / oscuro / según el sistema (persistido en `localStorage`).

Hubo otra sección, «Intercambios» (mapa de importaciones y exportaciones de electricidad con
los países frontera), que se quitó: era un dato macro que no ayudaba a un particular a gastar menos.

## Stack técnico

- **React 18** + **Vite** — sin router ni gestor de estado global: cuatro secciones, cada una con su
  dirección (`useSection`), y el estado compartido en `App.jsx`.
- **MUI v5** como sistema de componentes, con un tema propio (`src/theme/`) que centraliza paleta,
  tipografía y overrides; sin librerías de estilos adicionales.
- La línea de precios es SVG propio (`src/components/DayProfile.jsx`), sin librería de gráficos.
- **IBM Plex Sans** (variable), autoalojada — ver `src/theme/fonts.css`.
- **dayjs**, **axios** y `@mui/x-date-pickers`. La exportación a CSV no usa librerías.
- Política de seguridad de contenido (CSP) añadida en el build (`vite.config.js`).

## Estructura

```
src/
  theme/            tokens de color/tipografía, tema MUI, modo claro/oscuro
  layout/           cabecera, secciones (arriba en el ordenador, en una barra abajo en el móvil), pie
                    y contenedor de página
  features/
    prices/         pestaña de precios: portada (daySummary.js dice qué cuenta), hora a hora y el
                    mes; cómo pinta mañana antes de que salga (TomorrowPreview.jsx); y la búsqueda de
                    horas baratas (cheapRanges.js), que usa también carburantes
    recommendations/ pestaña de consejos: cuándo poner cada aparato (WhenToRun.jsx), con qué tarifa
                     (TariffNote.jsx) y lo propio de cada una (TariffAdvice.jsx). Sin React: lo que
                     gasta cada aparato (appliances.js), las próximas 24 horas (nextHours.js) y cuál se
                     aconseja (bestTime.js)
    bill/            pestaña de factura: la luz (BillEstimator.jsx), el consumo real, el bono social
                     y el butano; cálculo en billMath.js y lectura del CSV en consumptionCsv.js
    settings/        «Ajustes», desde cualquier sección: el suministro, el idioma, el tema, instalar
                     la app y el recorrido
    supply/          tarifa, zona, impuestos y potencia: sus filas (en «Ajustes» y en Factura) y sus
                     datos, para todas las secciones
    fuel/            pestaña de carburantes: lógica pura (fuelData.js), buscador de lugares
                     (places.js), recomendación (BestPick.jsx), lista y mapa (StationMap.jsx)
  components/        piezas compartidas: la frase grande (Headline.jsx), las filas con línea
                     (StateRow.jsx, FieldRow.jsx), selector de día, línea de precios, mascota,
                     estados vacío/error…
  data/               cifras que fija la ley (spain.js) y lo que gasta un coche eléctrico (ev.js)
  hooks/              useEnergyCost, useLastWeekend, useTomorrowForecast, usePowerKw, usePriceStats,
                      useNow, useScrub (recorrer la línea con el dedo), useFuelPrices, useFuelPrefs,
                      useGeolocation
  utils/              tramos de la tarifa, evento de calendario, compartir, descarga de CSV…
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
