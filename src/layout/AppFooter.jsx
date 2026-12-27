/* eslint-disable react/prop-types */
import { Box, Container, Link, Stack, Typography } from "@mui/material";
import { REGIONS } from "../data/spain";
import { hasContract, useEnergyPrefs } from "../hooks/useEnergyPrefs";
import { t } from "../i18n";
import { formatNumber } from "../i18n/format";

const percent = (rate) => `${formatNumber(rate * 100, { maximumFractionDigits: 2 })} %`;

/**
 * ¿Sale el precio de cada hora? En Precios, siempre; en Consejos, solo a quien lo paga. En Factura no:
 * su total sí lleva la potencia y el contador.
 */
const showsHourlyPrice = (section, tariff) => section === "prices" || (section === "tips" && !hasContract(tariff));

/** Pie con la atribución a la fuente de datos y qué incluye el precio de la hora. */
export function AppFooter({ section }) {
  const { prefs, region } = useEnergyPrefs();
  const { tax } = REGIONS[region];

  return (
    <Box
      component="footer"
      sx={{ mt: 6, py: 3, borderTop: 1, borderColor: "divider" }}
    >
      <Container maxWidth="lg">
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", sm: "center" }}
        >
          <Typography variant="caption" color="text.secondary">
            {t("layout.footer.data")}{" "}
            <Link
              href="https://www.ree.es/es/apidatos"
              target="_blank"
              rel="noopener noreferrer"
              underline="hover"
              color="inherit"
              sx={{ fontWeight: 600 }}
            >
              {t("layout.footer.ree")}
            </Link>
            {" · "}
            <Link
              href="https://geoportalgasolineras.es/"
              target="_blank"
              rel="noopener noreferrer"
              underline="hover"
              color="inherit"
              sx={{ fontWeight: 600 }}
            >
              {t("layout.footer.fuel")}
            </Link>
          </Typography>
          {showsHourlyPrice(section, prefs.tariff) && (
            <Typography variant="caption" color="text.secondary">
              {prefs.withTaxes
                ? t("layout.footer.withTaxes", { tax: tax.name, rate: percent(tax.rate) })
                : t("layout.footer.withoutTaxes")}
            </Typography>
          )}
        </Stack>
      </Container>
    </Box>
  );
}

export default AppFooter;
