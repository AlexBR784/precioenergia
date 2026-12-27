import { t } from "../../i18n";

/** Una diferencia menor con los días previos no cambia nada: "un día normal". */
const NOTICEABLE = 0.1;

/**
 * Cómo es un día frente a los anteriores, en una frase y lo que se aleja de su
 * media. Módulo puro: no lee el reloj ni sabe de React.
 *
 * @param {object} params
 * @param {number|null} params.average media del día que se mira
 * @param {number|null} params.baseline media de los días previos
 * @param {number} params.days cuántos días previos son
 * @param {"today"|"past"|"future"} params.when el tiempo verbal: decir "Hoy es un
 *   día caro" mientras se consulta el martes pasado es sencillamente falso
 * @returns {{state: string, title: string, body: string} | null} `null` si no
 *   hay con qué comparar
 */
export const dayVerdict = ({ average, baseline, days, when }) => {
  if (!Number.isFinite(average) || !(baseline > 0) || !days) return null;
  const delta = (average - baseline) / baseline;
  const level = delta <= -NOTICEABLE ? "cheap" : delta >= NOTICEABLE ? "expensive" : "normal";
  return {
    state: { cheap: "cheap", expensive: "dear", normal: "normal" }[level],
    title: t(`tips.verdict.${level}.${when}`),
    body:
      level === "normal"
        ? t("tips.verdict.similar", { days })
        : t("tips.verdict.delta", { percent: Math.round(Math.abs(delta) * 100), below: delta < 0, days }),
  };
};

export default dayVerdict;
