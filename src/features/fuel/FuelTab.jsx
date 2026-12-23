/* eslint-disable react/prop-types */
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Box, Button, Stack, Typography, useMediaQuery } from "@mui/material";

import Hint from "../../guide/Hint";
import { EmptyState, ErrorState } from "../../components/StateViews";
import { useFuelPrefs, RADIUS_OPTIONS } from "../../hooks/useFuelPrefs";
import { useFuelPrices } from "../../hooks/useFuelPrices";
import { useFuelTrend } from "../../hooks/useFuelTrend";
import { useGeolocation, useGeolocationGranted } from "../../hooks/useGeolocation";
import { useNow } from "../../hooks/useNow";
import {
  FUELS,
  SORTS,
  VIEWS,
  applyDiscount,
  computeStats,
  isStale,
  priceStations,
  recommend,
  sortStations,
  summarizeTrend,
  withCosts,
} from "./fuelData";
import { formatUpdated } from "./fuelFormat";
import { findTown, loadPlaces, provincesAround } from "./places";
import { provinceName } from "./provinces";
import BestPick from "./BestPick";
import CarDialog from "./CarDialog";
import FuelControls from "./FuelControls";
import FuelSkeleton from "./FuelSkeleton";
import FuelTrend from "./FuelTrend";
import FuelWelcome from "./FuelWelcome";
import MyStations from "./MyStations";
import { PlaceDialog } from "./PlacePicker";
import { StationList, StationToolbar } from "./StationList";
import StationRow from "./StationRow";
import TripCost from "./TripCost";
import { upcomingTravelPeak } from "../../utils/holidays";
import { t } from "../../i18n";

const StationMap = lazy(() => import("./StationMap"));

const PAGE_SIZE = 10;

const sortedUnique = (values) => [...new Set(values)].sort((a, b) => a.localeCompare(b, "es"));

/** Índice de lugares: `undefined` mientras carga y `null` si no se ha podido. */
const usePlaces = () => {
  const [places, setPlaces] = useState(undefined);
  useEffect(() => {
    let active = true;
    loadPlaces()
      .then((loaded) => active && setPlaces(loaded))
      .catch(() => active && setPlaces(null));
    return () => {
      active = false;
    };
  }, []);
  return places;
};

/**
 * Carburantes: a qué gasolinera ir desde donde está el usuario.
 *
 * La primera vez se pregunta dónde reposta y con qué combustible; desde
 * entonces se entra directo a la respuesta (la que más compensa contando el
 * viaje), con la lista y el mapa debajo. Los datos y el estado de red viven en
 * `useFuelPrices` (con caché, porque la pestaña se desmonta al cambiar de
 * sección) y los cálculos en `fuelData.js`; aquí se orquesta y se pinta.
 */
export function FuelTab({ energyCost }) {
  const { prefs, updatePrefs } = useFuelPrefs();
  const { place, fuel, liters, consumption, radiusKm, discount, favorites } = prefs;
  const { status: geoStatus, position, request: requestLocation } = useGeolocation();
  const geoGranted = useGeolocationGranted();
  const places = usePlaces();
  const now = useNow();
  const isDesktop = useMediaQuery((theme) => theme.breakpoints.up("md"), { noSsr: true });
  // Con sitio al lado de los botones, la pista no tapa la recomendada.
  const isWide = useMediaQuery((theme) => theme.breakpoints.up("lg"), { noSsr: true });

  const [dialog, setDialog] = useState(null);
  const [carButton, setCarButton] = useState(null);
  const trendHeading = useRef(null);

  // De esta visita: no merece la pena recordarlo.
  const [brand, setBrand] = useState("");
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [sort, setSort] = useState(SORTS.VALUE);
  const [view, setView] = useState(VIEWS.LIST);
  const [shown, setShown] = useState(PAGE_SIZE);
  const [selectedId, setSelectedId] = useState(null);

  // --- Dónde ---------------------------------------------------------------
  const isGps = place?.type === "gps";
  const isArea = place?.type === "province";

  // Quien ya dio permiso entra directo; si no, se espera a que lo pida (el
  // navegador preguntaría de golpe).
  useEffect(() => {
    if (isGps && geoStatus === "idle" && geoGranted) requestLocation();
  }, [isGps, geoStatus, geoGranted, requestLocation]);

  // Un municipio guardado con la versión anterior solo tiene el id.
  const unresolved = place?.type === "town" && place.lat == null;
  useEffect(() => {
    if (!unresolved || places === undefined) return;
    updatePrefs({
      place: findTown(places, place.id) ?? { type: "province", id: place.provinceId, provinceId: place.provinceId },
    });
  }, [unresolved, places, place, updatePrefs]);

  const origin = useMemo(() => {
    if (isGps) return position;
    return place?.lat != null ? { lat: place.lat, lon: place.lon } : null;
  }, [isGps, position, place]);

  const provinceIds = useMemo(() => {
    if (isArea) return [place.id];
    return origin && places !== undefined ? provincesAround(places, origin, radiusKm) : [];
  }, [isArea, place, origin, places, radiusKm]);

  const pickPlace = (next) => {
    updatePrefs({ place: next });
    setBrand("");
    setDialog(null);
  };
  const pickGps = () => {
    updatePrefs({ place: { type: "gps" } });
    requestLocation();
    setDialog(null);
  };

  const { stations, updatedAt, loading, error, reload } = useFuelPrices(provinceIds);

  // --- Gasolineras ---------------------------------------------------------
  const priced = useMemo(
    () => withCosts(applyDiscount(priceStations(stations, fuel, origin), discount), { liters, consumption, now }),
    [stations, fuel, origin, discount, liters, consumption, now]
  );
  const scoped = useMemo(
    () => (isArea ? priced : priced.filter((station) => station.distanceKm != null && station.distanceKm <= radiusKm)),
    [priced, isArea, radiusKm]
  );

  const brands = useMemo(() => sortedUnique(scoped.map((station) => station.brand)), [scoped]);
  const stats = useMemo(() => computeStats(scoped), [scoped]);
  const best = useMemo(
    () => (stats ? recommend(scoped, { favorites, liters, average: stats.average, exact: isGps }) : null),
    [scoped, stats, favorites, liters, isGps]
  );

  const visible = useMemo(() => {
    const filtered = scoped.filter(
      (station) =>
        (!brand || station.brand === brand) &&
        // Un horario que no se entiende no descarta la gasolinera.
        (!onlyOpen || station.status?.state !== "closed")
    );
    return sortStations(filtered, isArea ? SORTS.PRICE : sort);
  }, [scoped, brand, onlyOpen, isArea, sort]);

  const mine = useMemo(
    () => sortStations(scoped.filter((station) => favorites.includes(station.id)), SORTS.VALUE),
    [scoped, favorites]
  );
  const toggleFavorite = (id) =>
    updatePrefs({
      favorites: favorites.includes(id) ? favorites.filter((favorite) => favorite !== id) : [...favorites, id],
    });

  /** Desde la lista o el mapa: la fila se abre y se trae a la vista si no cabe. */
  const selectStation = (id) => {
    setSelectedId(id);
    window.requestAnimationFrame(() =>
      document.querySelector(`#stations-list ol [data-station="${id}"]`)?.scrollIntoView({ block: "nearest" })
    );
  };

  // Otra búsqueda: la lista vuelve al principio y el mapa se vuelve a encuadrar.
  const placeKey = place ? [place.type, place.id, origin?.lat, origin?.lon].join() : "";
  const searchKey = [placeKey, fuel, radiusKm, brand, onlyOpen, sort].join("|");
  useEffect(() => {
    setShown(PAGE_SIZE);
    setSelectedId(null);
  }, [searchKey]);

  // La siguiente distancia que ofrecer. Si aquí no hay ninguna, se salta directa
  // a la que sí tiene, en vez de hacer probar de una en una.
  const nextRadius = useMemo(() => {
    if (isArea) return null;
    const nearestKm = scoped.length ? 0 : Math.min(...priced.map((station) => station.distanceKm ?? Infinity));
    const wider = RADIUS_OPTIONS.filter((km) => km > radiusKm);
    return wider.find((km) => km >= nearestKm) ?? wider[wider.length - 1] ?? null;
  }, [isArea, scoped, priced, radiusKm]);

  // --- Tendencia -----------------------------------------------------------
  // Va por provincia (así viene el histórico): la del sitio elegido. Su punto
  // de hoy es la media de toda esa provincia.
  const trendProvinceId = provinceIds[0] ?? null;
  const { points } = useFuelTrend(trendProvinceId, FUELS[fuel].productId);
  const trend = useMemo(() => {
    const today = computeStats(priceStations(stations.filter((s) => s.provinceId === trendProvinceId), fuel))?.average;
    if (!points?.length || today == null) return null;
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    return summarizeTrend([...points, { date, average: today }]);
  }, [stations, trendProvinceId, fuel, points]);

  // Aunque estén bajando, no se aconseja esperar justo antes de un puente.
  const peak = upcomingTravelPeak();
  const advice = trend?.direction === "down" && peak ? "downPeak" : trend?.direction;

  const seeTrend = () => {
    trendHeading.current?.scrollIntoView({ block: "start" });
    trendHeading.current?.focus({ preventScroll: true });
  };

  // --- Pantalla ------------------------------------------------------------
  const picker = { places, geoStatus, onPick: pickPlace, onUseLocation: pickGps };
  const carDialog = (
    <CarDialog open={dialog === "car"} onClose={() => setDialog(null)} prefs={prefs} onPrefsChange={updatePrefs} brands={brands} />
  );

  const willLocate = geoStatus === "loading" || (geoStatus === "idle" && geoGranted !== false);
  if (!place || (isGps && !position && !willLocate)) {
    return (
      <>
        <FuelWelcome {...picker} fuel={fuel} onFuelChange={(next) => updatePrefs({ fuel: next })} onOtherFuel={() => setDialog("car")} />
        {carDialog}
      </>
    );
  }

  const locating = isGps && !position;
  const selected = visible.find((station) => station.id === selectedId);
  const selectedInRows = visible.slice(0, shown).some((station) => station.id === selectedId);

  const map = (height) => (
    <Box sx={{ height }}>
      <Suspense fallback={<Box role="status" aria-label={t("fuel.map.loading")} sx={{ height: "100%", borderRadius: "8px", bgcolor: "surfaceMuted" }} />}>
        <StationMap
          stations={visible}
          pickId={best?.pick.id}
          selectedId={selectedId}
          favorites={favorites}
          origin={origin}
          fitKey={`${searchKey}|${visible.length > 0}`}
          onSelect={selectStation}
        />
      </Suspense>
    </Box>
  );

  // La elegida en el mapa cuando no se ve en la lista.
  const selectedCard = selected && (
    <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, mt: 1.5 }}>
      <StationRow station={selected} fuel={fuel} liters={liters} expanded onToggle={() => setSelectedId(null)} favorite={favorites.includes(selected.id)} onToggleFavorite={toggleFavorite} />
    </Box>
  );

  let body;
  if (error) {
    body = <ErrorState title={t("fuel.tab.errorTitle")} description={t("fuel.tab.errorBody")} onRetry={reload} />;
  } else if (locating || loading || !provinceIds.length) {
    body = <FuelSkeleton message={locating ? t("fuel.place.locating") : `${t("fuel.loading")}…`} />;
  } else if (!best) {
    body = (
      <EmptyState
        title={t("fuel.tab.emptyTitle", { fuel: FUELS[fuel].label })}
        description={isArea ? t("fuel.tab.emptyArea") : t("fuel.tab.emptyNearby", { km: radiusKm })}
        action={
          nextRadius && (
            <Button variant="contained" onClick={() => updatePrefs({ radiusKm: nextRadius })} sx={{ minHeight: 44 }}>
              {t("fuel.tab.widen", { km: nextRadius })}
            </Button>
          )
        }
      />
    );
  } else {
    body = (
      <>
        <Box sx={{ display: "grid", columnGap: 5, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 7fr) minmax(0, 5fr)" } }}>
          <Stack spacing={4} sx={{ minWidth: 0 }}>
            <BestPick
              pick={best.pick}
              versus={best.versus}
              fuelLabel={FUELS[fuel].label}
              liters={liters}
              favorite={favorites.includes(best.pick.id)}
              onToggleFavorite={toggleFavorite}
              advice={advice}
              onSeeTrend={seeTrend}
              onSetPlace={() => setDialog("place")}
            />

            <MyStations stations={mine} hiddenCount={favorites.length - mine.length} fuel={fuel} liters={liters} nearby={!isArea} onToggleFavorite={toggleFavorite} />

            <Box component="section" id="stations-list" aria-labelledby="stations-heading" sx={{ pt: 3, borderTop: 1, borderColor: "divider" }}>
              <StationToolbar
                place={place}
                radiusKm={radiusKm}
                onRadiusChange={(km) => updatePrefs({ radiusKm: km })}
                view={view}
                onViewChange={setView}
                sort={sort}
                onSortChange={setSort}
                onlyOpen={onlyOpen}
                onOnlyOpenChange={setOnlyOpen}
                brands={brands}
                brand={brand}
                onBrandChange={setBrand}
              />
              {!visible.length ? (
                <EmptyState
                  title={t("fuel.tab.emptyFilters")}
                  action={
                    <Button
                      variant="contained"
                      onClick={() => {
                        setBrand("");
                        setOnlyOpen(false);
                      }}
                      sx={{ minHeight: 44 }}
                    >
                      {t("fuel.tab.clearFilters")}
                    </Button>
                  }
                />
              ) : !isDesktop && view === VIEWS.MAP ? (
                <>
                  {map("min(60vh, 460px)")}
                  {selectedCard ?? (
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                      {t("fuel.map.hint")}
                    </Typography>
                  )}
                </>
              ) : (
                <StationList
                  stations={visible}
                  shown={shown}
                  onShowMore={() => setShown((count) => count + PAGE_SIZE)}
                  nearby={!isArea}
                  exact={isGps}
                  favorites={favorites}
                  nextRadius={nextRadius}
                  onWiden={() => updatePrefs({ radiusKm: nextRadius })}
                  fuel={fuel}
                  liters={liters}
                  expandedId={selectedId}
                  onToggle={(id) => (id === selectedId ? setSelectedId(null) : selectStation(id))}
                  onToggleFavorite={toggleFavorite}
                />
              )}
            </Box>
          </Stack>

          {isDesktop && (
            <Box sx={{ minWidth: 0 }}>
              <Box sx={{ position: "sticky", top: 88 }}>
                {map(selected && !selectedInRows ? "calc(100vh - 420px)" : "calc(100vh - 120px)")}
                {!selectedInRows && selectedCard}
              </Box>
            </Box>
          )}
        </Box>

        <Box
          sx={{
            display: "grid",
            columnGap: 5,
            rowGap: 4,
            pt: 3,
            borderTop: 1,
            borderColor: "divider",
            gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" },
          }}
        >
          <FuelTrend
            trend={trend}
            advice={advice}
            peak={peak}
            provinceId={trendProvinceId}
            provinceLabel={provinceName(trendProvinceId)}
            productId={FUELS[fuel].productId}
            liters={liters}
            headingRef={trendHeading}
          />
          <TripCost pick={best.pick} average={stats.average} consumption={consumption} tripKm={prefs.tripKm} onPrefsChange={updatePrefs} energyCost={energyCost} />
        </Box>
      </>
    );
  }

  return (
    <Stack spacing={{ xs: 3, md: 4 }}>
      <FuelControls
        place={place}
        radiusKm={radiusKm}
        fuel={fuel}
        liters={liters}
        onPlaceClick={() => setDialog("place")}
        onCarClick={() => setDialog("car")}
        carRef={setCarButton}
      />

      {/* Precios que no son de ahora (copia guardada mientras el Ministerio no
          responde): se dice arriba y claro, no solo en la fecha del pie. */}
      {best && !loading && !error && isStale(updatedAt, now) && (
        <Alert
          severity="warning"
          action={
            <Button color="inherit" size="small" onClick={reload}>
              {t("common.actions.retry")}
            </Button>
          }
        >
          {t("fuel.tab.stale", { updated: formatUpdated(updatedAt) })}
        </Alert>
      )}

      {body}

      <Typography variant="caption" color="text.secondary">
        {t("fuel.tab.source", { updated: updatedAt ? formatUpdated(updatedAt) : null })}
      </Typography>

      <Hint id="discount" anchor={carButton} enabled={Boolean(best) && !loading && !discount && !dialog} placement={isWide ? "right-start" : "bottom-start"} />
      <PlaceDialog open={dialog === "place"} onClose={() => setDialog(null)} {...picker} />
      {carDialog}
    </Stack>
  );
}

export default FuelTab;
