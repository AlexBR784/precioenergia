# Ideas y mantenimiento

## Hecho (27/10/2026)
- Avance de la luz de mañana con el mercado mayorista (Consejos y «Mañana» sin PVPC).
- «¿Lleno ahora o espero?»: tendencia de 14 días por provincia con el histórico del Ministerio,
  día de la semana más barato (bajo demanda) y aviso antes de puentes y vacaciones.
- «Mi suministro»: tarifa (PVPC, por tramos, precio fijo), región (IVA / IGIC / IPSI), precios con
  impuestos y potencia contratada. Consejos se adapta a la tarifa.
- Tramos 2.0TD (valle, llano, punta) con festivos nacionales y hora local; en Ceuta y Melilla, una
  hora más tarde.
- Pestaña Factura: estimación con potencia, impuestos y bono social; comparación con el contrato de
  mercado libre; enlace al comparador de la CNMC; comprobación del bono social; importación del
  CSV de consumo horario (distribuidora o Datadis); butano y TUR de gas.
- «Cómo va el mes» en Precios (este mes frente al anterior y al de hace un año).
- App instalable y sin conexión (service worker), evento de calendario y compartir, precio en el
  título de la pestaña y favicon de color.
- Carburantes: descuento de fidelización, gasolineras favoritas, coste del viaje y comparación con
  un eléctrico cargado en las horas baratas.
- Guía sin tour forzado (`src/guide`): una pista por sección la primera vez (como mucho una por
  visita, nunca en la primera hasta pasados 8 s ni si se llega por un enlace a una sección),
  «Novedades» una sola vez para quien ya usaba la web, «Instalar» desde la tercera visita y
  «Ver recorrido» a demanda en el pie. Todo en `precioenergia:guide`; para volver a verlo, borrar
  esa clave.

## Hecho (31/10/2026)
- Idiomas: castellano, catalán, gallego, euskera e inglés (`src/i18n`, `npm run check:i18n`).
- Bundle partido: Precios en el principal; Consejos, Factura, Carburantes, Mantenimiento y la
  gráfica (ECharts) en archivos aparte. React y MUI en `vendor`. Lo que se descarga antes de ver
  el precio baja de ~470 KB a ~240 KB comprimidos; las demás secciones se descargan después, con
  el navegador libre, para que cambiar de pestaña y abrir sin conexión sigan funcionando.

## Hecho (27/12/2026)
- Portada nueva en Precios: una frase, el precio y la línea del día, que se recorre con el dedo.
  Consejos usa la misma línea para elegir la hora de cada aparato. Sustituyen al reloj, y la línea ya
  hace de gráfica: sin ECharts, abrir la web baja de ~440 KB a ~250 KB comprimidos.
- Consejos solo enseña lo que afecta a la tarifa de cada uno: a quien paga por tramos, los consejos por
  horas le contradecían los suyos («ahora es valle: buen momento» arriba y «no es buen momento» debajo,
  una de cada tres horas de valle).
- Factura contesta primero (lo que se paga, o lo que se ahorraría y con cuál) y reparte en cuatro
  pestañas lo que eran cuatro herramientas seguidas: de más de cuatro pantallas de móvil a dos.
- El avance de mañana suma al mercado los peajes de cada tramo. Con el mercado solo, probado con 219
  días de 2026, las horas baratas que daba acertaban (con una hora de margen) el 57 % de los días;
  ahora, el 84 %.
- Navegación: las cuatro secciones, donde estaban, marcadas con la línea dorada (en el móvil, con icono
  de trazo fino). «Mi suministro», idioma, tema, instalar y «Ver recorrido» pasan a un solo «Ajustes»,
  arriba en todas las secciones. En el móvil la cabecera se va al bajar: en uno pequeño, lo que queda
  fijo pasa del 19 % al 9 % de la pantalla.

## Hecho (30/12/2026)
- Consejos mira las próximas 24 horas y no lo que queda del día, y compara con ponerlo ahora mismo. Una
  lavadora consultada a las 19:00 costaba 0,32 € si se ponía en el momento y 0,24 € a la mejor hora que
  quedaba; ahora, 0,10 €. Cargar 100 km en el coche pasa de 6,14 € a 3,36 €. Son medias de 360 días de
  2026, haciendo caso a lo que diría la web a esa hora y pagando los precios oficiales.
- Está pensado para cualquier hogar: sin configurar nada sale la lavadora, a horas de estar despierto y
  con gastos medios. Lo de cada uno (los kilómetros, el cargador, la hora de salida, el contrato) se
  ajusta si se quiere, en su fila.
- El avance de mañana es ahora hora a hora: el PVPC de hoy a esa hora, más 0,8 veces lo que cambia el
  mercado, más lo que cambian los peajes si cambia el tramo. Se equivoca de media en 1,4 céntimos por
  kWh, el 7 %, y basta para acertar la hora.
- «¿Puede esperar?», en el coche: de lunes a jueves a las 19:00 avisa tres de cada cinco días de que el
  fin de semana saldrá más barato que esta noche, y que mañana. Lo dice por lo que costó el pasado, y
  acierta el 96 % de las veces.
- El coche eléctrico se cuenta a 19 kWh cada 100 km, medidos en el enchufe (`src/data/ev.js`). En
  Carburantes eran 15, sin contar lo que se pierde al cargar.

## Hecho (31/12/2026)
- Consejos habla siempre de las próximas 24 horas: sin selector de día. Con otro día elegido en Precios,
  aconsejaba para ese, y del pasado no hay nada que aconsejar.
- La tarifa pasa del final a debajo del título, en una frase: la mayoría de los hogares tiene un contrato
  de mercado libre, y a ellos la hora buena de PVPC puede no servirles.
- Los precios de hoy y los del día que se mira se piden por separado (`useEnergyCost`): volver a «Hoy» en
  Precios es inmediato.
- Factura, con las cifras de 2027: los peajes y cargos de la potencia bajan un 1,7 % (unos céntimos al
  mes) y el kWh de la TUR del gas sube un 10 %. Los tramos horarios de la luz no cambian.
- El IPSI de la luz es del 1 % en Ceuta y en Melilla. Desde octubre ponía un 4 %, sacado de un comparador:
  es el tipo general de los servicios, y sus ordenanzas dan otro a la luz.

## Mantenimiento: cifras que cambian por ley
Todas están en `src/data/spain.js`, con la fecha de revisión. La página `#mantenimiento`
(https://alexbr784.github.io/precioenergia/#mantenimiento, no enlazada) lista qué toca revisar y
cuándo; tras abrirla una vez, ese dispositivo enseña un aviso con contador en la cabecera. Revisar:
- **Cada dos meses** (enero, marzo, mayo, julio, septiembre, noviembre): precio de la bombona de
  butano (`BUTANE`).
- **Cada trimestre** (enero, abril, julio, octubre): TUR del gas (`GAS_TUR`).
- **Cada año** (enero): peajes y cargos del término de potencia (`POWER_TERM`), IPREM, descuentos y
  límites del bono social (`SOCIAL_BONUS`, vigentes hasta el 31/01/2027).
- **Cuando el Gobierno los toque**: IVA de la luz e impuesto eléctrico (pueden volver a bajar si
  el IPC eléctrico se dispara), IGIC e IPSI.

Siempre del boletín oficial, no de comparadores ni noticias, que mezclan propuestas con cifras
definitivas: BOE para casi todo, BOC para el IGIC, BOCCE y BOME para el IPSI de Ceuta y de Melilla.

## Pendiente
- **Precio de los excedentes solares** (compensación del PVPC, en la misma API de REE): opción
  «tengo placas» en «Ajustes» y una línea en Factura.
- **Accesos directos del icono** (`shortcuts` en el manifiesto): «Precio de mañana», «Gasolineras».
- PVPC propio de Ceuta y Melilla: algunas horas difieren del peninsular y la API pública de REE
  no lo ofrece (con `geo_limit` distinto de peninsular responde 400). Hoy se avisa al usuario.

## Descartado
- El «plan del día» con reglas (caro o barato, qué hacer ahora, franjas a evitar): repetía la portada con
  otras horas. Las dos frases que quedaban, cómo viene hoy y cómo pinta mañana, tampoco cambiaban ninguna
  decisión. Lo de mañana sigue en Precios.
- Reloj con las horas del día (esfera de 24 horas y reloj de pared de 12): no convenció, y costaba
  saber qué hora era cuál.
- Avisos push («avísame cuando baje de X»): requieren servidor. Sustituido por el evento de
  calendario con aviso.
- Renovable y CO₂ por hora: la API solo los da por día.
- Pestaña de intercambios internacionales: no ayudaba a un particular a gastar menos.
