/**
 * Lo que se espera a Red Eléctrica antes de dar la petición por perdida.
 *
 * Hoy y mañana suelen llegar en menos de un segundo, pero los días pasados
 * pueden tardar más de 10 (medido en diciembre de 2026: 10,3 s fijos). Con los
 * 8 s de antes, ir a ayer acababa siempre en "No se han podido cargar".
 */
export const REE_TIMEOUT_MS = 20_000;
