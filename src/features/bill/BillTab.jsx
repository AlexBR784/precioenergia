/* eslint-disable react/prop-types */
import { useState } from "react";
import { Box, Stack } from "@mui/material";

import TextTab from "../../components/TextTab";
import { startPage } from "../../utils/page";
import BillEstimator from "./BillEstimator";
import ConsumptionImport from "./ConsumptionImport";
import RegulatedPrices from "./RegulatedPrices";
import SocialBonusCheck from "./SocialBonusCheck";
import { t } from "../../i18n";

/** Lo justo para que las cuatro quepan en una fila del móvil: de sobra, una se quedaba sola en la de abajo. */
const tabs = { gap: "clamp(8px, 3.4vw, 20px)", fontSize: "clamp(0.875rem, 4.2vw, 1rem)" };

/**
 * Factura: lo que un hogar paga de verdad por la luz (no solo el precio de la
 * hora) y si podría pagar menos: con otra tarifa, con el bono social o moviendo
 * consumo. Y lo que cuestan el butano y el gas.
 *
 * Eran cuatro herramientas una detrás de otra, en más de cuatro pantallas de
 * móvil: arriba nada decía que al final estaba el precio del butano. El consumo
 * importado vive en App para no perderlo al cambiar de sección.
 */
export function BillTab({ usage, onUsage }) {
  const [view, setView] = useState("bill");

  const openBill = () => {
    setView("bill");
    startPage();
  };

  const views = {
    bill: <BillEstimator usage={usage} />,
    usage: <ConsumptionImport usage={usage} onUsage={onUsage} onOpenBill={openBill} />,
    bonus: <SocialBonusCheck onOpenBill={openBill} />,
    gas: <RegulatedPrices />,
  };

  return (
    <Stack spacing={{ xs: 3, md: 5 }}>
      <Box
        role="group"
        aria-label={t("bill.views.label")}
        sx={{ display: "flex", flexWrap: "wrap", columnGap: tabs.gap }}
      >
        {Object.keys(views).map((id) => (
          <TextTab
            key={id}
            selected={id === view}
            aria-controls={`bill-${id}`}
            onClick={() => setView(id)}
            sx={{ fontSize: tabs.fontSize }}
          >
            {t(`bill.views.${id}`)}
          </TextTab>
        ))}
      </Box>
      {/* Las que no se ven siguen ahí: al volver no se pierde lo escrito. */}
      {Object.entries(views).map(([id, content]) => (
        <Box key={id} id={`bill-${id}`} hidden={id !== view}>
          {content}
        </Box>
      ))}
    </Stack>
  );
}

export default BillTab;
