"use client";

import React, { useState, useRef, useCallback } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import CalculatorTabs from "@/features/construction/CalculatorTabs";
import DubaiAreaList from "@/components/dubai/DubaiAreaList";
import { DUBAI_AREAS } from "@/data/dubaiAreas";
import ProCalculatorGate from "@/components/ui/ProCalculatorGate";
import { isProCalculator } from "@/config/calculatorTiers";
import { useUser } from "@/context/UserContext";
import { useGSAPTabSwitch } from "@/hooks/useGSAP";
import { useRegion } from "@/context/RegionContext";
import { USA_BUY_COFFEE_URL, USA_BUY_COFFEE_MIN_LABEL } from "@/config/support";
import { trackEvent } from "@/lib/analytics";

function CalculatorLoadingFallback() {
  return (
    <div className="min-h-[420px] flex flex-col items-center justify-center gap-3 rounded-2xl border border-gray-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 text-center">
      <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      <p className="text-xs font-bold text-gray-500 dark:text-zinc-400">
        Loading calculator...
      </p>
    </div>
  );
}

const loading = () => <CalculatorLoadingFallback />;

const ConstructionCalculator = dynamic(() => import("@/features/construction/ConstructionCalculator"), { loading });
const FlooringCalculator = dynamic(() => import("@/features/construction/FlooringCalculator"), { loading });
const PaintingCalculator = dynamic(() => import("@/features/construction/PaintingCalculator"), { loading });
const PlumbingCalculator = dynamic(() => import("@/features/construction/PlumbingCalculator"), { loading });
const ElectricalCalculator = dynamic(() => import("@/features/construction/ElectricalCalculator"), { loading });
const InteriorCalculator = dynamic(() => import("@/features/construction/InteriorCalculator"), { loading });
const DoorsWindowsCalculator = dynamic(() => import("@/features/construction/DoorsWindowsCalculator"), { loading });
const MaterialQuantityCalculator = dynamic(() => import("@/features/construction/MaterialQuantityCalculator"), { loading });
const IndiaEMICalculator = dynamic(() => import("@/features/construction/IndiaEMICalculator"), { loading });
const IndiaKitchenCalculator = dynamic(() => import("@/features/construction/IndiaKitchenCalculator"), { loading });
const IndiaBathroomCalculator = dynamic(() => import("@/features/construction/IndiaBathroomCalculator"), { loading });
const IndiaBorewellCalculator = dynamic(() => import("@/features/construction/IndiaBorewellCalculator"), { loading });
const IndiaSolarRooftopCalculator = dynamic(() => import("@/features/construction/IndiaSolarRooftopCalculator"), { loading });

const USAFramingCalculator = dynamic(() => import("@/features/construction/USAFramingCalculator"), { loading });
const USARoofingCalculator = dynamic(() => import("@/features/construction/USARoofingCalculator"), { loading });
const USAAccentWallCalculator = dynamic(() => import("@/features/construction/USAAccentWallCalculator"), { loading });
const USAFlooringCalculator = dynamic(() => import("@/features/construction/USAFlooringCalculator"), { loading });
const USAPlumbingCalculator = dynamic(() => import("@/features/construction/USAPlumbingCalculator"), { loading });
const USAElectricalCalculator = dynamic(() => import("@/features/construction/USAElectricalCalculator"), { loading });
const USARentVsBuyCalculator = dynamic(() => import("@/features/construction/USARentVsBuyCalculator"), { loading });
const USASalaryCalculator = dynamic(() => import("@/features/construction/USASalaryCalculator"), { loading });
const USAPropertyTaxCalculator = dynamic(() => import("@/features/construction/USAPropertyTaxCalculator"), { loading });
const USARemodelROICalculator = dynamic(() => import("@/features/construction/USARemodelROICalculator"), { loading });
const USAInteriorDesignCalculator = dynamic(() => import("@/features/construction/USAInteriorDesignCalculator"), { loading });
const USAGardenBedCalculator = dynamic(() => import("@/features/construction/USAGardenBedCalculator"), { loading });
const USAKitchenRemodelCalculator = dynamic(() => import("@/features/construction/USAKitchenRemodelCalculator"), { loading });
const USABathroomRemodelCalculator = dynamic(() => import("@/features/construction/USABathroomRemodelCalculator"), { loading });
const USAHomeAdditionCalculator = dynamic(() => import("@/features/construction/USAHomeAdditionCalculator"), { loading });
const USASwimmingPoolCalculator = dynamic(() => import("@/features/construction/USASwimmingPoolCalculator"), { loading });
const USAPickleballCalculator = dynamic(() => import("@/features/construction/USAPickleballCalculator"), { loading });
const USAOutdoorKitchenCalculator = dynamic(() => import("@/features/construction/USAOutdoorKitchenCalculator"), { loading });
const USABarndominiumCalculator = dynamic(() => import("@/features/construction/USABarndominiumCalculator"), { loading });

const DubaiPropertyCalculatorView = dynamic(() => import("@/components/dubai/DubaiPropertyCalculatorView"), { loading });

type CalculatorType =
  | "construction"
  | "india-emi"
  | "india-kitchen"
  | "india-bathroom"
  | "india-borewell"
  | "india-solar"
  | "interior"
  | "doors-windows"
  | "flooring"
  | "painting"
  | "plumbing"
  | "electrical"
  | "materials"
  | "usa-framing"
  | "usa-roofing"
  | "usa-accent-wall"
  | "usa-flooring"
  | "usa-plumbing"
  | "usa-electrical"
  | "usa-rent-vs-buy"
  | "usa-salary-calculator"
  | "usa-property-tax"
  | "usa-remodel-roi"
  | "usa-garden-bed"
  | "usa-interior-design"
  | "usa-kitchen-remodel"
  | "usa-bathroom-remodel"
  | "usa-home-addition"
  | "usa-swimming-pool"
  | "usa-pickleball-court"
  | "usa-outdoor-kitchen"
  | "usa-barndominium";

interface CalculatorFeatureProps {
  forceRegion?: "US" | "IN";
  forceCalculator?: CalculatorType;
  initialRegion?: "IN" | "US" | "AE";
}

export default function CalculatorFeature({
  forceRegion,
  forceCalculator,
  initialRegion,
}: CalculatorFeatureProps = {}) {
  const { hasPaid, planTier, role } = useUser();
  const isUserPaid = Boolean(hasPaid || role === "admin" || (planTier && planTier !== "free"));
  const { region, setRegion } = useRegion();
  const effectiveRegion = forceRegion || region || initialRegion || "IN";

  // Ensure initial state matches server rendering to prevent hydration mismatch
  const [activeCalculator, setActiveCalculator] = useState<CalculatorType>(
    forceCalculator ||
      (forceRegion === "US"
        ? "usa-framing"
        : initialRegion === "US"
        ? "usa-rent-vs-buy"
        : "construction")
  );

  const trackedInteractionsRef = useRef<Set<string>>(new Set());

  const trackFirstCalculatorInteraction = useCallback(
    (calcId: string) => {
      const key = `${effectiveRegion}:${calcId}`;
      if (trackedInteractionsRef.current.has(key)) return;
      trackedInteractionsRef.current.add(key);
      trackEvent("calculator_interacted", {
        calculator_id: calcId,
        region: effectiveRegion,
      });
    },
    [effectiveRegion]
  );

  // Sync with URL query parameter or localStorage safely on client mount
  React.useEffect(() => {
    if (forceCalculator) return;
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlCalc = params.get("calc") as CalculatorType;
      if (urlCalc) {
        setActiveCalculator(urlCalc);
        return;
      }
      const stored = localStorage.getItem("hde_active_calc") as CalculatorType;
      if (stored) {
        setActiveCalculator(stored);
      }
    }
  }, [forceCalculator]);

  // Listen for 1-click quick tool triggers from Hero
  React.useEffect(() => {
    if (forceCalculator || typeof window === "undefined") return;
    const handleHeroQuickSelect = (event: Event) => {
      const calcId = (event as CustomEvent<{ calcId?: CalculatorType }>).detail?.calcId;
      if (!calcId) return;
      setActiveCalculator(calcId);
      const url = new URL(window.location.href);
      url.searchParams.set("calc", calcId);
      window.history.replaceState({}, "", `${url.pathname}${url.search}#tools`);
    };
    window.addEventListener("hde:select-calc", handleHeroQuickSelect);
    return () => window.removeEventListener("hde:select-calc", handleHeroQuickSelect);
  }, [forceCalculator]);

  // Force region switch based on props (e.g. from pSEO pages) or region state
  React.useEffect(() => {
    if (forceRegion && region !== forceRegion) {
      setRegion(forceRegion);
    }
    // Auto-switch default calculator tab if in US mode and active calculator is still India construction
    if (region === "US" && activeCalculator === "construction" && !forceCalculator) {
      setActiveCalculator("usa-rent-vs-buy");
    }
  }, [forceRegion, region, setRegion, activeCalculator, forceCalculator]);

  // Update active calculator if prop changes
  React.useEffect(() => {
    if (forceCalculator) {
      setActiveCalculator(forceCalculator);
    }
  }, [forceCalculator]);

  // Check URL params or localStorage for target calculator and auto-scroll
  React.useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlCalc = params.get("calc") as CalculatorType;
      const urlRegion = params.get("region") as "US" | "IN" | "AE";
      const storedCalc = localStorage.getItem("hde_active_calc") as CalculatorType;
      const target = urlCalc || storedCalc;

      if (urlRegion && (urlRegion === "US" || urlRegion === "IN" || urlRegion === "AE")) {
        setRegion(urlRegion);
        localStorage.setItem("hde_region", urlRegion);
      }

      if (target && !forceCalculator) {
        setActiveCalculator(target);
        if (target.startsWith("usa-")) {
          setRegion("US");
          localStorage.setItem("hde_region", "US");
        } else if (target === "india-emi" || !target.startsWith("usa-")) {
          if (!urlRegion && (region === "AE" || region === "US")) {
            setRegion("IN");
            localStorage.setItem("hde_region", "IN");
          }
        }
        localStorage.removeItem("hde_active_calc");
      }

      // Smooth scroll to the calculator tools section if calc is present in URL or hash is #tools
      if (urlCalc || window.location.hash === "#tools") {
        const scrollToTools = () => {
          const el = document.getElementById("tools");
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        };
        setTimeout(scrollToTools, 150);
        setTimeout(scrollToTools, 400);
      }
    }
  }, [forceCalculator, setRegion, region]);

  const renderCalculator = () => {
    // Gate locked/pro calculators for unpaid users with direct upgrade CTA
    if (!isUserPaid && isProCalculator(activeCalculator)) {
      return (
        <ProCalculatorGate
          calculatorId={activeCalculator}
          onSwitchToFree={() => setActiveCalculator(effectiveRegion === "US" ? "usa-framing" : "construction")}
        />
      );
    }

    switch (activeCalculator) {
      case "construction":
        return <ConstructionCalculator />;
      case "india-kitchen":
        return <IndiaKitchenCalculator />;
      case "india-bathroom":
        return <IndiaBathroomCalculator />;
      case "india-borewell":
        return <IndiaBorewellCalculator />;
      case "india-solar":
        return <IndiaSolarRooftopCalculator />;
      case "india-emi":
        return <IndiaEMICalculator />;
      case "usa-framing":
        return <USAFramingCalculator />;
      case "usa-roofing":
        return <USARoofingCalculator />;
      case "usa-accent-wall":
        return <USAAccentWallCalculator />;
      case "usa-flooring":
        return <USAFlooringCalculator />;
      case "usa-plumbing":
        return <USAPlumbingCalculator />;
      case "usa-electrical":
        return <USAElectricalCalculator />;
      case "usa-rent-vs-buy":
        return <USARentVsBuyCalculator />;
      case "usa-salary-calculator":
        return <USASalaryCalculator />;
      case "usa-property-tax":
        return <USAPropertyTaxCalculator />;
      case "usa-remodel-roi":
        return <USARemodelROICalculator />;
      case "usa-garden-bed":
        return <USAGardenBedCalculator />;
      case "usa-interior-design":
        return <USAInteriorDesignCalculator />;
      case "usa-kitchen-remodel":
        return <USAKitchenRemodelCalculator />;
      case "usa-bathroom-remodel":
        return <USABathroomRemodelCalculator />;
      case "usa-home-addition":
        return <USAHomeAdditionCalculator />;
      case "usa-swimming-pool":
        return <USASwimmingPoolCalculator />;
      case "usa-pickleball-court":
        return <USAPickleballCalculator />;
      case "usa-outdoor-kitchen":
        return <USAOutdoorKitchenCalculator />;
      case "usa-barndominium":
        return <USABarndominiumCalculator />;
      case "materials":
        return <MaterialQuantityCalculator />;
      case "interior":
        return <InteriorCalculator hasPaid={hasPaid} />;
      case "doors-windows":
        return <DoorsWindowsCalculator hasPaid={hasPaid} />;
      case "flooring":
        return <FlooringCalculator />;
      case "painting":
        return <PaintingCalculator />;
      case "plumbing":
        return <PlumbingCalculator />;
      case "electrical":
        return <ElectricalCalculator />;
      default:
        return effectiveRegion === "US" ? <USAFramingCalculator /> : <ConstructionCalculator />;
    }
  };

  const { panelRef } = useGSAPTabSwitch(activeCalculator);

  // Check if a specific India or USA calculator is pending to avoid accidental Dubai redirect
  let pendingCalc: string | null = null;
  if (typeof window !== "undefined") {
    const params = new URLSearchParams(window.location.search);
    pendingCalc = params.get("calc") || localStorage.getItem("hde_active_calc");
  }
  const isIndiaCalc = pendingCalc && !pendingCalc.startsWith("usa-");
  const isUsaCalc = pendingCalc && pendingCalc.startsWith("usa-");

  // If UAE is selected and no India or USA calculator was explicitly requested, render Dubai Property
  if (effectiveRegion === "AE" && !isIndiaCalc && !isUsaCalc) {
    return (
      <div
        className="container mx-auto px-4 py-6 max-w-7xl"
        id="tools"
        onChangeCapture={() => trackFirstCalculatorInteraction("dubai-property")}
        onClickCapture={() => trackFirstCalculatorInteraction("dubai-property")}
      >
        <DubaiPropertyCalculatorView />

        {/* Popular Dubai Areas Section with id="areas" */}
        <section id="areas" className="mt-16 pt-12 border-t border-gray-200 dark:border-zinc-800">
          <div className="text-center mb-8">
            <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary/10 px-3 py-1.5 rounded-full">
              🇦🇪 Neighborhood Intelligence
            </span>
            <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-zinc-100 mt-3 mb-2">
              Explore Dubai Property Areas
            </h2>
            <p className="text-gray-500 dark:text-zinc-400 text-sm max-w-2xl mx-auto">
              Compare average property prices, rental yields, and lifestyle across 15+ top freehold investment districts.
            </p>
          </div>
          <DubaiAreaList areas={DUBAI_AREAS} />

          {/* Essential 2026 Dubai Research Guides */}
          <div className="mt-10 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-2xl p-6 shadow-xs">
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-zinc-100 mb-3">
              2026 Dubai Property &amp; Investment Guides
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs sm:text-sm">
              <Link href="/blog/true-cost-of-buying-property-in-dubai-2026" className="p-3.5 rounded-xl bg-slate-50 hover:bg-amber-50/60 border border-slate-200/80 hover:border-[#c5a059] font-semibold text-slate-800 transition-colors no-underline">
                True Cost of Buying Property in Dubai (DLD &amp; Closing Fees) &rarr;
              </Link>
              <Link href="/blog/dubai-golden-visa-property-investment-rules-2026" className="p-3.5 rounded-xl bg-slate-50 hover:bg-amber-50/60 border border-slate-200/80 hover:border-[#c5a059] font-semibold text-slate-800 transition-colors no-underline">
                UAE 10-Year Golden Visa Property Rules (AED 2M Guide) &rarr;
              </Link>
              <Link href="/blog/best-dubai-areas-rental-yield-roi-2026" className="p-3.5 rounded-xl bg-slate-50 hover:bg-amber-50/60 border border-slate-200/80 hover:border-[#c5a059] font-semibold text-slate-800 transition-colors no-underline">
                Best Dubai Communities for Net Rental Yield &amp; ROI &rarr;
              </Link>
              <Link href="/blog/off-plan-vs-ready-property-dubai-2026" className="p-3.5 rounded-xl bg-slate-50 hover:bg-amber-50/60 border border-slate-200/80 hover:border-[#c5a059] font-semibold text-slate-800 transition-colors no-underline">
                Off-Plan vs. Ready Property in Dubai: Payment Plans &amp; Risk &rarr;
              </Link>
              <Link href="/blog/dubai-mortgage-eligibility-expat-non-resident-2026" className="p-3.5 rounded-xl bg-slate-50 hover:bg-amber-50/60 border border-slate-200/80 hover:border-[#c5a059] font-semibold text-slate-800 transition-colors no-underline">
                Dubai Mortgage Eligibility, LTV &amp; Rates for Expats &rarr;
              </Link>
              <Link href="/dubai-property/partners" className="p-3.5 rounded-xl bg-[#0f2042] hover:bg-[#1a3360] border border-[#c5a059]/40 font-semibold text-white transition-colors no-underline">
                Browse Verified RERA Partner Broker Directory &rarr;
              </Link>
            </div>
          </div>

          <div className="mt-8 text-center">
            <Link
              href="/dubai-property"
              className="inline-flex items-center gap-2 text-primary hover:text-primary-hover font-bold text-sm hover:underline"
            >
              <span>View Full Dubai Property Investment Guide &amp; Market Reports</span>
              <i className="fas fa-arrow-right text-xs"></i>
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl" id="tools">
      <CalculatorTabs
        activeCalculator={activeCalculator}
        setActiveCalculator={setActiveCalculator}
        hasPaid={hasPaid}
        initialRegion={effectiveRegion === "US" ? "US" : effectiveRegion === "AE" ? "AE" : "IN"}
      />

      <div
        ref={panelRef}
        className="mt-8 min-h-[600px]"
        onChangeCapture={() => trackFirstCalculatorInteraction(activeCalculator)}
      >
        {renderCalculator()}
      </div>

      {/* Subtle optional tip link (USA only, after value is delivered) */}
      {effectiveRegion === "US" && (
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3 px-4 py-2.5 rounded-xl bg-amber-50/70 dark:bg-zinc-900 border border-amber-200/80 dark:border-zinc-800 text-xs text-slate-600 dark:text-zinc-400">
          <span>
            Saved you time? Help keep our 19 US calculators free.
          </span>
          <a
            href={USA_BUY_COFFEE_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              trackEvent("buy_coffee_clicked", {
                source: "calculator_footer",
                calculator_id: activeCalculator,
                region: "US",
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white dark:bg-zinc-800 hover:bg-amber-100 dark:hover:bg-zinc-700 text-amber-900 dark:text-amber-300 border border-amber-300/80 dark:border-amber-700/50 font-bold transition-colors no-underline whitespace-nowrap"
          >
            <i className="fas fa-mug-hot text-[11px] text-amber-700 dark:text-amber-400" aria-hidden="true"></i>
            <span>Buy us a coffee ({USA_BUY_COFFEE_MIN_LABEL})</span>
          </a>
        </div>
      )}

      {/* USA Hub Directory & 2026 Homeowner Guides (SEO Internal Link Architecture) */}
      {effectiveRegion === "US" && (
        <section className="mt-14 pt-12 border-t border-gray-200 dark:border-zinc-800 space-y-10">
          <div className="text-center max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary/10 px-3 py-1.5 rounded-full">
              🇺🇸 Localized 2026 Housing &amp; Remodel Data
            </span>
            <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-zinc-100 mt-3 mb-2">
              Explore USA State Hubs &amp; City Calculators
            </h2>
            <p className="text-gray-600 dark:text-zinc-400 text-sm">
              Jump directly to state-specific tax, affordability, barndominium, flooring, and remodel estimators—all 100% free to calculate.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link
              href="/flooring-visualizer"
              className="p-5 rounded-2xl bg-gradient-to-br from-[#0f2042] to-[#1a3360] text-white border border-[#c5a059]/40 shadow-sm hover:shadow-md transition-all no-underline group"
            >
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#c5a059] block mb-1">
                Interactive Tool
              </span>
              <h3 className="text-base font-extrabold text-white group-hover:text-amber-200 transition-colors">
                3D Flooring Visualizer &rarr;
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                Preview Hardwood, LVP, Tile &amp; Carpet in Living Rooms and Kitchens.
              </p>
            </Link>

            <Link
              href="/real-estate/texas"
              className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 hover:border-[#c5a059] shadow-xs hover:shadow-md transition-all no-underline group"
            >
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                19 Cities
              </span>
              <h3 className="text-base font-extrabold text-[#0f2042] dark:text-zinc-100 group-hover:text-primary transition-colors">
                Texas Calculators Hub &rarr;
              </h3>
              <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1">
                Austin, Dallas, Houston, Plano, Frisco, San Antonio &amp; more.
              </p>
            </Link>

            <Link
              href="/real-estate/florida"
              className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 hover:border-[#c5a059] shadow-xs hover:shadow-md transition-all no-underline group"
            >
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                4 Major Metros
              </span>
              <h3 className="text-base font-extrabold text-[#0f2042] dark:text-zinc-100 group-hover:text-primary transition-colors">
                Florida Calculators Hub &rarr;
              </h3>
              <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1">
                Miami, Orlando, Tampa &amp; Jacksonville pools, taxes &amp; remodels.
              </p>
            </Link>

            <Link
              href="/real-estate/california"
              className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 hover:border-[#c5a059] shadow-xs hover:shadow-md transition-all no-underline group"
            >
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                3 Major Metros
              </span>
              <h3 className="text-base font-extrabold text-[#0f2042] dark:text-zinc-100 group-hover:text-primary transition-colors">
                California Calculators Hub &rarr;
              </h3>
              <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1">
                Los Angeles, San Diego &amp; San Francisco Prop 13 &amp; ADUs.
              </p>
            </Link>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-zinc-100">
                2026 USA Cost Guides &amp; Popular City Tools
              </h3>
              <Link
                href="/real-estate"
                className="text-xs font-bold text-primary hover:underline"
              >
                View All 400+ City Calculators &rarr;
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs sm:text-sm">
              <Link href="/blog/rent-vs-buy-a-house-in-2026" className="p-3.5 rounded-xl bg-slate-50 hover:bg-amber-50/60 border border-slate-200/80 hover:border-[#c5a059] font-semibold text-slate-800 transition-colors no-underline">
                Rent vs. Buy a House in 2026: Break-Even Analysis &rarr;
              </Link>
              <Link href="/blog/how-much-salary-do-you-need-to-buy-a-house-in-2026" className="p-3.5 rounded-xl bg-slate-50 hover:bg-amber-50/60 border border-slate-200/80 hover:border-[#c5a059] font-semibold text-slate-800 transition-colors no-underline">
                Salary Needed to Buy a House in 2026 (28/36 Rule) &rarr;
              </Link>
              <Link href="/blog/barndominium-cost-per-square-foot-guide-2026" className="p-3.5 rounded-xl bg-slate-50 hover:bg-amber-50/60 border border-slate-200/80 hover:border-[#c5a059] font-semibold text-slate-800 transition-colors no-underline">
                Barndominium Cost Per Sq.Ft Guide (2026) &rarr;
              </Link>
              <Link href="/blog/kitchen-renovation-costs-guide" className="p-3.5 rounded-xl bg-slate-50 hover:bg-amber-50/60 border border-slate-200/80 hover:border-[#c5a059] font-semibold text-slate-800 transition-colors no-underline">
                Kitchen Renovation Cost Breakdown (US Guide) &rarr;
              </Link>
              <Link href="/blog/bathroom-remodel-cost-breakdown-2026" className="p-3.5 rounded-xl bg-slate-50 hover:bg-amber-50/60 border border-slate-200/80 hover:border-[#c5a059] font-semibold text-slate-800 transition-colors no-underline">
                Bathroom Remodel Costs &amp; Labor Breakdown (2026) &rarr;
              </Link>
              <Link href="/blog/roofing-shingles-cost-calculator-estimator" className="p-3.5 rounded-xl bg-slate-50 hover:bg-amber-50/60 border border-slate-200/80 hover:border-[#c5a059] font-semibold text-slate-800 transition-colors no-underline">
                Roofing &amp; Shingles Replacement Cost Guide &rarr;
              </Link>
              <Link href="/blog/home-addition-contractors-cost" className="p-3.5 rounded-xl bg-slate-50 hover:bg-amber-50/60 border border-slate-200/80 hover:border-[#c5a059] font-semibold text-slate-800 transition-colors no-underline">
                Home Addition &amp; Expansion Cost Estimates &rarr;
              </Link>
              <Link href="/blog/swimming-pool-construction-costs" className="p-3.5 rounded-xl bg-slate-50 hover:bg-amber-50/60 border border-slate-200/80 hover:border-[#c5a059] font-semibold text-slate-800 transition-colors no-underline">
                Swimming Pool Construction Cost Guide (Gunite &amp; Fiberglass) &rarr;
              </Link>
              <Link href="/blog/home-depot-carpet-installation-cost-vs-local" className="p-3.5 rounded-xl bg-slate-50 hover:bg-amber-50/60 border border-slate-200/80 hover:border-[#c5a059] font-semibold text-slate-800 transition-colors no-underline">
                Home Depot Carpet Install vs. Local Contractors &rarr;
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
