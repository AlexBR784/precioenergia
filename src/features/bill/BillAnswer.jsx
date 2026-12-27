/* eslint-disable react/prop-types */
import { Box, Link, Skeleton, Typography } from "@mui/material";

import Headline from "../../components/Headline";
import { ErrorState } from "../../components/StateViews";
import { goldLink, headline, lead } from "../../theme/sx";
import { compareBills } from "./billMath";
import { t } from "../../i18n";
import { formatMoney } from "../../i18n/format";

/** Sin céntimos: es una estimación, y el recibo de debajo ya los lleva. */
const euros = (amount) => formatMoney(Math.round(amount), 0);

/** Lo que ocupan la frase y su línea, para que al llegar no se mueva lo de debajo. */
const AnswerSkeleton = () => (
  <Box aria-busy="true" aria-label={t("bill.answer.loading")}>
    <Box sx={headline}>
      <Skeleton variant="text" width="5em" sx={{ transform: "scale(1, 0.7)" }} />
      <Skeleton variant="text" width="6.4em" sx={{ transform: "scale(1, 0.7)" }} />
    </Box>
    <Skeleton variant="text" width="85%" sx={lead} />
  </Box>
);

/**
 * Lo que se viene a saber: cuánto se paga al mes o, con un contrato de mercado
 * libre, cuánto se pagaría de menos y con cuál.
 *
 * `pvpc` y `contract` son las facturas de un mes (o `null`). `pending`, si los
 * precios están de camino; `failed`, si no han llegado. `needsPrices`: tiene
 * contrato, pero aún no ha escrito lo que paga. `typical`: el consumo es el de un
 * hogar medio, no el suyo. `withoutBonus`: lo que pagaría sin el bono social.
 */
export function BillAnswer({ pvpc, contract, pending, failed, onRetry, needsPrices, typical, withoutBonus }) {
  if (pending) return <AnswerSkeleton />;
  if (failed && !contract) {
    return <ErrorState title={t("prices.error.title")} description={t("prices.error.body")} onRetry={onRetry} />;
  }

  const comparison = pvpc && contract && compareBills(pvpc, contract);
  if (comparison?.cheaper) {
    const { cheaper, low, high, perYear } = comparison;
    return (
      <>
        <Headline state="cheap" title={t("bill.answer.less", { amount: euros(high - low) })}>
          {t(cheaper === "pvpc" ? "bill.answer.withPvpc" : "bill.answer.withContract")}
        </Headline>
        <Typography className="tabular" sx={lead}>
          {t("bill.answer.instead", { low: euros(low), high: euros(high) })}{" "}
          <Typography component="span" color="text.secondary" sx={{ display: { xs: "block", sm: "inline" } }}>
            {t("bill.answer.perYear", { amount: euros(perYear) })}
          </Typography>
        </Typography>
      </>
    );
  }
  if (comparison) {
    return (
      <>
        <Headline title={t("bill.answer.same")}>{t("bill.answer.either")}</Headline>
        <Typography className="tabular" sx={lead}>
          {t("bill.answer.perMonth", { amount: euros(pvpc.total) })}
        </Typography>
      </>
    );
  }

  const detail = () => {
    if (needsPrices) return t("bill.answer.needsPrices");
    if (withoutBonus) return t("bill.answer.withBonus", { amount: euros(withoutBonus.total) });
    if (typical) return t("bill.answer.typical");
    return t("bill.answer.includes");
  };

  return (
    <>
      <Headline title={t("bill.answer.about", { amount: euros((pvpc ?? contract).total) })}>
        {t(pvpc ? "bill.answer.pvpc" : "bill.answer.contract")}
      </Headline>
      <Typography className="tabular" sx={{ ...lead, maxWidth: "36ch", textWrap: "pretty" }}>
        {pvpc ? (
          detail()
        ) : (
          <>
            {t("bill.answer.noPvpc")}{" "}
            <Link component="button" type="button" onClick={onRetry} sx={{ ...goldLink, fontSize: "inherit", verticalAlign: "baseline" }}>
              {t("common.actions.retry")}
            </Link>
          </>
        )}
      </Typography>
    </>
  );
}

export default BillAnswer;
