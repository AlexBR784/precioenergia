/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Box } from "@mui/material";
import { useTheme } from "@mui/material/styles";

import { formatLiterPrice } from "./fuelFormat";
import { t } from "../../i18n";

/**
 * Mapa base del Instituto Geográfico Nacional: oficial, gratuito, sin clave y
 * con licencia CC BY 4.0. Solo recibe qué trozos del mapa se miran.
 */
const TILES =
  "https://www.ign.es/wmts/ign-base?service=WMTS&request=GetTile&version=1.0.0&layer=IGNBaseTodo&style=default&format=image/jpeg&tilematrixset=GoogleMapsCompatible&tilematrix={z}&tilerow={y}&tilecol={x}";
const ATTRIBUTION =
  '© <a href="https://www.ign.es/" target="_blank" rel="noopener noreferrer">Instituto Geográfico Nacional</a>, CC BY 4.0 scne.es';

/** Las que se tienen en cuenta para el encuadre inicial: las primeras de la lista. */
const FRAMED = 14;
const MAX_LABELS = 150;
/** Lo que ocupa un cartel, en píxeles, con un poco de aire. */
const LABEL = { width: 54, height: 34 };

/**
 * Qué gasolineras llevan el precio a la vista a este zoom. En una ciudad hay
 * cientos y se taparían: se colocan por orden (la elegida, la recomendada, las
 * habituales y luego la lista) y la que no cabe se queda en un punto. Al
 * acercar el mapa van saliendo más.
 */
const placeLabels = (map, zoom, stations, first, origin) => {
  const boxes = [];
  const free = (x, y) => boxes.every(([bx, by]) => Math.abs(bx - x) >= LABEL.width || Math.abs(by - y) >= LABEL.height);
  if (origin) {
    // El punto de partida, a la altura de donde quedaría un cartel encima.
    const { x, y } = map.project([origin.lat, origin.lon], zoom);
    boxes.push([x, y + LABEL.height / 2]);
  }
  const labelled = new Set();
  const byPriority = [...stations].sort((a, b) => Number(first.includes(b.id)) - Number(first.includes(a.id)));
  for (const station of byPriority) {
    if (labelled.size >= MAX_LABELS) break;
    const { x, y } = map.project([station.lat, station.lon], zoom);
    // La elegida y la recomendada se ven siempre.
    if (!free(x, y) && !first.slice(0, 2).includes(station.id)) continue;
    boxes.push([x, y]);
    labelled.add(station.id);
  }
  return labelled;
};

const mapSx = (theme) => {
  const { sign, text, secondary, background, primary, divider } = theme.palette;
  const dark = theme.palette.mode === "dark";
  return {
    height: "100%",
    width: "100%",
    borderRadius: "8px",
    // Los paneles de Leaflet llevan z-index propios: que no salgan de aquí.
    isolation: "isolate",
    // Doble selector: que gane a la hoja de estilos de Leaflet.
    "&.leaflet-container": { font: "inherit", bgcolor: "surfaceMuted" },
    // El mapa del IGN es muy colorido: apagado, los precios destacan.
    "& .leaflet-tile-pane": {
      filter: dark ? "invert(1) hue-rotate(180deg) saturate(0.35) brightness(1.15) contrast(0.8)" : "saturate(0.45)",
    },
    "&.leaflet-container .leaflet-control-attribution": {
      fontSize: "0.6875rem",
      bgcolor: background.paper,
      color: text.secondary,
      "& a": { color: "inherit" },
    },
    "&.leaflet-container .leaflet-bar": { border: `1px solid ${divider}`, boxShadow: "none" },
    "&.leaflet-container .leaflet-bar a": { width: 40, height: 40, lineHeight: "40px", bgcolor: background.paper, color: text.primary, borderColor: divider },
    "& .fuel-pin": {
      position: "absolute",
      transform: "translate(-50%, calc(-100% - 6px))",
      px: "7px",
      py: "3px",
      borderRadius: "5px",
      bgcolor: sign.bg,
      color: sign.text,
      border: `1px solid ${background.paper}`,
      fontSize: "0.8125rem",
      fontWeight: 700,
      lineHeight: 1.3,
      whiteSpace: "nowrap",
      fontVariantNumeric: "tabular-nums",
      cursor: "pointer",
      "&::after": {
        content: '""',
        position: "absolute",
        left: "50%",
        bottom: -5,
        ml: "-5px",
        borderLeft: "5px solid transparent",
        borderRight: "5px solid transparent",
        borderTop: `5px solid ${sign.bg}`,
      },
    },
    "& .fuel-pin.is-pick": { bgcolor: secondary.main, color: secondary.contrastText, "&::after": { borderTopColor: secondary.main } },
    "& .fuel-pin.is-selected": { outline: `3px solid ${primary.main}`, outlineOffset: "1px" },
    "& .leaflet-marker-icon:focus-visible": { outline: "none" },
    "& .leaflet-marker-icon:focus-visible .fuel-pin": { outline: `3px solid ${primary.main}`, outlineOffset: "1px" },
    "& .fuel-origin": {
      position: "absolute",
      transform: "translate(-50%, -50%)",
      width: 16,
      height: 16,
      borderRadius: "50%",
      bgcolor: theme.palette.info.main,
      border: `3px solid ${background.paper}`,
      boxShadow: `0 0 0 1px ${theme.palette.info.main}`,
    },
  };
};

const pin = (html) => L.divIcon({ className: "", html, iconSize: [0, 0] });

/**
 * Las gasolineras en el mapa, con el precio de las que caben (en el orden de la
 * lista) y un punto para las demás. Es otra forma de ver lo mismo: la
 * lista tiene todos los datos, también para teclado y lector de pantalla.
 */
export function StationMap({ stations, pickId, selectedId, favorites, origin, fitKey, onSelect }) {
  const theme = useTheme();
  const container = useRef(null);
  const map = useRef(null);
  const layer = useRef(null);
  const dots = useRef(null);
  const [zoom, setZoom] = useState(null);
  const select = useRef(onSelect);
  select.current = onSelect;

  useEffect(() => {
    const instance = L.map(container.current, {
      zoomControl: false,
      // La rueda desplaza la página hasta que se toca el mapa.
      scrollWheelZoom: false,
      fadeAnimation: false,
      zoomAnimation: false,
      markerZoomAnimation: false,
      preferCanvas: true,
      maxZoom: 18,
      minZoom: 6,
    });
    instance.attributionControl.setPrefix(false);
    L.control.zoom({ position: "topright", zoomInTitle: t("fuel.map.zoomIn"), zoomOutTitle: t("fuel.map.zoomOut") }).addTo(instance);
    L.tileLayer(TILES, { attribution: ATTRIBUTION, maxZoom: 18 }).addTo(instance);
    instance.on("focus click", () => instance.scrollWheelZoom.enable());
    instance.on("blur mouseout", () => instance.scrollWheelZoom.disable());
    instance.on("zoomend", () => setZoom(instance.getZoom()));
    instance.setView([40.2, -3.7], 6);
    layer.current = L.layerGroup().addTo(instance);
    // Margen al tocar: un punto de 5 px es pequeño para un dedo.
    dots.current = L.canvas({ tolerance: 8 });
    map.current = instance;

    const observer = new ResizeObserver(() => instance.invalidateSize({ animate: false }));
    observer.observe(container.current);
    return () => {
      observer.disconnect();
      // Los puntos antes que el mapa: si no, Leaflet pide repintarlos en un
      // lienzo que ya ha quitado y falla en el siguiente fotograma.
      layer.current.clearLayers();
      instance.remove();
      map.current = null;
    };
  }, []);

  // El encuadre solo cambia con la búsqueda, no cada vez que se toca algo.
  useEffect(() => {
    const points = stations
      .slice(0, FRAMED)
      .filter((station) => station.lat != null && station.lon != null)
      .map((station) => [station.lat, station.lon]);
    if (origin) points.push([origin.lat, origin.lon]);
    if (!points.length) return;
    map.current.fitBounds(L.latLngBounds(points), {
      paddingTopLeft: [40, 52],
      paddingBottomRight: [40, 32],
      maxZoom: 15,
      animate: false,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey]);

  // Marcadores: se rehacen al cambiar la lista, la selección o el zoom.
  useEffect(() => {
    if (zoom == null) return;
    const group = layer.current;
    group.clearLayers();
    const located = stations.filter((station) => station.lat != null && station.lon != null);
    const labels = placeLabels(map.current, zoom, located, [selectedId, pickId, ...favorites], origin);

    located.forEach((station, index) => {
      const point = [station.lat, station.lon];
      const onClick = (event) => {
        L.DomEvent.stopPropagation(event);
        select.current(station.id);
      };

      if (!labels.has(station.id)) {
        const closed = station.status?.state === "closed";
        L.circleMarker(point, {
          renderer: dots.current,
          radius: 5,
          weight: 1.5,
          // Hueco: cerrada ahora.
          color: closed ? theme.palette.text.secondary : theme.palette.background.paper,
          fillColor: closed ? theme.palette.background.paper : theme.palette.text.secondary,
          fillOpacity: 1,
        })
          .on("click", onClick)
          .addTo(group);
        return;
      }

      const price = formatLiterPrice(station.price);
      const classes = ["fuel-pin", station.id === pickId && "is-pick", station.id === selectedId && "is-selected"].filter(Boolean).join(" ");
      const marker = L.marker(point, {
        icon: pin(`<span class="${classes}">${price}</span>`),
        title: `${station.brand}, ${price} €/L`,
        zIndexOffset: station.id === selectedId ? 5000 : station.id === pickId ? 4000 : -index,
      })
        .on("click", onClick)
        .addTo(group);
      marker.getElement()?.setAttribute("aria-label", `${station.brand}, ${station.address}, ${price} €/L`);
    });

    if (origin) {
      L.marker([origin.lat, origin.lon], {
        icon: pin('<span class="fuel-origin"></span>'),
        title: t("fuel.map.you"),
        interactive: false,
        keyboard: false,
        zIndexOffset: 6000,
      }).addTo(group);
    }
  }, [stations, pickId, selectedId, favorites, origin, theme, zoom]);

  // Elegida en la lista y fuera de la vista: se centra.
  useEffect(() => {
    const station = stations.find(({ id }) => id === selectedId);
    if (!station || station.lat == null) return;
    const point = L.latLng(station.lat, station.lon);
    if (!map.current.getBounds().pad(-0.05).contains(point)) map.current.panTo(point, { animate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  return <Box ref={container} role="region" aria-label={t("fuel.map.aria")} sx={mapSx} />;
}

export default StationMap;
