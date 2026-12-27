import { Box, Typography } from "@mui/material";

import Headline from "../../components/Headline";
import { BUTANE, GAS_TUR, REGIONS } from "../../data/spain";
import { useEnergyPrefs } from "../../hooks/useEnergyPrefs";
import { lead } from "../../theme/sx";
import { t } from "../../i18n";
import { fixed, formatDate, formatMoney, formatNumber } from "../../i18n/format";
import { rich } from "../../i18n/rich";

const euros2 = (amount) => formatMoney(amount, 2);
const centsKwh = (euros) => t("bill.regulated.centsKwh", { value: fixed(euros * 100, 2) });
const longDate = (iso) => formatDate(new Date(`${iso}T12:00:00`), { day: "numeric", month: "long" });
const pct = (now, before) => Math.round(((now - before) / before) * 100);

/** Consumo típico de un piso con caldera de gas (agua caliente y calefacción). */
const TYPICAL_GAS_KWH_YEAR = 4000;

/**
 * Los otros precios regulados de casa: la bombona de butano y la tarifa de
 * último recurso (TUR) del gas natural. No vienen de ninguna API: los publica
 * el BOE en cada revisión y se actualizan a mano en `data/spain.js`.
 */
export function RegulatedPrices() {
  const { region } = useEnergyPrefs();
  const butaneChange = BUTANE.price - BUTANE.previousPrice;
  const tur1 = GAS_TUR.tiers[0];
  const gasChange = pct(tur1.variableKwh, tur1.previousVariableKwh);
  const typicalMonth = tur1.fixedMonth + (TYPICAL_GAS_KWH_YEAR / 12) * tur1.variableKwh;
  const outsideButaneArea = region === "canarias" || region === "ceuta" || region === "melilla";

  return (
    <Box
      sx={{
        display: "grid",
        columnGap: 9,
        rowGap: 5,
        gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) minmax(0, 400px)" },
        alignItems: "start",
      }}
    >
      <Box component="section" aria-labelledby="butane-heading">
        <Headline id="butane-heading" title={euros2(BUTANE.price)}>
          {t("bill.regulated.butane")}
        </Headline>
        <Typography className="tabular" sx={{ ...lead, maxWidth: "40ch", textWrap: "pretty" }}>
          {rich(
            t("bill.regulated.butaneSince", {
              date: longDate(BUTANE.since),
              change: (
                <Box component="span" sx={{ color: butaneChange > 0 ? "price.high" : "price.cheapest", whiteSpace: "nowrap" }}>
                  {butaneChange > 0 ? "+" : "−"}
                  {euros2(Math.abs(butaneChange))} ({Math.abs(pct(BUTANE.price, BUTANE.previousPrice))} %)
                </Box>
              ),
            })
          )}
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1, maxWidth: "65ch", textWrap: "pretty" }}>
          {t("bill.regulated.butaneNext", {
            date: longDate(BUTANE.nextReview),
            cap: euros2(BUTANE.cap.price),
            until: formatDate(new Date(BUTANE.cap.until)),
          })}
          {outsideButaneArea ? t("bill.regulated.butaneOutside", { region: REGIONS[region].label }) : ""}
        </Typography>
      </Box>

      <Box component="section" aria-labelledby="gas-heading">
        <Typography variant="h2" component="h2" id="gas-heading" sx={{ mb: 1.5 }}>
          {t("bill.regulated.gas")}
        </Typography>
        <Box component="dl" className="tabular" sx={{ m: 0 }}>
          {GAS_TUR.tiers.map((tier) => (
            <Box
              key={tier.id}
              sx={{ display: "flex", justifyContent: "space-between", columnGap: 2, py: 1.5, borderTop: 1, borderColor: "divider" }}
            >
              <Box component="dt" sx={{ minWidth: 0 }}>
                <Typography component="span" sx={{ display: "block", fontWeight: 500 }}>
                  {tier.label}
                </Typography>
                <Typography component="span" variant="body2" color="text.secondary">
                  {t(`bill.regulated.tiers.${tier.id}`)}
                </Typography>
              </Box>
              <Box component="dd" sx={{ m: 0, textAlign: "right" }}>
                <Typography component="span" sx={{ display: "block" }}>
                  {centsKwh(tier.variableKwh)}
                </Typography>
                <Typography component="span" variant="body2" color="text.secondary">
                  {t("bill.regulated.perMonth", { amount: euros2(tier.fixedMonth) })}
                </Typography>
              </Box>
            </Box>
          ))}
        </Box>
        <Typography sx={{ pt: 1.5, borderTop: 1, borderColor: "divider", textWrap: "pretty" }}>
          {t("bill.regulated.typical", {
            kwh: formatNumber(TYPICAL_GAS_KWH_YEAR),
            amount: euros2(typicalMonth),
          })}
          {gasChange !== 0 && ` ${t("bill.regulated.gasChange", { percent: Math.abs(gasChange), up: gasChange > 0 })}`}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1, textWrap: "pretty" }}>
          {t("bill.regulated.gasNote", { since: longDate(GAS_TUR.since), next: longDate(GAS_TUR.nextReview) })}
        </Typography>
      </Box>
    </Box>
  );
}

export default RegulatedPrices;
