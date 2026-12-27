import { useEffect, useRef } from "react";

/** Lo que tarda un dedo quieto en empezar a recorrer las horas. */
const HOLD_MS = 120;
/** Lo que tiene que moverse de lado para que cuente como recorrido. */
const SLOP = 4;

/**
 * Recorrer la línea del día con el dedo o el ratón, sin que deje de poderse
 * bajar por la página.
 *
 * De eso se encarga `touch-action: pan-y` en el elemento: el navegador se queda
 * con los gestos verticales (y avisa con `pointercancel`) y deja pasar los
 * horizontales. Aquí solo se espera a saber cuál de los dos es, para que al
 * bajar por la página con el dedo sobre la línea no parpadee otra hora.
 *
 * Los tres avisos reciben la posición horizontal en la pantalla:
 * @param onHover el ratón pasa por encima (`null` al salir). Sin él, el ratón
 *   arrastra pulsando, igual que el dedo.
 * @param onScrub el dedo va por ahí; con `null`, el gesto se ha anulado
 * @param onPick se ha elegido: un clic, un toque o donde se levanta el dedo.
 *   `scrubbed` dice si viene de recorrerla.
 */
export const useScrub = ({ onHover, onScrub, onPick }) => {
  const gesture = useRef(null);
  // Tras recorrer la línea, algunos navegadores mandan además un clic.
  const skipClick = useRef(false);
  useEffect(() => () => clearTimeout(gesture.current?.timer), []);

  const follow = (x) => {
    clearTimeout(gesture.current.timer);
    gesture.current.active = true;
    gesture.current.last = x;
    onScrub(x);
  };

  const finish = () => {
    clearTimeout(gesture.current?.timer);
    const done = gesture.current;
    gesture.current = null;
    return done;
  };

  return {
    onPointerDown: (event) => {
      skipClick.current = false;
      const mouse = event.pointerType === "mouse";
      if (!event.isPrimary || (mouse && (onHover || event.button !== 0))) return;
      // El dedo ya queda ligado a donde se posa; el ratón hay que pedirlo, para
      // no perder la marca al salirse de la línea.
      if (mouse) event.currentTarget.setPointerCapture(event.pointerId);
      const { clientX: x, clientY: y } = event;
      gesture.current = { x, y, mouse, active: false, timer: mouse ? null : setTimeout(() => follow(x), HOLD_MS) };
    },
    onPointerMove: (event) => {
      if (event.pointerType === "mouse" && onHover) {
        onHover(event.clientX);
        return;
      }
      const current = gesture.current;
      if (!current || !event.isPrimary) return;
      if (!current.active) {
        const dx = Math.abs(event.clientX - current.x);
        if (dx < SLOP || (!current.mouse && dx < Math.abs(event.clientY - current.y))) return;
      }
      follow(event.clientX);
    },
    onPointerUp: () => {
      const done = finish();
      if (!done?.active) return;
      skipClick.current = true;
      onPick(done.last, { scrubbed: true });
    },
    onPointerCancel: () => {
      if (finish()?.active) onScrub(null);
    },
    onPointerLeave: (event) => {
      if (event.pointerType === "mouse") onHover?.(null);
    },
    onClick: (event) => {
      if (skipClick.current) {
        skipClick.current = false;
        return;
      }
      onPick(event.clientX, { scrubbed: false });
    },
  };
};

export default useScrub;
