import { useLayoutEffect, useState } from "react";

/**
 * El tamaño de un elemento, para dibujar en píxeles de verdad: un dibujo que se
 * estira deforma los trazos y las letras. Se mide antes de pintar, así que no
 * hay un primer fotograma con otro tamaño.
 */
export const useElementSize = (ref) => {
  const [size, setSize] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const measure = () => setSize({ width: element.clientWidth, height: element.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return size;
};

export default useElementSize;
