import { t } from "../../i18n";
import { formatMoney } from "../../i18n/format";

/** Con más decimales que céntimos no se decide nada. */
export const euros = (amount) => formatMoney(amount, 2);

/**
 * Lo que cuesta algo: "≈ 0,22 €". Unos diez días al año la luz de alguna hora sale
 * a cero, o por debajo, y "≈ -0,01 €" no lo entiende nadie.
 */
export const roughly = (amount) => (amount < 0.005 ? t("tips.when.underCent") : `≈\u00a0${euros(amount)}`);
