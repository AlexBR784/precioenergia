/* eslint-disable react/prop-types */
import { Box } from "@mui/material";
import { visuallyHidden } from "@mui/utils";

import { t } from "../../i18n";
import { formatMoney } from "../../i18n/format";

/**
 * El recibo de un mes, concepto a concepto. Si se puede comparar con el contrato,
 * las dos facturas van en la misma tabla, una columna cada una: por separado había
 * que ir de una a otra para ver dónde estaba la diferencia.
 */
export function BillReceipt({ pvpc, contract }) {
  const columns = [
    { id: "pvpc", bill: pvpc },
    { id: "contract", bill: contract },
  ].filter(({ bill }) => bill);
  // El PVPC puede llevar el descuento del bono social; el contrato, nunca.
  const concepts = (pvpc ?? contract).lines;
  const cheapest = columns.length > 1 ? Math.min(...columns.map(({ bill }) => bill.total)) : null;

  return (
    <Box
      component="table"
      className="tabular"
      sx={{
        width: "100%",
        borderCollapse: "collapse",
        "& th, & td": {
          p: 0,
          py: 1.25,
          borderTop: 1,
          borderColor: "divider",
          fontWeight: 400,
          textAlign: "right",
          verticalAlign: "baseline",
        },
        "& th:first-of-type": { textAlign: "left" },
        "& td, & thead th + th": { pl: 2, whiteSpace: "nowrap" },
        "& thead th": { color: "text.secondary" },
        "& tfoot th, & tfoot td": { fontWeight: 600 },
      }}
    >
      <caption style={visuallyHidden}>{t("bill.receipt.label")}</caption>
      <thead>
        <tr>
          <th scope="col">{t("bill.receipt.perMonth")}</th>
          {columns.map(({ id }) => (
            <th key={id} scope="col">
              {t(`bill.receipt.${id}`)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {concepts.map(({ id, label }) => (
          <tr key={id}>
            <th scope="row">{label}</th>
            {columns.map((column) => {
              const line = column.bill.lines.find((item) => item.id === id);
              return (
                <Box key={column.id} component="td" sx={{ color: line?.amount < 0 ? "price.cheapest" : undefined }}>
                  {line ? formatMoney(line.amount, 2) : "—"}
                </Box>
              );
            })}
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row">{t("bill.receipt.total")}</th>
          {columns.map(({ id, bill }) => (
            <Box key={id} component="td" sx={{ color: bill.total === cheapest ? "price.cheapest" : undefined }}>
              {formatMoney(bill.total, 2)}
            </Box>
          ))}
        </tr>
      </tfoot>
    </Box>
  );
}

export default BillReceipt;
