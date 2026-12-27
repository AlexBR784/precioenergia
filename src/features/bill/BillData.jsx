/* eslint-disable react/prop-types */
import { Box, MenuItem } from "@mui/material";

import { NumberRow, SelectRow, ValueRow } from "../../components/FieldRow";
import { SOCIAL_BONUS } from "../../data/spain";
import { TARIFFS, useEnergyPrefs } from "../../hooks/useEnergyPrefs";
import { PowerRow, RegionRow, TariffRow } from "../supply/SupplyRows";
import { t } from "../../i18n";
import { fixed, formatNumber } from "../../i18n/format";

const HOUSEHOLDS = ["small", "three", "four", "large"];
const PERIOD_PRICES = ["p1", "p2", "p3"];

/** "Vulnerable (42,5 %)", o que no se tiene. */
const bonusLabel = (level) =>
  level
    ? t(`bill.data.bonusLevels.${level}`, {
        percent: formatNumber(SOCIAL_BONUS.discount[level] * 100, { maximumFractionDigits: 1 }),
      })
    : t("bill.data.bonusLevels.none");

/**
 * De qué sale la factura, en filas que se cambian ahí mismo: la frase y el recibo
 * se recalculan al escribir. Cada fila trae debajo dónde se mira ese dato, y las
 * que dependen de otra (los precios del contrato, el hogar del bono) solo salen
 * cuando hacen falta.
 *
 * `fileKwh`: el consumo al mes si sale de un archivo; aquí ya no se cambia.
 */
export function BillData({ fileKwh = null }) {
  const { prefs, updatePrefs } = useEnergyPrefs();
  const { tariff, myPrices } = prefs;
  const priceRow = (key, label, props) => (
    <NumberRow
      key={key}
      label={label}
      unit="€/kWh"
      placeholder={fixed(0, 3)}
      value={myPrices[key]}
      onChange={(value) => updatePrefs({ myPrices: { ...myPrices, [key]: value } })}
      {...props}
    />
  );

  return (
    <Box component="section" aria-label={t("bill.data.label")}>
      <TariffRow help={t("bill.data.tariffHelp")} />

      {tariff === TARIFFS.FIXED && priceRow("single", t("bill.data.energyPrice"), { help: t("bill.data.pricesHelp") })}
      {tariff === TARIFFS.PERIODS &&
        PERIOD_PRICES.map((key, index) =>
          priceRow(key, t(`bill.data.periodPrices.${key}`), { help: index === 0 ? t("bill.data.pricesHelp") : null })
        )}
      {(tariff === TARIFFS.FIXED || tariff === TARIFFS.PERIODS) &&
        priceRow("powerKwDay", t("bill.data.powerPrice"), {
          unit: t("bill.data.perKwDay"),
          help: t("bill.data.powerPriceHelp"),
        })}

      {fileKwh == null ? (
        <NumberRow
          label={t("bill.data.monthly")}
          help={t("bill.data.monthlyHelp")}
          unit="kWh"
          whole
          min={1}
          value={prefs.monthlyKwh}
          onChange={(value) => value && updatePrefs({ monthlyKwh: value })}
        />
      ) : (
        <ValueRow label={t("bill.data.monthly")} help={t("bill.data.monthlyFromFile")}>
          {formatNumber(Math.round(fileKwh))} kWh
        </ValueRow>
      )}
      {/* Con el archivo ya se sabe cuánto cae en cada tramo. */}
      {tariff === TARIFFS.PERIODS && fileKwh == null && (
        <NumberRow
          label={t("bill.data.valleyShare")}
          help={t("bill.data.valleyShareHelp")}
          unit="%"
          whole
          max={100}
          value={Math.round(prefs.valleyShare * 100)}
          onChange={(value) => value != null && updatePrefs({ valleyShare: value / 100 })}
        />
      )}
      <PowerRow />

      <SelectRow
        label={t("bill.data.bonus")}
        help={t("bill.data.bonusHelp")}
        value={prefs.bonus ?? "none"}
        display={bonusLabel(prefs.bonus)}
        onChange={(value) => updatePrefs({ bonus: value === "none" ? null : value })}
      >
        {["none", "vulnerable", "severe"].map((value) => (
          <MenuItem key={value} value={value}>
            {bonusLabel(value === "none" ? null : value)}
          </MenuItem>
        ))}
      </SelectRow>
      {prefs.bonus && (
        <SelectRow
          label={t("bill.data.household")}
          help={t("bill.data.householdHelp")}
          value={prefs.household}
          display={t(`bill.data.households.${prefs.household}`)}
          onChange={(value) => updatePrefs({ household: value })}
        >
          {HOUSEHOLDS.map((value) => (
            <MenuItem key={value} value={value}>
              {t(`bill.data.households.${value}`)}
            </MenuItem>
          ))}
        </SelectRow>
      )}

      <RegionRow />
    </Box>
  );
}

export default BillData;
