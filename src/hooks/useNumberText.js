import { useEffect, useState } from "react";

import { decimalMark } from "../i18n/format";

const toText = (value) => (value == null ? "" : String(value).replace(".", decimalMark()));

/** "0,145" o "0.145": los decimales, con coma o con punto. */
const parseDecimal = (text) => parseFloat(text.replace(",", "."));

/**
 * "12.600", "12 600" o "12.600,50" son doce mil seiscientos: donde solo caben
 * enteros, un punto separa los miles. Leído como decimal, una renta de 12.600 €
 * se quedaba en 12,6.
 */
const parseWhole = (text) => parseInt(text.replace(/[.,]\d{0,2}$/, "").replace(/[.,\s]/g, ""), 10);

/**
 * Lo que se escribe en un campo numérico, con los decimales como en cada idioma
 * ("0,145"): `value`, `onChange` y `onBlur` para el campo. `whole`: solo enteros.
 *
 * El texto se guarda tal cual mientras se escribe (si no, "0," se convertiría
 * en "0" y no habría forma de teclear decimales) y el número se entrega en
 * cada cambio válido. Vacío entrega null.
 */
export const useNumberText = ({ value, onChange, min = 0, max = Infinity, whole = false }) => {
  const [text, setText] = useState(() => toText(value));
  const parse = (written) => {
    const number = (whole ? parseWhole : parseDecimal)(String(written).trim());
    return Number.isFinite(number) ? number : null;
  };
  const sync = () => {
    const nonsense = value == null && text.trim() !== "";
    if (nonsense || parse(text) !== value) setText(toText(value));
  };

  // Si el valor cambia desde fuera (otro componente, un archivo importado), se refleja.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(sync, [value]);

  return {
    value: text,
    onChange: (event) => {
      const next = event.target.value;
      setText(next);
      const parsed = parse(next);
      if (next.trim() === "") onChange(null);
      else if (parsed != null && parsed >= min && parsed <= max) onChange(parsed);
    },
    // Al salir se ve el número que se está usando: si se deja vacío uno que
    // hace falta, o fuera de lo posible, vuelve el último que valía.
    onBlur: sync,
  };
};

export default useNumberText;
