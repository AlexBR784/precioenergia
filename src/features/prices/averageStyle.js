import { useState } from "react";

/**
 * Cómo se enseña en la tabla la comparación con la media. Cada usuario
 * entiende mejor una: el número exacto, la barra (dirección y tamaño) o solo
 * la dirección. Se elige en el menú de opciones y se recuerda.
 */
export const STYLES = { PERCENT: "percent", BAR: "bar", ARROW: "arrow" };
const STYLE_KEY = "precioenergia:average-style";

const readStoredStyle = () => {
  try {
    const stored = window.localStorage.getItem(STYLE_KEY);
    if (Object.values(STYLES).includes(stored)) return stored;
  } catch {
    // Sin localStorage: valor por defecto.
  }
  return STYLES.PERCENT;
};

export const useAverageStyle = () => {
  const [style, setStyleState] = useState(readStoredStyle);
  const setStyle = (value) => {
    setStyleState(value);
    try {
      window.localStorage.setItem(STYLE_KEY, value);
    } catch {
      // Persistir es opcional.
    }
  };
  return [style, setStyle];
};
