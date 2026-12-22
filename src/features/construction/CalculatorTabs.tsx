"use client";
import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useUser } from "../../context/UserContext";
import { useRegion } from "../../context/RegionContext";
import { trackEvent } from "../../lib/analytics";

type CalculatorType = "construction" | "india-emi" | "india-kitchen" | "india-bathroom" | "india-borewell" | "india-solar" | "interior" | "doors-windows" | "flooring" | "painting" | "plumbing" | "electrical" | "materials" | "usa-framing" | "usa-roofing" | "usa-accent-wall" | "usa-flooring" | "usa-plumbing" | "usa-electrical" | "usa-rent-vs-buy" | "usa-salary-calculator" | "usa-property-tax" | "usa-remodel-roi" | "usa-garden-bed" | "usa-interior-design" | "usa-kitchen-remodel" | "usa-bathroom-remodel" | "usa-home-addition" | "usa-swimming-pool" | "usa-pickleball-court" | "usa-outdoor-kitchen" | "usa-barndominium";

interface CalculatorTabsProps {
  activeCalculator: CalculatorType;
  setActiveCalculator: (calculator: CalculatorType) => void;
  hasPaid: boolean;
  initialRegion?: "IN" | "US" | "AE";
}

interface TabItem {
  id: CalculatorType;
  name: string;
  icon: string;
  reqTier: number;
  category: string;
  tagline?: string;
}

interface CategoryItem {
  id: string;
  name: string;
  icon: string;
  isPro?: boolean;
}

const INDIA_CATEGORIES: CategoryItem[] = [
  { id: "all", name: "All Tools", icon: "fas fa-th-large" },
  { id: "civil", name: "🏗️ Civil Construction & Core Trades", icon: "fas fa-hard-hat" },
  { id: "interiors", name: "🛋️ Interiors & Renovation", icon: "fas fa-couch", isPro: true },
  { id: "finance", name: "💰 Finance & Planning", icon: "fas fa-coins" },
];

const INDIA_CALCULATORS: TabItem[] = [
  // 🏗️ Civil Construction & Core Trades (Full New House Construction - 100% FREE FOR ALL)
  { id: "construction",    name: "Civil Construction",  icon: "fas fa-home",        reqTier: 0, category: "civil", tagline: "7-Phase structural RCC build" },
  { id: "india-borewell",  name: "Borewell & Pump",     icon: "fas fa-faucet-drip", reqTier: 0, category: "civil", tagline: "6.5\" DTH rig, casing & motor" },
  { id: "materials",       name: "Materials BOQ",       icon: "fas fa-cubes",       reqTier: 1, category: "civil", tagline: "Detailed 7-phase structural BOQ" },
  { id: "plumbing",        name: "Plumbing & Sump",     icon: "fas fa-faucet",      reqTier: 0, category: "civil", tagline: "Whole-house water lines & motor" },
  { id: "electrical",      name: "Electrical & Conduit",icon: "fas fa-bolt",        reqTier: 0, category: "civil", tagline: "Concealed wiring points & board" },
  { id: "doors-windows",   name: "Doors & Windows",     icon: "fas fa-door-open",   reqTier: 0, category: "civil", tagline: "Teak, flush doors & UPVC frames" },

  // 🛋️ Interiors & Renovation (Specific Room Fit-Outs & Modernization - PRO SUITE)
  { id: "india-kitchen",   name: "Modular Kitchen",     icon: "fas fa-kitchen-set", reqTier: 1, category: "interiors", tagline: "IS:710 Marine ply, Rft & baskets" },
  { id: "india-bathroom",  name: "Bathroom Renovation", icon: "fas fa-bath",        reqTier: 1, category: "interiors", tagline: "Waterproofing, diverters & glass" },
  { id: "interior",        name: "Full Home Interiors", icon: "fas fa-couch",       reqTier: 1, category: "interiors", tagline: "Whole-flat woodwork & false ceiling" },
  { id: "flooring",        name: "Flooring & Tiling",   icon: "fas fa-layer-group", reqTier: 1, category: "interiors", tagline: "Vitrified, marble & granite" },
  { id: "painting",        name: "Painting & Putty",    icon: "fas fa-paint-roller",reqTier: 1, category: "interiors", tagline: "Interior emulsion & exterior apex" },

  // 💰 Finance & Planning
  { id: "india-solar",     name: "Rooftop Solar (DBT)", icon: "fas fa-solar-panel", reqTier: 0, category: "finance", tagline: "PM Surya Ghar ₹78k subsidy" },
  { id: "india-emi",       name: "Home Loan EMI",       icon: "fas fa-university",  reqTier: 0, category: "finance", tagline: "SBI/HDFC bank comparison & schedule" },
];

const USA_CATEGORIES: CategoryItem[] = [
  { id: "all", name: "All Tools", icon: "fas fa-th-large" },
  { id: "realty", name: "🏡 Realty & Finance", icon: "fas fa-house-chimney" },
  { id: "remodel", name: "✨ Remodeling & Luxury", icon: "fas fa-crown" },
  { id: "trades", name: "🔨 Trades & Exterior", icon: "fas fa-hammer" },
];

const USA_CALCULATORS: TabItem[] = [
  // 🏡 Realty & Finance (Top-of-funnel traffic magnets - 100% FREE)
  { id: "usa-barndominium",       name: "Barndominium & Barn",icon: "fas fa-warehouse",           reqTier: 0, category: "realty",  tagline: "Metal barn home & rural site prep" },
  { id: "usa-rent-vs-buy",        name: "Rent vs. Buy",       icon: "fas fa-balance-scale",        reqTier: 0, category: "realty",  tagline: "Break-even & equity comparison" },
  { id: "usa-salary-calculator", name: "Salary Needed",      icon: "fas fa-money-bill-wave",      reqTier: 0, category: "realty",  tagline: "28/36 DTI home affordability" },
  { id: "usa-property-tax",      name: "Property Tax",       icon: "fas fa-file-invoice-dollar",  reqTier: 0, category: "realty",  tagline: "County tax & monthly escrow" },
  { id: "usa-remodel-roi",       name: "Remodel ROI",        icon: "fas fa-chart-line",           reqTier: 0, category: "realty",  tagline: "Resale value & equity return" },

  // ✨ Remodeling & Luxury (Free to calculate; PDF/Cloud Save via Pro)
  { id: "usa-kitchen-remodel",   name: "Kitchen Remodel",    icon: "fas fa-utensils",             reqTier: 0, category: "remodel", tagline: "Cabinets, quartz & chef appliances" },
  { id: "usa-bathroom-remodel",  name: "Bathroom Remodel",   icon: "fas fa-bath",                 reqTier: 0, category: "remodel", tagline: "Walk-in shower, tile & vanity" },
  { id: "usa-interior-design",   name: "Interior Design",    icon: "fas fa-couch",                reqTier: 0, category: "remodel", tagline: "Whole-home luxury furniture & decor" },
  { id: "usa-home-addition",     name: "Home Addition",      icon: "fas fa-house-user",           reqTier: 0, category: "remodel", tagline: "Framing, foundation & exterior" },
  { id: "usa-roofing",           name: "Roofing & Shingles", icon: "fas fa-home",                 reqTier: 0, category: "remodel", tagline: "Architectural squares & underlayment" },
  { id: "usa-swimming-pool",     name: "Swimming Pool",      icon: "fas fa-swimming-pool",        reqTier: 0, category: "remodel", tagline: "Gunite shell, decking & heater" },
  { id: "usa-pickleball-court",  name: "Pickleball Court",   icon: "fas fa-table-tennis",         reqTier: 0, category: "remodel", tagline: "Post-tension pad & tournament turf" },
  { id: "usa-outdoor-kitchen",   name: "Outdoor Kitchen",    icon: "fas fa-fire-burner",          reqTier: 0, category: "remodel", tagline: "Masonry island, grill & utilities" },

  // 🔨 Trades & Exterior (Core construction & site trades - 100% FREE)
  { id: "usa-framing",           name: "Framing & Drywall",  icon: "fas fa-hammer",               reqTier: 0, category: "trades",  tagline: "Studs, plates & sheetrock takeoff" },
  { id: "usa-flooring",          name: "Flooring",           icon: "fas fa-layer-group",          reqTier: 0, category: "trades",  tagline: "Hardwood, LVP & tile takeoff" },
  { id: "usa-plumbing",          name: "Plumbing",           icon: "fas fa-bath",                reqTier: 0, category: "trades",  tagline: "PEX supply & drain lines" },
  { id: "usa-electrical",        name: "Electrical",         icon: "fas fa-bolt",                reqTier: 0, category: "trades",  tagline: "Wiring, panel & outlet trim" },
  { id: "usa-accent-wall",       name: "Accent Walls",       icon: "fas fa-border-all",           reqTier: 0, category: "trades",  tagline: "Board & batten woodwork spacing" },
  { id: "usa-garden-bed",        name: "Garden Bed & Soil",  icon: "fas fa-leaf",                 reqTier: 0, category: "trades",  tagline: "Topsoil, mulch & cubic yards" },
];

const CalculatorTabs: React.FC<CalculatorTabsProps> = ({ activeCalculator, setActiveCalculator, hasPaid, initialRegion }) => {
  const { region } = useRegion();
  const { planTier, role } = useUser();
  const isUserPaid = Boolean(hasPaid || role === 'admin' || (planTier && planTier !== 'free'));
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const effectiveRegion = region || initialRegion || "IN";
  const CALCULATORS = effectiveRegion === 'US' ? USA_CALCULATORS : INDIA_CALCULATORS;
  const CATEGORIES = effectiveRegion === 'US' ? USA_CATEGORIES : INDIA_CATEGORIES;

  // Reset category filter whenever region switches
  useEffect(() => {
    setSelectedCategory("all");
  }, [effectiveRegion]);

  useEffect(() => {
    // If we switched regions, ensure the active calculator is valid for this region
    const usaCalcs = [
      'usa-barndominium', 'usa-framing', 'usa-roofing', 'usa-accent-wall', 'usa-flooring', 'usa-plumbing',
      'usa-electrical', 'usa-rent-vs-buy', 'usa-salary-calculator', 'usa-property-tax',
      'usa-remodel-roi', 'usa-garden-bed', 'usa-interior-design', 'usa-kitchen-remodel',
      'usa-bathroom-remodel', 'usa-home-addition', 'usa-swimming-pool',
      'usa-pickleball-court', 'usa-outdoor-kitchen'
    ];
    
    // Do not override if URL explicitly requested this specific calculator
    if (typeof window !== 'undefined') {
      const urlCalc = new URLSearchParams(window.location.search).get('calc');
      if (urlCalc && urlCalc === activeCalculator) {
        return;
      }
    }

    if (effectiveRegion === 'US' && !usaCalcs.includes(activeCalculator)) {
      setActiveCalculator('usa-rent-vs-buy');
    } else if (effectiveRegion === 'IN' && usaCalcs.includes(activeCalculator)) {
      setActiveCalculator('construction');
    }
  }, [effectiveRegion, activeCalculator, setActiveCalculator]);

  const handleTabClick = (id: CalculatorType) => {
    setActiveCalculator(id);

    // If active calculator is selected outside the currently filtered category, align category filter
    const list = effectiveRegion === 'US' ? USA_CALCULATORS : INDIA_CALCULATORS;
    const found = list.find(c => c.id === id);
    if (found && selectedCategory !== 'all' && found.category !== selectedCategory) {
      setSelectedCategory(found.category);
    }

    trackEvent("calculator_tab_selected", {
      calculator_id: id,
      category: found?.category || selectedCategory,
      region: effectiveRegion,
      is_pro: Boolean(found && found.reqTier > 0 && !isUserPaid),
    });
  };

  const handleCategorySelect = (catId: string) => {
    setSelectedCategory(catId);
    trackEvent("calculator_category_selected", {
      category: catId,
      region: effectiveRegion,
    });
    if (catId !== 'all') {
      const inCat = CALCULATORS.filter(c => c.category === catId);
      if (inCat.length > 0 && !inCat.some(c => c.id === activeCalculator)) {
        const firstFree = inCat.find(c => c.reqTier === 0);
        const target = firstFree || inCat[0];
        setActiveCalculator(target.id as CalculatorType);
      }
    }
  };

  // Filtered calculators based on selected category
  const displayedCalculators = useMemo(() => {
    if (selectedCategory === 'all') {
      return CALCULATORS;
    }
    return CALCULATORS.filter(c => c.category === selectedCategory);
  }, [selectedCategory, CALCULATORS]);

  return (
    <div className="w-full pt-2 pb-4 space-y-4">
      {/* PRO / ACCOUNT STATUS BAR */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-3 px-4 py-3 bg-gradient-to-r from-[#0f2042]/5 via-[#c5a059]/10 to-transparent border border-[#c5a059]/30 dark:border-[#c5a059]/25 rounded-2xl shadow-xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3 text-xs text-gray-700 dark:text-zinc-300">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 relative shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="font-extrabold text-gray-900 dark:text-zinc-100">
              {effectiveRegion === 'US' ? 'All 19 USA Calculators Free' : 'Calculators 100% Free'}
            </span>
          </div>
          <span className="hidden sm:inline text-gray-300 dark:text-zinc-600">•</span>
          <div className="flex items-center gap-1.5 flex-wrap text-gray-600 dark:text-zinc-400 font-medium">
            <span className="font-bold text-[#0f2042] dark:text-[#c5a059]">Pro Optional:</span>
            <span className="bg-[#c5a059]/15 dark:bg-[#c5a059]/20 text-[#0f2042] dark:text-[#c5a059] border border-[#c5a059]/30 px-2 py-0.5 rounded-md text-[11px] font-bold">💾 Cloud Saves</span>
            <span className="bg-[#c5a059]/15 dark:bg-[#c5a059]/20 text-[#0f2042] dark:text-[#c5a059] border border-[#c5a059]/30 px-2 py-0.5 rounded-md text-[11px] font-bold">
              {effectiveRegion === 'US' ? '📄 Contractor PDF Exports' : '📄 Bank & Contractor PDFs'}
            </span>
            {effectiveRegion !== 'US' && (
              <span className="bg-[#c5a059]/15 dark:bg-[#c5a059]/20 text-[#0f2042] dark:text-[#c5a059] border border-[#c5a059]/30 px-2 py-0.5 rounded-md text-[11px] font-bold">🧱 7-Phase BOQ</span>
            )}
            <span className="bg-[#c5a059]/15 dark:bg-[#c5a059]/20 text-[#0f2042] dark:text-[#c5a059] border border-[#c5a059]/30 px-2 py-0.5 rounded-md text-[11px] font-bold">♾️ Lifetime Access</span>
          </div>
        </div>
        <div className="flex items-center gap-2.5 w-full md:w-auto justify-end">
          <Link
            href="/upgrade#compare"
            onClick={() => trackEvent("upgrade_cta_clicked", { source: "calculator_tabs_bar", cta: "compare_plans", region: effectiveRegion })}
            className="text-xs font-bold text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-zinc-200 underline whitespace-nowrap"
          >
            Compare Plans
          </Link>
          <Link
            href="/upgrade"
            onClick={() => trackEvent("upgrade_cta_clicked", { source: "calculator_tabs_bar", cta: isUserPaid ? "pro_active" : "go_pro", region: effectiveRegion })}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-[#c5a059] hover:bg-[#b38e47] text-white shadow-xs hover:shadow-md transition-all no-underline shrink-0 cursor-pointer border border-[#b38e47]/30"
          >
            <i className="fas fa-crown text-[10px] text-white"></i>
            <span>
              {isUserPaid ? "Pro Account Active" : "Go Pro"}
            </span>
          </Link>
        </div>
      </div>

      {/* CATEGORY FILTER PILLS (Removes redundancy & groups tools cleanly) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {CATEGORIES.map((cat) => {
          const isCatActive = selectedCategory === cat.id;
          const count = cat.id === 'all' 
            ? CALCULATORS.length 
            : CALCULATORS.filter(c => c.category === cat.id).length;

          return (
            <button
              key={cat.id}
              onClick={() => handleCategorySelect(cat.id)}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer ${
                isCatActive
                  ? 'bg-primary text-white dark:text-zinc-950 shadow-sm scale-[1.02]'
                  : 'bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 text-gray-600 dark:text-zinc-400 hover:border-primary/50'
              }`}
            >
              <span>{cat.name}</span>
              {cat.isPro && !isUserPaid ? (
                <span className={`text-[9px] px-1.5 py-0.5 rounded-md font-extrabold flex items-center gap-1 shrink-0 ${
                  isCatActive 
                    ? 'bg-white/20 text-white dark:text-zinc-950' 
                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/20'
                }`}>
                  <i className="fas fa-lock text-[8px]"></i>
                  <span>PRO</span>
                </span>
              ) : (cat.id !== 'all' && !cat.isPro) ? (
                <span className={`text-[9px] px-1.5 py-0.5 rounded-md font-black flex items-center gap-1 shrink-0 tracking-wider ${
                  isCatActive 
                    ? 'bg-white/20 text-white dark:text-zinc-950' 
                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25'
                }`}>
                  <i className="fas fa-check text-[8px]"></i>
                  <span>FREE</span>
                </span>
              ) : null}
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                isCatActive ? 'bg-white/25 text-white dark:text-zinc-950' : 'bg-gray-100 dark:bg-zinc-800 text-gray-500'
              }`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* CALCULATOR CARDS GRID (Visible on all devices - 2 cols on mobile, 4-5 on desktop) */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-3">
        {displayedCalculators.map(({ id, name, icon, tagline, reqTier }) => {
          const isActive = activeCalculator === id;

          return (
            <button
              key={id}
              onClick={() => handleTabClick(id as CalculatorType)}
              className={`flex flex-col items-start p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl text-left transition-all duration-200 border-2 cursor-pointer
                ${isActive 
                  ? "bg-white dark:bg-zinc-900 border-primary shadow-md scale-[1.02]" 
                  : "bg-white dark:bg-zinc-900 border-gray-100 dark:border-zinc-800 hover:border-primary/40 hover:bg-primary/5 dark:hover:bg-zinc-800/40"}`}
            >
              <div className="flex items-center justify-between w-full gap-1.5">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl flex items-center justify-center text-xs sm:text-sm shrink-0 ${
                    isActive ? "bg-primary text-white" : "bg-gray-100 dark:bg-zinc-800 text-gray-500 dark:text-zinc-400"
                  }`}>
                    <i className={icon}></i>
                  </span>
                  <span className={`text-[11px] sm:text-xs font-bold leading-tight line-clamp-1 sm:line-clamp-2 ${
                    isActive ? "text-secondary dark:text-zinc-100" : "text-gray-800 dark:text-zinc-300"
                  }`}>
                    {name}
                  </span>
                </div>
                {!isUserPaid && reqTier > 0 ? (
                  <span className="text-[8px] sm:text-[9px] px-1 sm:px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-400 font-extrabold flex items-center gap-0.5 sm:gap-1 border border-amber-500/20 shrink-0">
                    <i className="fas fa-lock text-[7px] sm:text-[8px]"></i>
                    <span>PRO</span>
                  </span>
                ) : reqTier === 0 ? (
                  <span className="text-[8px] sm:text-[9px] px-1 sm:px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-black flex items-center gap-0.5 sm:gap-1 border border-emerald-500/25 shrink-0 tracking-wider">
                    <i className="fas fa-check text-[7px] sm:text-[8px]"></i>
                    <span>FREE</span>
                  </span>
                ) : null}
              </div>
              {tagline && (
                <span className="text-[9px] sm:text-[10px] text-gray-400 dark:text-zinc-500 mt-1 sm:mt-1.5 line-clamp-1">
                  {tagline}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default CalculatorTabs;
