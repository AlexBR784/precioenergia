import axios from "axios";

/**
 * Servicio REST de precios de carburantes del Ministerio.
 *
 * En 2026 se mudó a energia.serviciosmin.gob.es, con las mismas rutas y el
 * mismo JSON. La dirección de siempre (sedeaplicaciones.minetur.gob.es)
 * devuelve 503, pero queda de reserva por si vuelve a funcionar.
 */
export const MINISTRY_HOSTS = [
  "https://energia.serviciosmin.gob.es",
  "https://sedeaplicaciones.minetur.gob.es",
];

const BASE_PATH = "/ServiciosRESTCarburantes/PreciosCarburantes";

/**
 * GET a una ruta del servicio (p. ej. "/EstacionesTerrestres/FiltroProvincia/28"),
 * probando las direcciones en orden. Si una agota el tiempo no se prueba la
 * siguiente: el usuario ya habría esperado demasiado.
 */
export const getFromMinistry = async (path, { timeout }) => {
  let lastError;
  for (const host of MINISTRY_HOSTS) {
    try {
      return await axios.get(`${host}${BASE_PATH}${path}`, {
        withCredentials: false,
        timeout,
        headers: { Accept: "application/json" },
      });
    } catch (error) {
      lastError = error;
      if (error?.code === "ECONNABORTED" || error?.code === "ETIMEDOUT") break;
    }
  }
  throw lastError;
};
