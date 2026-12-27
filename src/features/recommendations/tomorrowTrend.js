/** Diferencias menores no cambian la decisión: "parecida a hoy". */
const SIMILAR = 5;

/** Cómo pinta mañana frente a hoy, con los mismos tres estados que una hora. */
export const trendOf = ({ changePct }) => (changePct <= -SIMILAR ? "cheap" : changePct >= SIMILAR ? "dear" : "normal");

export default trendOf;
