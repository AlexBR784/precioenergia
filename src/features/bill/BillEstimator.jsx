/* eslint-disable react/prop-types */
import dayjs from "dayjs";
import { Box, Link, Typography } from "@mui/material";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";

import { CNMC_COMPARATOR_URL } from "../../data/spain";
import { TARIFFS, TYPICAL_MONTHLY_KWH, hasContract, useEnergyPrefs } from "../../hooks/useEnergyPrefs";
import { averageOf, usePvpcRange } from "../../hooks/usePvpcRange";
import { goldLink } from "../../theme/sx";
import BillAnswer from "./BillAnswer";
import BillData from "./BillData";
import BillReceipt from "./BillReceipt";
import { inOneMonth, marketBill, pvpcBill } from "./billMath";
import { t } from "../../i18n";
import { fixed } from "../../i18n/format";

/**
 * La factura de la luz, contada como la portada: primero la frase (lo que se paga
 * al mes o, con contrato de mercado libre, lo que se ahorraría y con cuál);
 * después, los datos de los que sale y el recibo.
 *
 * Con un archivo de consumo importado (`usage`), la energía del PVPC es la exacta
 * de esas horas; sin él, se estima con el precio medio de los últimos 30 días.
 */
export function BillEstimator({ usage }) {
  const { prefs, region } = useEnergyPrefs();
  const { tariff, contractedKw, bonus, household, myPrices, valleyShare } = prefs;

  // Lo que costó ese consumo hora a hora. Puede faltar aunque haya archivo, si
  // Red Eléctrica no respondió al importarlo: entonces se estima igual.
  const energyCost = usage?.pvpcEnergyCost ?? null;
  const start = dayjs().subtract(30, "day").format("YYYY-MM-DD");
  const end = dayjs().subtract(1, "day").format("YYYY-MM-DD");
  const { rows, error, retry } = usePvpcRange(start, end, energyCost == null);
  const averagePrice = averageOf(rows);
  const averagePriceKwh = averagePrice == null ? null : averagePrice / 1000;

  const kwh = usage?.kwh ?? prefs.monthlyKwh;
  // Los archivos pueden cubrir varios meses: se calcula con sus días y se enseña un mes.
  const days = usage?.days ?? 30;
  const base = { kwh, days, contractedKw, region };

  const known = energyCost != null || averagePriceKwh != null;
  const pvpcWith = (level) =>
    known ? inOneMonth(pvpcBill({ ...base, averagePriceKwh, energyCost, bonus: level, household }), days) : null;
  const pvpc = pvpcWith(bonus);

  const market = hasContract(tariff)
    ? marketBill({
        ...base,
        prices:
          tariff === TARIFFS.FIXED
            ? { single: myPrices.single, powerKwDay: myPrices.powerKwDay }
            : { ...myPrices, single: null },
        // Sin archivo, lo que no es valle se reparte como en un hogar típico.
        split: usage?.split ?? { P3: valleyShare, P1: (1 - valleyShare) * 0.45, P2: (1 - valleyShare) * 0.55 },
      })
    : null;
  const contract = market && inOneMonth(market, days);

  // Red Eléctrica también puede responder sin precios.
  const failed = !known && (error || rows?.length === 0);

  const notes = [
    energyCost != null
      ? t("bill.receipt.noteFile")
      : averagePriceKwh != null && t("bill.receipt.noteAverage", { price: `${fixed(averagePriceKwh, 3)}\u00a0€/kWh` }),
    market?.assumedPower && t("bill.receipt.noteAssumedPower"),
    t("bill.receipt.footnote"),
  ].filter(Boolean);

  return (
    <Box
      sx={{
        display: "grid",
        columnGap: 9,
        rowGap: { xs: 3, md: 5 },
        gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) minmax(0, 400px)" },
        gridTemplateAreas: { xs: '"answer" "data" "receipt"', md: '"answer data" "receipt data"' },
        gridTemplateRows: { md: "auto 1fr" },
        alignItems: "start",
      }}
    >
      <Box sx={{ gridArea: "answer", minWidth: 0 }} aria-live="polite">
        <BillAnswer
          pvpc={pvpc}
          contract={contract}
          pending={!known && !failed}
          failed={failed}
          onRetry={retry}
          needsPrices={hasContract(tariff) && !contract}
          typical={!usage && prefs.monthlyKwh === TYPICAL_MONTHLY_KWH}
          withoutBonus={bonus ? pvpcWith(null) : null}
        />
      </Box>

      <Box sx={{ gridArea: "data", minWidth: 0 }}>
        <BillData fileKwh={usage ? (kwh / days) * 30 : null} />
      </Box>

      <Box sx={{ gridArea: "receipt", minWidth: 0 }}>
        {(pvpc || contract) && (
          <>
            <BillReceipt pvpc={pvpc} contract={contract} />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5, maxWidth: "65ch", textWrap: "pretty" }}>
              {notes.join(" ")}
            </Typography>
          </>
        )}
        <Typography sx={{ mt: 3, pt: 2, borderTop: 1, borderColor: "divider", textWrap: "pretty" }}>
          {t("bill.receipt.cnmc")}{" "}
          <Link href={CNMC_COMPARATOR_URL} target="_blank" rel="noopener noreferrer" sx={{ ...goldLink, whiteSpace: "nowrap" }}>
            {t("bill.receipt.cnmcLink")} <OpenInNewIcon sx={{ fontSize: 16, verticalAlign: "-2px" }} aria-hidden="true" />
          </Link>
        </Typography>
      </Box>
    </Box>
  );
}

export default BillEstimator;
