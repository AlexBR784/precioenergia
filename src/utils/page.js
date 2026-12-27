/**
 * El foco, al principio del contenido (`<main>`, que lleva el nombre de la
 * sección): para cuando lo que lo tenía ha desaparecido de la página.
 */
export const focusContent = () => document.getElementById("contenido")?.focus({ preventScroll: true });

/** Arriba del todo y con el foco en el contenido: para cuando la página pasa a ser otra. */
export const startPage = () => {
  window.scrollTo({ top: 0 });
  focusContent();
};
