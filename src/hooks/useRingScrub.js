import { useEffect, useRef } from "react";

/** Lo que tarda un dedo quieto en "coger" el reloj. */
const HOLD_MS = 120;

/**
 * Recorrer el reloj con el dedo sin que deje de poderse bajar por la página.
 *
 * El reloj ocupa todo el ancho del móvil y en los lados la línea va de arriba
 * abajo, igual que el gesto de desplazarse: con `touch-action: none` la página
 * se quedaría enganchada justo donde cae el pulgar. Se distingue por cómo
 * empieza el gesto: si el dedo se posa un instante o arranca de lado, recorre
 * las horas; si sale lanzado hacia arriba o abajo, la página se desplaza.
 *
 * Va con eventos `touch` y no `pointer` porque solo ahí se puede decidir a
 * mitad del gesto (`preventDefault` en `touchmove`), y a mano porque React los
 * registra como pasivos.
 *
 * @param svgRef el dibujo del reloj
 * @param handlers `hits(touch)`: ¿ha caído en la línea?; `onScrub(touch)`: por
 *   dónde va el dedo; `onEnd()`: se ha levantado
 */
export const useRingScrub = (svgRef, handlers) => {
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return undefined;
    // null: sin gesto; "waiting": aún no se sabe; "scrub": recorriendo horas.
    let mode = null;
    let first = null;
    let timer = null;

    const begin = (touch) => {
      clearTimeout(timer);
      mode = "scrub";
      latest.current.onScrub(touch);
    };

    const stop = () => {
      clearTimeout(timer);
      const scrubbing = mode === "scrub";
      mode = null;
      if (scrubbing) latest.current.onEnd();
      return scrubbing;
    };

    const onStart = (event) => {
      if (event.touches.length > 1) {
        stop();
        return;
      }
      const [touch] = event.touches;
      if (!latest.current.hits(touch)) return;
      first = { clientX: touch.clientX, clientY: touch.clientY };
      mode = "waiting";
      timer = setTimeout(() => begin(first), HOLD_MS);
    };

    const onMove = (event) => {
      if (!mode) return;
      const [touch] = event.touches;
      if (mode === "waiting") {
        const dx = Math.abs(touch.clientX - first.clientX);
        const dy = Math.abs(touch.clientY - first.clientY);
        if (dx + dy < 4) return;
        if (dy > dx) {
          stop();
          return;
        }
        begin(touch);
      }
      event.preventDefault();
      latest.current.onScrub(touch);
    };

    const onFinish = (event) => {
      // Sin esto, al levantar el dedo llegaría además un clic.
      if (stop() && event.cancelable) event.preventDefault();
    };

    svg.addEventListener("touchstart", onStart, { passive: true });
    svg.addEventListener("touchmove", onMove, { passive: false });
    svg.addEventListener("touchend", onFinish, { passive: false });
    svg.addEventListener("touchcancel", onFinish);
    return () => {
      clearTimeout(timer);
      svg.removeEventListener("touchstart", onStart);
      svg.removeEventListener("touchmove", onMove);
      svg.removeEventListener("touchend", onFinish);
      svg.removeEventListener("touchcancel", onFinish);
    };
  }, [svgRef]);
};

export default useRingScrub;
