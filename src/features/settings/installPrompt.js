import { useSyncExternalStore } from "react";

/**
 * "Instalar la app": solo cuando el navegador lo ofrece (Chrome, Edge y Android;
 * Safari no avisa, y se instala desde "Compartir > Añadir a pantalla de inicio"). Con
 * la app ya instalada, nunca.
 *
 * Se escucha aquí y no en un componente porque el navegador avisa una sola vez, al
 * cargar la página: al cambiar de idioma se pinta todo de nuevo y se perdía.
 */
let prompt = null;
const listeners = new Set();
const setPrompt = (event) => {
  prompt = event;
  listeners.forEach((listener) => listener());
};

window.addEventListener("beforeinstallprompt", (event) => {
  // Sin esto el navegador enseñaría su propio aviso en cuanto pudiera.
  event.preventDefault();
  setPrompt(event);
});
window.addEventListener("appinstalled", () => setPrompt(null));

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const install = async () => {
  prompt.prompt();
  await prompt.userChoice.catch(() => null);
  // Cada aviso del navegador sirve una sola vez.
  setPrompt(null);
};

/** Cómo instalarla, o null si ahora no se puede. */
export const useInstallPrompt = () => (useSyncExternalStore(subscribe, () => prompt) ? install : null);
