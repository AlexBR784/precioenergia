/* eslint-disable react/prop-types */
import { useMemo, useState } from "react";
import { Box, ButtonBase, Stack, Typography, useMediaQuery } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { visuallyHidden } from "@mui/utils";
import ArrowDownIcon from "@mui/icons-material/ArrowDownwardRounded";
import ArrowUpIcon from "@mui/icons-material/ArrowUpwardRounded";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import RemoveIcon from "@mui/icons-material/RemoveRounded";

import TextTab from "../../components/TextTab";
import { hourOf } from "../../hooks/usePriceStats";
import { usePowerKw } from "../../hooks/usePowerKw";
import { useNow } from "../../hooks/useNow";
import { STATE_COLORS } from "../../theme/tokens";
import { STYLES } from "./averageStyle";
import { euroCost, formatEuros, formatPrice, formatPriceWithUnits } from "./priceFormat";
import { t } from "../../i18n";
import { formatNumber } from "../../i18n/format";

/** Las tres partes del día en las que se agrupan las horas. */
const PERIODS = [
  { id: "night", from: 0, to: 8 },
  { id: "day", from: 8, to: 16 },
  { id: "evening", from: 16, to: 24 },
];

const ORDER = { HOUR: "hour", PRICE: "price" };

/** Hora | precio | comparación con la media | coste. */
// La barra se lleva el espacio sobrante para que se lea su longitud, pero el
// precio tiene un mínimo: en móvil la barra fija lo recortaba ("0,21…").
const columnsFor = (style) =>
  style === STYLES.BAR
    ? "52px minmax(56px, auto) minmax(64px, 1fr) 68px"
    : "52px minmax(0, 1fr) 76px 68px";

/** Las marcas de color (barra, flecha) de las horas pasadas; el texto no se atenúa con opacidad. */
const PAST_MARK = 0.5;

/** Por debajo de este % se considera "en la media": ±2 % no cambia la decisión. */
const NEAR_AVERAGE = 3;

/** Lo que no es ni barato ni caro, en gris: el color solo señala los extremos, como en la línea. */
const markColor = (state) => (state === "normal" ? "text.secondary" : STATE_COLORS[state]);

/** % de la hora frente a la media del día (negativo = más barata). */
const percentVsAverage = (value, average) =>
  average ? ((value - average) / Math.abs(average)) * 100 : 0;

/**
 * Cuánto más barata o más cara es la hora que la media, dicho con un número:
 * "−78 %", "+77 %" o "≈ media", con color solo si es de las baratas o las caras.
 *
 * Antes era una barra divergente (izquierda = más barata, derecha = más cara)
 * que los usuarios no entendían: la media era una rayita tenue, la longitud
 * no tenía unidades y casi todo dependía de la cabecera "← Media →".
 */
function AverageDelta({ value, average, state, past }) {
  const percent = percentVsAverage(value, average);
  const near = Math.abs(percent) < NEAR_AVERAGE;
  const label = near
    ? t("prices.hours.nearAverage")
    : `${percent < 0 ? "−" : "+"}${Math.round(Math.abs(percent))} %`;

  return (
    <Box
      component="span"
      className="tabular"
      sx={{
        justifySelf: "center",
        minWidth: 64,
        textAlign: "center",
        fontSize: "0.875rem",
        fontWeight: past ? 400 : 600,
        whiteSpace: "nowrap",
        color: near || past ? "text.secondary" : STATE_COLORS[state],
      }}
    >
      {label}
    </Box>
  );
}

/**
 * Barra divergente: la raya central es la media; la barra crece hacia la
 * izquierda si la hora es más barata y hacia la derecha si es más cara, más
 * larga cuanto más se aleja (respecto a la hora que más se aleja ese día).
 */
function AverageBar({ value, average, maxDeviation, state, past }) {
  const deviation = value - average;
  const width = maxDeviation > 0 ? (Math.abs(deviation) / maxDeviation) * 50 : 0;

  return (
    <Box
      aria-hidden="true"
      sx={{ position: "relative", height: 10, borderRadius: 999, bgcolor: "surfaceMuted", opacity: past ? PAST_MARK : 1 }}
    >
      <Box
        sx={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: deviation < 0 ? `${50 - width}%` : "50%",
          width: `${Math.max(width, 2)}%`,
          borderRadius: 999,
          bgcolor: markColor(state),
        }}
      />
      {/* La media, bien visible: es la referencia de toda la barra */}
      <Box
        sx={{
          position: "absolute",
          left: "50%",
          top: -4,
          bottom: -4,
          width: 2,
          ml: "-1px",
          borderRadius: 1,
          bgcolor: "text.primary",
        }}
      />
    </Box>
  );
}

/** Solo la dirección: flecha abajo (más barata) o arriba (más cara) sobre su color. */
function AverageArrow({ value, average, state, past }) {
  const percent = percentVsAverage(value, average);
  const near = Math.abs(percent) < NEAR_AVERAGE;
  const Icon = near ? RemoveIcon : percent < 0 ? ArrowDownIcon : ArrowUpIcon;

  return (
    <Box
      aria-hidden="true"
      sx={{
        justifySelf: "center",
        display: "grid",
        placeItems: "center",
        width: 56,
        height: 22,
        opacity: past ? PAST_MARK : 1,
        borderRadius: 999,
        bgcolor: near ? "surfaceMuted" : markColor(state),
        color: near ? "text.secondary" : "background.paper",
      }}
    >
      <Icon sx={{ fontSize: 18 }} />
    </Box>
  );
}

function AverageIndicator({ style, ...props }) {
  if (style === STYLES.BAR) return <AverageBar {...props} />;
  if (style === STYLES.ARROW) return <AverageArrow {...props} />;
  return <AverageDelta {...props} />;
}

const LEGENDS = { [STYLES.PERCENT]: "legendPercent", [STYLES.BAR]: "legendBar", [STYLES.ARROW]: "legendArrow" };

function HourRow({ row, units, powerKw, average, maxDeviation, style, past, rank }) {
  const cost = euroCost(row.value, powerKw);
  const percent = percentVsAverage(row.value, average);
  const relation =
    Math.abs(percent) < NEAR_AVERAGE
      ? t("prices.hours.rowAtAverage")
      : t("prices.hours.rowVsAverage", { percent: Math.round(Math.abs(percent)), below: percent < 0 });

  return (
    <Box
      component="li"
      title={`${t(`prices.summary.states.${row.state}`)}, ${relation}`}
      sx={{
        listStyle: "none",
        display: "grid",
        gridTemplateColumns: columnsFor(style),
        alignItems: "center",
        columnGap: 1.5,
        px: 1.25,
        py: 0.75,
        borderRadius: 1,
        // Las horas que ya pasaron se quedan como referencia, sin competir: en
        // gris y sin negrita. Con opacidad no llegaban al contraste mínimo.
        color: past ? "text.secondary" : "text.primary",
        bgcolor: row.isNow ? "selected" : "transparent",
      }}
    >
      <Typography className="tabular" sx={{ fontWeight: past ? 400 : 600, fontSize: "0.9375rem" }}>
        {rank != null ? (
          <Box component="span" sx={{ color: "text.secondary", fontWeight: 400, mr: 0.75, fontSize: "0.75rem" }}>
            {rank}.
          </Box>
        ) : null}
        {row.datetime.slice(0, 2)}
        <Box component="span" sx={{ color: "text.secondary", fontWeight: 400 }}>
          :00
        </Box>
      </Typography>

      <Typography className="tabular" sx={{ fontWeight: past ? 400 : 600, textAlign: "right", whiteSpace: "nowrap" }}>
        {formatPrice(row.value, units)}
      </Typography>

      <AverageIndicator
        style={style}
        value={row.value}
        average={average}
        maxDeviation={maxDeviation}
        state={row.state}
        past={past}
      />

      {/* El coste va más pequeño y en gris: es otra magnitud (euros por una
          hora de consumo), no un segundo precio ni la media. */}
      <Typography
        variant="caption"
        color="text.secondary"
        className="tabular"
        sx={{ textAlign: "right", whiteSpace: "nowrap", fontSize: "0.8125rem" }}
      >
        {formatEuros(cost)}
      </Typography>

      <Box component="span" sx={visuallyHidden}>
        {row.isNow ? t("prices.hours.rowNow") : ""}
        {t("prices.hours.rowSummary", { state: t(`prices.summary.states.${row.state}`), relation, cost: formatEuros(cost) })}
      </Box>
    </Box>
  );
}

/**
 * Una parte del día. En escritorio, una columna siempre a la vista; en el móvil
 * se abre y se cierra (`onToggle`): las 24 filas seguidas eran casi dos pantallas.
 */
function Group({ title, subtitle, header, open, onToggle, children }) {
  const heading = (
    <>
      <Typography component="span" sx={{ fontWeight: 600 }}>
        {title}
      </Typography>
      {subtitle && (
        <Typography component="span" variant="body2" color="text.secondary" className="tabular" sx={{ ml: "auto" }}>
          {subtitle}
        </Typography>
      )}
    </>
  );

  if (!onToggle) {
    return (
      <Box sx={{ minWidth: 0 }}>
        <Box component="h3" sx={{ display: "flex", alignItems: "baseline", gap: 1, m: 0, px: 1.25, mb: 1 }}>
          {heading}
        </Box>
        {header}
        {children}
      </Box>
    );
  }

  return (
    <Box sx={{ minWidth: 0, borderTop: 1, borderColor: "divider" }}>
      <Typography component="h3">
        <ButtonBase
          aria-expanded={open}
          onClick={onToggle}
          sx={{ width: "100%", minHeight: 52, gap: 1, justifyContent: "flex-start", fontFamily: "inherit", textAlign: "left" }}
        >
          {heading}
          <ExpandMoreIcon
            aria-hidden="true"
            sx={{ color: "text.secondary", ml: subtitle ? 0 : "auto", transform: open ? "rotate(180deg)" : "none" }}
          />
        </ButtonBase>
      </Typography>
      {open && (
        <Box sx={{ pt: 0.5, pb: 2.5 }}>
          {header}
          {children}
        </Box>
      )}
    </Box>
  );
}

/**
 * La tabla de "Hora a hora": las horas del día en tres partes (madrugada, mañana
 * y mediodía, tarde y noche), sin scroll interno.
 *
 * Cada hora lleva su precio, su comparación con la media del día (como %, barra
 * o flecha, a elegir en el menú de opciones) y lo que cuesta consumir esa hora
 * con la potencia del usuario (la misma que usa "Cuándo poner cada aparato").
 * Así no repite la línea de arriba, que ya da la forma del día, y responde a
 * "¿cuánto me cuesta a esta hora?".
 */
export function HourlyTable({ hours, units, average, isToday, averageStyle: style }) {
  const [order, setOrder] = useState(ORDER.HOUR);
  // Las partes que se han abierto o cerrado a mano; las demás, como toque.
  const [toggled, setToggled] = useState({});
  const { powerKw } = usePowerKw();
  const currentHour = useNow().getHours();
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"), { noSsr: true });

  const maxDeviation = useMemo(
    () => Math.max(...hours.map((row) => Math.abs(row.value - average))),
    [hours, average]
  );

  const columnHeader = (
    <Box
      aria-hidden="true"
      sx={{
        display: "grid",
        gridTemplateColumns: columnsFor(style),
        columnGap: 1.5,
        px: 1.25,
        pb: 0.5,
        mb: 0.5,
        borderBottom: { md: 1 },
        borderColor: { md: "divider" },
        typography: "caption",
        color: "text.secondary",
      }}
    >
      <span>{t("prices.hours.colHour")}</span>
      <Box component="span" sx={{ textAlign: "right" }}>
        {t("prices.hours.colPrice")}
      </Box>
      <Box component="span" sx={{ textAlign: "center" }}>
        {t("prices.hours.colVsAverage")}
      </Box>
      <Box component="span" sx={{ textAlign: "right", whiteSpace: "nowrap" }}>
        {t("prices.hours.colCost", { kw: formatNumber(powerKw) })}
      </Box>
    </Box>
  );

  const groups = useMemo(() => {
    if (order === ORDER.PRICE) {
      const sorted = [...hours].sort((a, b) => a.value - b.value);
      const size = Math.ceil(sorted.length / 3);
      return [
        { id: "cheap", title: t("prices.hours.cheapest", { count: size }), rows: sorted.slice(0, size), offset: 0 },
        { id: "mid", title: t("prices.hours.middle"), rows: sorted.slice(size, size * 2), offset: size },
        { id: "dear", title: t("prices.hours.dearest"), rows: sorted.slice(size * 2), offset: size * 2 },
      ];
    }
    return PERIODS.map(({ id, from, to }) => {
      const rows = hours.filter((row) => {
        const hour = hourOf(row.datetime);
        return hour >= from && hour < to;
      });
      const mean = rows.length ? rows.reduce((sum, row) => sum + row.value, 0) / rows.length : null;
      return {
        id,
        title: t(`prices.hours.${id}`),
        subtitle: mean != null ? t("prices.hours.periodSubtitle", { mean: formatPrice(mean, units) }) : null,
        rows,
      };
    });
  }, [hours, order, units]);

  // En el móvil se abre la parte del día en la que se está; otro día, la de la
  // hora más barata; y de barata a cara, las primeras.
  const lowest = hours.reduce((best, row) => (row.value < best.value ? row : best));
  const openId =
    order === ORDER.PRICE
      ? "cheap"
      : groups.find(({ rows }) => (isToday ? rows.some((row) => row.isNow) : rows.includes(lowest)))?.id;

  return (
    <Box>
      <Stack
        direction="row"
        columnGap={2.5}
        flexWrap="wrap"
        useFlexGap
        role="group"
        aria-label={t("prices.hours.order")}
        sx={{ mb: { xs: 1, md: 2 } }}
      >
        <TextTab selected={order === ORDER.HOUR} onClick={() => setOrder(ORDER.HOUR)}>
          {t("prices.hours.byHour")}
        </TextTab>
        <TextTab selected={order === ORDER.PRICE} onClick={() => setOrder(ORDER.PRICE)}>
          {t("prices.hours.cheapestFirst")}
        </TextTab>
      </Stack>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(3, minmax(0, 1fr))" },
          columnGap: 3,
          borderBottom: { xs: 1, md: 0 },
          borderColor: { xs: "divider" },
        }}
      >
        {groups.map(({ id, title, subtitle, rows, offset }) => {
          const open = isDesktop || (toggled[id] ?? id === openId);
          return (
            <Group
              key={id}
              title={title}
              subtitle={subtitle}
              header={columnHeader}
              open={open}
              onToggle={isDesktop ? null : () => setToggled((current) => ({ ...current, [id]: !open }))}
            >
              <Stack component="ul" spacing={0.25} sx={{ m: 0, p: 0 }}>
                {rows.map((row, index) => (
                  <HourRow
                    key={row.slot}
                    row={row}
                    units={units}
                    powerKw={powerKw}
                    average={average}
                    maxDeviation={maxDeviation}
                    style={style}
                    past={isToday && hourOf(row.datetime) < currentHour}
                    rank={order === ORDER.PRICE ? offset + index + 1 : null}
                  />
                ))}
              </Stack>
            </Group>
          );
        })}
      </Box>

      {/* Cómo leer la tabla, al final: arriba solo estorba a quien ya lo sabe. */}
      <Typography variant="body2" color="text.secondary" className="tabular" sx={{ mt: 2, maxWidth: "75ch", textWrap: "pretty" }}>
        {t(`prices.hours.${LEGENDS[style]}`, { mean: formatPriceWithUnits(average, units) })}{" "}
        {t("prices.hours.footnote", { kw: formatNumber(powerKw) })}
      </Typography>
    </Box>
  );
}

export default HourlyTable;
