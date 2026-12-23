/* eslint-disable react/prop-types */
import { useState } from "react";
import { Box, Typography } from "@mui/material";

import StationRow, { StationRowsHeader } from "./StationRow";
import { t } from "../../i18n";
import { formatNumber } from "../../i18n/format";

/**
 * "Tus habituales": las gasolineras guardadas, con las mismas cifras que la
 * lista para compararlas de un vistazo con la recomendada.
 */
export function MyStations({ stations, hiddenCount, fuel, liters, nearby, onToggleFavorite }) {
  // Aparte de la lista: si no, abrir allí una habitual la abriría también aquí
  // y la pantalla saltaría.
  const [expandedId, setExpandedId] = useState(null);
  if (!stations.length) return null;

  return (
    <Box component="section" aria-labelledby="my-stations-heading" sx={{ pt: 3, borderTop: 1, borderColor: "divider" }}>
      <Typography variant="h2" component="h2" id="my-stations-heading" sx={{ mb: 1.5 }}>
        {t("fuel.mine.title")}
      </Typography>
      <StationRowsHeader liters={formatNumber(liters)} nearby={nearby} />
      <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
        {stations.map((station) => (
          <StationRow
            key={station.id}
            station={station}
            liters={liters}
            favorite
            fuel={fuel}
            expanded={expandedId === station.id}
            onToggle={(id) => setExpandedId(id === expandedId ? null : id)}
            onToggleFavorite={onToggleFavorite}
          />
        ))}
      </Box>
      {hiddenCount > 0 && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          {t("fuel.mine.hidden", { count: hiddenCount })}
        </Typography>
      )}
    </Box>
  );
}

export default MyStations;
