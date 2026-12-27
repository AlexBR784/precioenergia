/* eslint-disable react/prop-types */
import { useRef, useState } from "react";
import dayjs from "dayjs";
import { Alert, Box, Button, CircularProgress, Link, Stack, Typography } from "@mui/material";
import UploadIcon from "@mui/icons-material/UploadFileOutlined";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";

import { UsageProfile } from "../../components/DayProfile";
import { StateRow } from "../../components/StateRow";
import { useEnergyPrefs } from "../../hooks/useEnergyPrefs";
import { hourLabel } from "../../hooks/usePriceStats";
import { fetchPvpcRange } from "../../hooks/usePvpcRange";
import { goldLink, headline, lead } from "../../theme/sx";
import { PERIODS } from "../../utils/tariffPeriods";
import { parseConsumptionCsv, summarizeConsumption } from "./consumptionCsv";
import { t } from "../../i18n";
import { fixed, formatNumber } from "../../i18n/format";
import { rich } from "../../i18n/rich";

/** Se cruzan como mucho los últimos 90 días del archivo: son 4 peticiones a REE. */
const MAX_DAYS = 90;

const kwhText = (value) => `${formatNumber(Math.round(value))}\u00a0kWh`;
const priceKwh = (value) => `${fixed(value, 3)}\u00a0€/kWh`;
const shortDate = (iso) => dayjs(iso).format("D MMM YYYY");

/** A cuánto sale la luz con ese consumo y si ya se gasta en buenas horas. */
const priceSentence = ({ weightedPriceKwh, averagePriceKwh }) => {
  const diff = averagePriceKwh ? ((weightedPriceKwh - averagePriceKwh) / averagePriceKwh) * 100 : null;
  const versus =
    diff == null
      ? "."
      : Math.abs(diff) < 2
        ? t("bill.import.sameAsAverage")
        : t(diff < 0 ? "bill.import.belowAverage" : "bill.import.aboveAverage", { percent: Math.round(Math.abs(diff)) });
  return t("bill.import.weighted", { price: priceKwh(weightedPriceKwh) }) + versus;
};

/**
 * "Usa tu consumo real": el CSV de consumo horario de la distribuidora o de
 * Datadis, cruzado con el precio PVPC de cada hora. El archivo se lee en el
 * navegador y no se envía a ningún sitio; a REE solo se le piden precios.
 */
export function ConsumptionImport({ usage, onUsage, onOpenBill }) {
  const { region } = useEnergyPrefs();
  const inputRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleFile = async (file) => {
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      let rows = parseConsumptionCsv(await file.text());
      const dates = [...new Set(rows.map((row) => row.date))].sort();
      const trimmed = dates.length > MAX_DAYS;
      if (trimmed) {
        const keep = new Set(dates.slice(-MAX_DAYS));
        rows = rows.filter((row) => keep.has(row.date));
      }
      const kept = [...new Set(rows.map((row) => row.date))].sort();

      let prices = null;
      let averagePriceKwh = null;
      try {
        const pvpc = await fetchPvpcRange(kept[0], kept[kept.length - 1]);
        prices = new Map(pvpc.map((item) => [`${item.date}|${item.hour}`, item.value]));
        const inFile = pvpc.filter((item) => kept.includes(item.date));
        averagePriceKwh = inFile.length ? inFile.reduce((sum, item) => sum + item.value, 0) / inFile.length / 1000 : null;
      } catch {
        // Sin precios se puede seguir: consumo, tramos y perfil no los necesitan.
      }

      onUsage({ ...summarizeConsumption(rows, region, prices), averagePriceKwh, trimmed, fileName: file.name });
    } catch (failure) {
      onUsage(null);
      setError(failure.message || t("bill.import.readError"));
    } finally {
      setLoading(false);
      // Sin esto, volver a elegir el mismo archivo (ya corregido) no haría nada.
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <Box
      component="section"
      aria-labelledby="import-heading"
      sx={{
        display: "grid",
        columnGap: 9,
        rowGap: 4,
        gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) minmax(0, 400px)" },
        alignItems: "start",
      }}
    >
      <Box aria-live="polite">
        <Typography component="h2" id="import-heading" className="tabular" sx={{ ...headline, textWrap: "balance" }}>
          {usage ? t("bill.import.perMonth", { kwh: kwhText((usage.kwh / usage.days) * 30) }) : t("bill.import.title")}
        </Typography>

        {usage ? (
          <>
            {/* Sin precios de esos días no hay nada que decir. */}
            {usage.weightedPriceKwh != null && (
              <Typography className="tabular" sx={{ ...lead, maxWidth: "40ch", textWrap: "pretty" }}>
                {priceSentence(usage)}
              </Typography>
            )}
            <Typography color="text.secondary" className="tabular" sx={{ mt: 1 }}>
              {t("bill.import.range", { from: shortDate(usage.from), to: shortDate(usage.to), days: usage.days })}
              {usage.trimmed ? t("bill.import.trimmed", { days: MAX_DAYS }) : ""}
            </Typography>
            <Link component="button" type="button" onClick={onOpenBill} sx={{ ...goldLink, fontSize: "1rem", minHeight: 44, mt: 1 }}>
              {t("bill.import.seeBill")}
            </Link>
          </>
        ) : (
          <>
            <Typography sx={{ mt: 2.5, maxWidth: "65ch", textWrap: "pretty" }}>
              {rich(
                t("bill.import.body", {
                  strong: (text) => (
                    <Box component="strong" sx={{ fontWeight: 600 }}>
                      {text}
                    </Box>
                  ),
                  datadis: (
                    <Link href="https://datadis.es/" target="_blank" rel="noopener noreferrer" sx={goldLink}>
                      Datadis <OpenInNewIcon sx={{ fontSize: 14, verticalAlign: "-2px" }} aria-hidden="true" />
                    </Link>
                  ),
                })
              )}
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1.5, maxWidth: "65ch", textWrap: "pretty" }}>
              {t("bill.import.privacy")}
            </Typography>
          </>
        )}

        <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mt: 2 }}>
          <Button
            variant={usage ? "outlined" : "contained"}
            startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <UploadIcon />}
            onClick={() => inputRef.current?.click()}
            disabled={loading}
            sx={{ minHeight: 44 }}
          >
            {usage ? t("bill.import.uploadAnother") : t("bill.import.upload")}
          </Button>
          {usage && (
            <Button onClick={() => onUsage(null)} color="inherit" sx={{ minHeight: 44 }}>
              {t("common.actions.remove")}
            </Button>
          )}
          {usage?.fileName && (
            <Typography variant="body2" color="text.secondary" noWrap sx={{ maxWidth: 240 }}>
              {usage.fileName}
            </Typography>
          )}
          <input
            ref={inputRef}
            type="file"
            accept=".csv,text/csv"
            hidden
            onChange={(event) => handleFile(event.target.files?.[0])}
          />
        </Stack>

        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </Box>

      {usage && (
        <Box>
          {/* En qué tramos se gasta, con sus colores, y a qué hora más. */}
          <Box component="dl" sx={{ m: 0 }}>
            {["P3", "P2", "P1"].map((id) => (
              <StateRow key={id} state={PERIODS[id].state} label={PERIODS[id].label}>
                {Math.round(usage.split[id] * 100)} %
              </StateRow>
            ))}
            <StateRow label={t("bill.import.peak")}>
              {t("bill.import.peakHour", { time: hourLabel(usage.profile.indexOf(Math.max(...usage.profile))) })}
            </StateRow>
          </Box>
          <UsageProfile profile={usage.profile} label={t("bill.import.profileAria")} />
        </Box>
      )}
    </Box>
  );
}

export default ConsumptionImport;
