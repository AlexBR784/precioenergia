import { useSyncExternalStore } from "react";

/**
 * «Ajustes», abierto o cerrado. Hay uno solo (`SettingsDialog`) y se abre desde la
 * cabecera y desde donde se habla de la tarifa.
 *
 * En el móvil ocupa la pantalla entera, así que "atrás" tiene que cerrarlo y no sacar
 * de la sección: al abrirse añade una entrada al historial, y está abierto mientras
 * esa entrada sea la actual.
 */
const isOpen = () => window.history.state?.settings === true;

let closing = false;
const listeners = new Set();
const notify = () => listeners.forEach((listener) => listener());
window.addEventListener("popstate", () => {
  closing = false;
  notify();
});

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useSettingsOpen = () => useSyncExternalStore(subscribe, isOpen);

let opener = null;
/** Lo que se pulsó para abrirlo: a donde vuelve el foco. */
export const settingsOpener = () => opener;

export const openSettings = (event) => {
  if (isOpen()) return;
  opener = event?.currentTarget ?? null;
  window.history.pushState({ settings: true }, "");
  notify();
};

export const closeSettings = () => {
  // Volver tarda un instante: un segundo toque en ese rato saldría de la sección.
  if (closing || !isOpen()) return;
  closing = true;
  window.history.back();
};
