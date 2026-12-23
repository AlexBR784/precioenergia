import { lazy, Suspense, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import dayjs from "dayjs";

import AppShell from "./layout/AppShell";
import { Box } from "@mui/material";
import PricesTab from "./features/prices/PricesTab";
import { useAdmin } from "./hooks/useAdmin";
import { useSection } from "./hooks/useSection";
import { t } from "./i18n";
import { UNITS } from "./features/prices/priceFormat";
import { useEnergyCost } from "./hooks/useEnergyCost";
import { useDailyBaseline } from "./hooks/useDailyBaseline";
import { useNow } from "./hooks/useNow";
import { useTomorrowPrices } from "./hooks/useTomorrowPrices";
import { useEnergyPrefs } from "./hooks/useEnergyPrefs";
import { useLiveTitle } from "./hooks/useLiveTitle";
import WhatsNew from "./guide/WhatsNew";

const UNITS_KEY = "precioenergia:units";

/*
 * Precios va en el bundle principal: es lo que ve casi todo el mundo al
 * entrar. El resto de secciones se descargan aparte, así que quien solo mira
 * el precio de hoy no se baja Factura ni Carburantes.
 */
const loadTips = () => import("./features/recommendations/RecommendationsTab");
const loadBill = () => import("./features/bill/BillTab");
const loadFuel = () => import("./features/fuel/FuelTab");
const RecommendationsTab = lazy(loadTips);
const BillTab = lazy(loadBill);
const FuelTab = lazy(loadFuel);
const MaintenancePage = lazy(() => import("./features/admin/MaintenancePage"));

/**
 * Con la página ya pintada y el navegador libre, se descargan las otras
 * secciones: cambiar de pestaña sigue siendo inmediato y el service worker
 * las guarda para abrir la app sin conexión.
 */
const prefetchSections = () => {
  const run = () => [loadTips, loadBill, loadFuel].forEach((load) => load().catch(() => {}));
  if ("requestIdleCallback" in window) window.requestIdleCallback(run, { timeout: 5000 });
  else window.setTimeout(run, 3000);
};

/** Mientras llega una sección que aún no se había descargado (al entrar por su enlace). */
const SectionFallback = () => <Box sx={{ minHeight: "70vh" }} aria-busy="true" />;

const readStoredUnits = () => {
  try {
    const stored = window.localStorage.getItem(UNITS_KEY);
    if (Object.values(UNITS).includes(stored)) return stored;
  } catch {
    // Sin localStorage (modo privado, permisos): valor por defecto.
  }
  return UNITS.KWH;
};

/** Los precios con impuestos: el mismo factor para todas las horas. */
const withFactor = (rows, factor) =>
  factor === 1 || !rows ? rows : rows.map((item) => ({ ...item, value: item.value * factor }));

function App() {
  // La sección va en la URL (`#/factura`): recargar, "atrás" y compartir funcionan.
  const { section: activeTab, navigate } = useSection();
  // El contenido cambia con un instante de retraso a propósito: la navegación
  // marca la sección nueva al momento y la sección, que pesa, se pinta después.
  const shownTab = useDeferredValue(activeTab);
  useEffect(prefetchSections, []);
  // Consumo importado en Factura: aquí para que no se pierda al cambiar de pestaña.
  const [usage, setUsage] = useState(null);

  // --- Precios ---
  const { energyCost, loading, timeoutFlag, noData, fetchEnergyCost } =
    useEnergyCost();
  // €/kWh por defecto: es la unidad de la factura de un particular (€/MWh es
  // la del mercado mayorista). La elección se recuerda entre visitas.
  const [units, setUnitsState] = useState(readStoredUnits);
  const setUnits = useCallback((value) => {
    setUnitsState(value);
    try {
      window.localStorage.setItem(UNITS_KEY, value);
    } catch {
      // Persistir es opcional; la unidad sigue viva en esta sesión.
    }
  }, []);
  const [selectedDate, setSelectedDate] = useState(() => dayjs().toDate());

  const handleDateChange = (value) => {
    if (!value?.isValid?.()) return;
    const date = value.toDate();
    setSelectedDate(date);
    fetchEnergyCost(date);
  };

  // Pasada la medianoche, quien estaba mirando "hoy" pasa al nuevo hoy (con
  // sus precios); quien había elegido otro día se queda en él.
  const now = useNow();
  const todayKey = dayjs(now).format("YYYY-MM-DD");
  const previousToday = useRef(todayKey);
  useEffect(() => {
    if (previousToday.current === todayKey) return;
    const wasViewingToday =
      dayjs(selectedDate).format("YYYY-MM-DD") === previousToday.current;
    previousToday.current = todayKey;
    if (wasViewingToday) handleDateChange(dayjs(now));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todayKey]);

  // --- Consejos ---
  // La referencia de "caro o barato" es una petición extra, así que solo se
  // pide cuando el usuario entra en la pestaña (igual que los intercambios).
  const [tipsLoaded, setTipsLoaded] = useState(false);

  useEffect(() => {
    if (activeTab === "tips" && !tipsLoaded) setTipsLoaded(true);
  }, [activeTab, tipsLoaded]);

  const {
    baseline: rawBaseline,
    sampleDays,
    loading: baselineLoading,
  } = useDailyBaseline(selectedDate, { enabled: tipsLoaded });

  // "Con impuestos": se multiplican los precios una sola vez aquí, y gráfica,
  // tablas, costes y comparaciones salen ya con lo que se paga de verdad. El
  // factor es el mismo para todas las horas, así que los "más barato/caro" y
  // los porcentajes no cambian.
  const { priceFactor: factor } = useEnergyPrefs();
  const shownCost = useMemo(() => withFactor(energyCost, factor), [energyCost, factor]);
  // Mirando hoy por la noche, las horas de mañana en cuanto se publican.
  const viewingToday = dayjs(selectedDate).isSame(now, "day");
  const tomorrow = useTomorrowPrices(viewingToday && (activeTab === "prices" || activeTab === "tips"), now);
  const shownTomorrow = useMemo(() => withFactor(tomorrow, factor), [tomorrow, factor]);
  const baseline = rawBaseline == null ? rawBaseline : rawBaseline * factor;

  // `#mantenimiento`: la página del admin sustituye a la sección; los enlaces de
  // la navegación cambian el hash y la cierran solos.
  const { open: maintenanceOpen } = useAdmin();
  const sectionLabel = maintenanceOpen ? "Mantenimiento" : t(`layout.tabs.${activeTab}`);

  // Título de la pestaña del navegador: la sección delante (salvo en Precios,
  // que ya lleva el precio de ahora).
  useLiveTitle(
    shownCost,
    viewingToday,
    now,
    maintenanceOpen || activeTab !== "prices" ? sectionLabel : null
  );

  // Al cambiar de sección (no al cargar): arriba del todo y el foco en <main>,
  // que lleva el nombre de la sección, para que se anuncie el cambio.
  const viewKey = maintenanceOpen ? "maintenance" : activeTab;
  const previousView = useRef(viewKey);
  useEffect(() => {
    if (previousView.current === viewKey) return;
    previousView.current = viewKey;
    window.scrollTo({ top: 0 });
    document.getElementById("contenido")?.focus({ preventScroll: true });
  }, [viewKey]);

  return (
    <AppShell section={maintenanceOpen ? null : activeTab} sectionLabel={sectionLabel}>
      <Suspense fallback={<SectionFallback />}>
        {maintenanceOpen && <MaintenancePage />}
        {!maintenanceOpen && <WhatsNew />}

        {!maintenanceOpen && shownTab === "prices" && (
          <PricesTab
            energyCost={shownCost}
            tomorrow={shownTomorrow}
            loading={loading}
            timeoutFlag={timeoutFlag}
            noData={noData}
            fetchEnergyCost={fetchEnergyCost}
            date={selectedDate}
            onDateChange={handleDateChange}
            units={units}
            onUnitsChange={setUnits}
            onNavigateToTips={() => navigate("tips")}
          />
        )}

        {!maintenanceOpen && shownTab === "tips" && (
          <RecommendationsTab
            energyCost={shownCost}
            tomorrow={shownTomorrow}
            loading={loading}
            timeoutFlag={timeoutFlag}
            noData={noData}
            fetchEnergyCost={fetchEnergyCost}
            date={selectedDate}
            onDateChange={handleDateChange}
            units={units}
            baseline={baseline}
            sampleDays={sampleDays}
            baselineLoading={baselineLoading}
            onOpenBill={() => navigate("bill")}
          />
        )}

        {!maintenanceOpen && shownTab === "bill" && <BillTab usage={usage} onUsage={setUsage} />}

        {/* Carga diferida sin flag: los datos se piden al montar la pestaña y
            useFuelPrices los cachea, así que volver a ella no los repite. */}
        {!maintenanceOpen && shownTab === "fuel" && <FuelTab energyCost={shownCost} />}
      </Suspense>
    </AppShell>
  );
}

export default App;
