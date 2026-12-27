/* eslint-disable react/prop-types */
import { useState } from "react";
import { Box, Button, Checkbox, FormControlLabel, Link, Stack, Typography } from "@mui/material";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";

import { NumberRow } from "../../components/FieldRow";
import { StateDash } from "../../components/StateRow";
import { SOCIAL_BONUS } from "../../data/spain";
import { useEnergyPrefs } from "../../hooks/useEnergyPrefs";
import { goldLink, headline } from "../../theme/sx";
import { checkSocialBonus, householdFor } from "./billMath";
import { t } from "../../i18n";
import { formatDate, formatMoney, formatNumber } from "../../i18n/format";

const euros0 = (amount) => formatMoney(Math.round(amount), 0);
const percent = (rate) => `${formatNumber(rate * 100, { maximumFractionDigits: 1 })} %`;

const CIRCUMSTANCES = ["largeFamily", "minimumPension", "minimumIncome", "specialCircumstances"];

/**
 * "¿Te corresponde el bono social?": comprobación orientativa con lo que pide la
 * norma (renta del hogar frente al IPREM, familia numerosa, pensión mínima,
 * Ingreso Mínimo Vital). Mucha gente con derecho no lo pide porque no sabe que
 * lo tiene. No guarda nada: los ingresos no salen de esta pantalla ni se
 * recuerdan.
 */
export function SocialBonusCheck({ onOpenBill }) {
  const { updatePrefs } = useEnergyPrefs();
  const [form, setForm] = useState({
    adults: 1,
    minors: 0,
    income: null,
    largeFamily: false,
    minimumPension: false,
    minimumIncome: false,
    specialCircumstances: false,
  });
  const set = (key) => (value) => setForm((prev) => ({ ...prev, [key]: value }));

  const result = checkSocialBonus(form);
  const qualifies = result.level === "vulnerable" || result.level === "severe";
  const discount = SOCIAL_BONUS.discount[result.level];

  const apply = () => {
    updatePrefs({ bonus: result.level, household: householdFor(form) });
    onOpenBill();
  };

  return (
    <Box
      component="section"
      aria-labelledby="bonus-heading"
      sx={{
        display: "grid",
        columnGap: 9,
        rowGap: 3,
        gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) minmax(0, 400px)" },
        gridTemplateAreas: { xs: '"question" "form" "result"', md: '"question form" "result form"' },
        gridTemplateRows: { md: "auto 1fr" },
        alignItems: "start",
      }}
    >
      <Box sx={{ gridArea: "question" }}>
        <Typography component="h2" id="bonus-heading" sx={{ ...headline, textWrap: "balance" }}>
          {t("bill.bonus.title")}
        </Typography>
        <Typography sx={{ mt: 2.5, maxWidth: "65ch", textWrap: "pretty" }}>
          {t("bill.bonus.body", { percent: percent(SOCIAL_BONUS.discount.severe) })}
        </Typography>
      </Box>

      <Box sx={{ gridArea: "form", minWidth: 0 }}>
        <NumberRow
          label={t("bill.bonus.adults")}
          whole
          value={form.adults}
          min={1}
          max={20}
          onChange={(value) => value && set("adults")(value)}
        />
        <NumberRow
          label={t("bill.bonus.minors")}
          whole
          value={form.minors}
          max={20}
          onChange={(value) => set("minors")(value ?? 0)}
        />
        <NumberRow
          label={t("bill.bonus.income")}
          help={t("bill.bonus.incomeHelp")}
          unit="€"
          whole
          placeholder={formatNumber(0, { minimumIntegerDigits: 5 })}
          value={form.income}
          onChange={set("income")}
        />
        {/* En las mismas filas: el nombre a la izquierda y la casilla a la derecha. */}
        {CIRCUMSTANCES.map((key) => (
          <FormControlLabel
            key={key}
            labelPlacement="start"
            control={<Checkbox checked={form[key]} onChange={(event) => set(key)(event.target.checked)} sx={{ mr: -1.25 }} />}
            label={t(`bill.bonus.${key}`)}
            sx={{
              display: "flex",
              justifyContent: "space-between",
              columnGap: 2,
              m: 0,
              py: 0.5,
              minHeight: 52,
              borderTop: 1,
              borderColor: "divider",
            }}
          />
        ))}
      </Box>

      <Box sx={{ gridArea: "result", minWidth: 0, pt: 2, borderTop: 1, borderColor: "divider" }}>
        <Box aria-live="polite" sx={{ display: "flex", columnGap: 1.25 }}>
          {/* A media altura de la primera línea de la frase. */}
          <StateDash state={qualifies ? "cheap" : "normal"} sx={{ mt: "0.7rem" }} />
          <Box sx={{ minWidth: 0 }}>
            <Typography component="h3" sx={{ fontSize: "1.25rem", fontWeight: 500, lineHeight: 1.3, textWrap: "balance" }}>
              {t(`bill.bonus.results.${result.level}`, { percent: discount ? percent(discount) : "" })}
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 0.5, maxWidth: "65ch", textWrap: "pretty" }}>
              {qualifies &&
                result.reasons.length > 0 &&
                t("bill.bonus.because", { reasons: result.reasons.map((reason) => t(`bill.bonus.reasons.${reason}`)) })}
              {!form.largeFamily && !form.minimumPension && t("bill.bonus.threshold", { amount: euros0(result.threshold) })}
              {qualifies && t("bill.bonus.requirements")}
            </Typography>
          </Box>
        </Box>

        <Stack direction="row" flexWrap="wrap" useFlexGap alignItems="center" columnGap={3} rowGap={0.5} sx={{ mt: 1.5 }}>
          {qualifies && (
            <Button variant="contained" onClick={apply} sx={{ minHeight: 44 }}>
              {t("bill.bonus.apply")}
            </Button>
          )}
          <Link
            href={SOCIAL_BONUS.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            sx={{ ...goldLink, display: "inline-flex", alignItems: "center", gap: 0.5, minHeight: 44 }}
          >
            {t("bill.bonus.howTo")} <OpenInNewIcon sx={{ fontSize: 16 }} aria-hidden="true" />
          </Link>
        </Stack>

        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5, maxWidth: "65ch", textWrap: "pretty" }}>
          {t("bill.bonus.footnote", { iprem: euros0(SOCIAL_BONUS.iprem), date: formatDate(new Date(SOCIAL_BONUS.validUntil)) })}
        </Typography>
      </Box>
    </Box>
  );
}

export default SocialBonusCheck;
