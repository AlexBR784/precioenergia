import { useState, useEffect, useCallback, useRef } from "react";
import axios from "axios";
import { REE_TIMEOUT_MS } from "../utils/ree";

const ENDPOINT =
  "https://apidatos.ree.es/es/datos/mercados/precios-mercados-tiempo-real";

const formatDay = (date) => {
  const dateObj = new Date(date);
  const year = dateObj.getFullYear();
  const month = (dateObj.getMonth() + 1).toString().padStart(2, "0");
  const day = dateObj.getDate().toString().padStart(2, "0");
  return `${year}-${month}-${day}`;
};

/** "2026-10-27T18:00:00.000+01:00" -> "18:00" (hora de pared, sin convertir). */
export const wallClock = (iso = "") => iso.slice(11, 16);

export const useEnergyCost = () => {
  const [energyCost, setEnergyCost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cheapPrice, setCheapPrice] = useState(null);
  const [timeoutFlag, setTimeoutFlag] = useState(false);
  const [noData, setNoData] = useState(false);
  const pending = useRef(null);

  const fetchEnergyCost = useCallback(async (date = new Date()) => {
    const day = formatDay(date);
    const targetUrl = `${ENDPOINT}?start_date=${day}T00:00&end_date=${day}T23:59&time_trunc=hour`;

    // Solo cuenta el último día pedido. Un día pasado puede tardar 10 s: sin
    // cancelarlo, al volver a hoy sus precios llegaban después y se enseñaban
    // como si fueran los de hoy.
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;

    // Reiniciar el estado en cada petición: sin esto, un reintento tras un
    // error se quedaría atrapado mostrando el error anterior para siempre.
    setLoading(true);
    setTimeoutFlag(false);
    setNoData(false);

    let response = null;
    try {
      response = await axios.get(targetUrl, {
        withCredentials: false,
        timeout: REE_TIMEOUT_MS,
        signal: controller.signal,
      });
    } catch (error) {
      if (controller.signal.aborted) return;
      // La API responde 502 cuando aún no hay datos publicados para ese día.
      if (error?.response?.status === 502) {
        setNoData(true);
      } else {
        setTimeoutFlag(true);
      }
      setLoading(false);
      return;
    }

    if (controller.signal.aborted) return;

    // La respuesta trae dos series: PVPC (horaria) y "Precio mercado spot"
    // (cuartohoraria, 96 valores). Coger `included[0]` a ciegas funcionaba solo
    // por casualidad: para el día de mañana, hasta que se publica el PVPC sobre
    // las 20:15, la única serie que llega es la spot — y la app la mostraba como
    // si fueran precios horarios de PVPC, con 96 filas y tramos de 15 minutos
    // disfrazados de horas.
    const series = response?.data?.included?.find((item) =>
      /pvpc/i.test(item?.type ?? item?.attributes?.title ?? "")
    );
    const parsedData = series?.attributes?.values;

    if (!parsedData?.length) {
      setNoData(true);
      setLoading(false);
      return;
    }

    // La hora se lee tal cual la publica REE ("2026-10-27T18:00:00.000+01:00"
    // -> "18:00") y no convertida a la zona del navegador: el PVPC se aplica en
    // la hora local de cada sitio, así que en Canarias las 18:00 del PVPC son
    // sus 18:00, no las 17:00.
    const normalized = parsedData.map((item) => ({
      ...item,
      datetime: wallClock(item.datetime),
    }));

    const cheapestItem = normalized.reduce((prev, current) =>
      prev.value < current.value ? prev : current
    );

    setEnergyCost(normalized);
    setCheapPrice(cheapestItem.value);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchEnergyCost();
  }, [fetchEnergyCost]);

  return {
    energyCost,
    loading,
    cheapPrice,
    timeoutFlag,
    fetchEnergyCost,
    noData,
  };
};
