import { useMemo } from "react";
import dayjs from "dayjs";

import { useEnergyPrefs } from "./useEnergyPrefs";
import { useNow } from "./useNow";
import { usePvpcRange } from "./usePvpcRange";

/**
 * Lo que costó cada hora del sábado y el domingo pasados, mirado entre semana: una
 * lista de precios por día, o ninguna si no se sabe.
 *
 * Solo le sirve a quien carga un coche, así que solo se pide entonces (`enabled`).
 */
export const useLastWeekend = (enabled) => {
  const now = useNow();
  const { priceFactor } = useEnergyPrefs();
  const sunday = dayjs(now).subtract(now.getDay(), "day");
  const { rows } = usePvpcRange(
    sunday.subtract(1, "day").format("YYYY-MM-DD"),
    sunday.format("YYYY-MM-DD"),
    enabled
  );

  return useMemo(() => {
    const days = new Map();
    rows?.forEach(({ date, hour, value }) => {
      if (!days.has(date)) days.set(date, []);
      days.get(date).push({ datetime: `${hour}:00`, value: value * priceFactor });
    });
    return [...days.values()];
  }, [rows, priceFactor]);
};

export default useLastWeekend;
