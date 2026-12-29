"use client";
import React, { useState, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import { useUser } from "../../context/UserContext";
import { useProjectActions } from "../../hooks/useProjectActions";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import Chart from "../../components/ui/Chart";
import PaywallLock from "../../components/ui/PaywallLock";
import ProCalculatorGate from "../../components/ui/ProCalculatorGate";
import { formatCurrency } from "../../utils/currency";
import WhatsAppShareButton from "../../components/ui/WhatsAppShareButton";
import IndiaLocationGstBar from "../../components/india/IndiaLocationGstBar";
import { applyIndiaAdjustment, DEFAULT_INDIA_GST_RATE } from "../../data/indiaRates";

interface InteriorCalculatorProps {
  hasPaid: boolean;
}

const QUALITY_RATES = {
  basic: {
    name: "Basic",
    rate: 800,
    poojaAddon: 22000,
    description: "Essential furniture, basic finishes, MR ply/laminate, and standard lighting.",
  },
  standard: {
    name: "Standard",
    rate: 1500,
    poojaAddon: 42000,
    description: "BWP/HDHMR modular kitchen, wardrobes, TV unit, and improved finishes.",
  },
  premium: {
    name: "Premium",
    rate: 2500,
    poojaAddon: 75000,
    description: "High-end veneer/PU/acrylic finishes, custom furniture, and architectural lighting.",
  },
} as const;

const BHK_PRESETS = [
  { key: "1bhk", label: "1 BHK", area: "550" },
  { key: "2bhk", label: "2 BHK", area: "1050" },
  { key: "3bhk", label: "3 BHK", area: "1500" },
  { key: "4bhk", label: "4 BHK / Villa", area: "2400" },
] as const;

const SCOPE_ITEMS = [
  { key: "kitchen",      label: "Modular Kitchen",          pct: 30, hint: "Base/wall units, tandem baskets, countertop" },
  { key: "wardrobes",    label: "Wardrobes & Lofts",        pct: 25, hint: "Bedroom hinged/sliding wardrobes" },
  { key: "tvUnit",       label: "TV Unit / Living Console", pct: 10, hint: "Back panel, drawers & floating shelf" },
  { key: "furniture",    label: "Loose / Custom Furniture", pct: 10, hint: "Beds, crockery unit, study/foyer" },
  { key: "falseCeiling", label: "False Ceiling & Lighting", pct: 15, hint: "Gypsum ceiling, cove & profile lights" },
  { key: "painting",     label: "Painting & Wall Finishes", pct: 10, hint: "Putty, primer & interior emulsion" },
] as const;

type ScopeKey = (typeof SCOPE_ITEMS)[number]["key"];

const CHART_COLORS = ["#c5a059", "#5c473c", "#0f2042", "#8c776c", "#b45309", "#64748b", "#0e7490"];

const InteriorCalculator: React.FC<InteriorCalculatorProps> = ({ hasPaid }) => {
  const { planTier, role } = useUser();
  const isUserPaid = Boolean(hasPaid || role === 'admin' || (planTier && planTier !== 'free'));
  const { saveProject, downloadSpreadsheetPDF, isSaving, isDownloading } = useProjectActions("interior");
  const resultsRef = useRef<HTMLDivElement>(null);

  const [area, setArea] = useState("1200");
  const [quality, setQuality] = useState<keyof typeof QUALITY_RATES>("standard");
  const [scopes, setScopes] = useState<Record<ScopeKey, boolean>>({
    kitchen: true,
    wardrobes: true,
    tvUnit: true,
    furniture: true,
    falseCeiling: true,
    painting: true,
  });
  const [includePooja, setIncludePooja] = useState(false);
  const [cityKey, setCityKey] = useState("national");
  const [includeGst, setIncludeGst] = useState(false);

  const toggleScope = (key: ScopeKey) => {
    setScopes((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      const urlArea = urlParams.get("area") || urlParams.get("sqft");
      const urlQuality = urlParams.get("quality");

      if (urlArea && !isNaN(Number(urlArea)) && Number(urlArea) > 0) {
        setArea(urlArea);
      }
      if (urlQuality && urlQuality in QUALITY_RATES) {
        setQuality(urlQuality as keyof typeof QUALITY_RATES);
      }
    }
  }, []);

  const calc = useMemo(() => {
    const parsedArea = parseFloat(area) || 0;
    const ratePreset = QUALITY_RATES[quality] || QUALITY_RATES.standard;
    const fullTurnkeyBase = parsedArea * ratePreset.rate;

    const rawItems: { key: string; label: string; rawCost: number }[] = SCOPE_ITEMS.filter((item) => scopes[item.key]).map((item) => ({
      key: item.key,
      label: item.label,
      rawCost: (fullTurnkeyBase * item.pct) / 100,
    }));

    if (includePooja && parsedArea > 0) {
      rawItems.push({
        key: "poojaUnit",
        label: "Pooja / Mandir Unit",
        rawCost: ratePreset.poojaAddon,
      });
    }

    const rawSubtotal = rawItems.reduce((sum, item) => sum + item.rawCost, 0);
    // Typical Indian turnkey interior split: ~72% materials (ply/laminates/hardware/gypsum) + ~28% carpentry & site labor
    const adj = applyIndiaAdjustment({
      materialCost: rawSubtotal * 0.72,
      laborCost: rawSubtotal * 0.28,
      cityKey,
      includeGst,
      gstRate: DEFAULT_INDIA_GST_RATE,
    });
    const combinedFactor = rawSubtotal > 0 ? adj.subtotal / rawSubtotal : 1;

    const rows = rawItems.map((item) => ({
      key: item.key,
      label: item.label,
      cost: Math.round(item.rawCost * combinedFactor),
    }));

    const subtotal = rows.reduce((sum, r) => sum + r.cost, 0);
    const gstAmount = includeGst ? Math.round(subtotal * DEFAULT_INDIA_GST_RATE) : 0;
    const total = subtotal + gstAmount;

    const withPct = rows.map((r) => ({
      ...r,
      pct: subtotal > 0 ? Math.round((r.cost / subtotal) * 100) : 0,
    }));

    const chartData: Record<string, number> = {};
    withPct.forEach((r) => {
      chartData[r.label] = r.cost;
    });

    return {
      cityLabel: adj.city.label,
      ratePreset,
      parsedArea,
      rows: withPct,
      chartData,
      subtotal,
      gstAmount,
      total,
    };
  }, [area, quality, scopes, includePooja, cityKey, includeGst]);

  const totalCost = calc.total;

  const handleSave = () => {
    saveProject({
      area,
      quality,
      scopes,
      includePooja,
      cityKey,
      includeGst,
      breakdown: calc.rows,
    }, totalCost);
  };

  const handleDownloadPDF = () => {
    const rows: [string, string, string][] = calc.rows.map((r) => [
      r.label,
      `${r.pct}%`,
      formatCurrency(r.cost),
    ]);
    if (includeGst) {
      rows.push(["Subtotal (Excl. GST)", "Before tax", formatCurrency(calc.subtotal)]);
      rows.push(["GST (18%)", "Indicative tax", formatCurrency(calc.gstAmount)]);
    }
    const specs = [
      `City / Market Tier: ${calc.cityLabel} | GST: ${includeGst ? "Included (18%)" : "Excluded"}`,
      `Package: ${calc.ratePreset.name} (Base ₹${calc.ratePreset.rate}/sq.ft) | Area: ${area} sq.ft`,
      `Included Scopes: ${calc.rows.map((r) => r.label).join(", ")}`,
    ];

    downloadSpreadsheetPDF(
      `Interior-Estimate-${area}sqft`,
      ["Component", "Allocation", "Approx Cost"],
      rows,
      includeGst ? "TOTAL ESTIMATE (INCL. GST)" : "TOTAL ESTIMATE (EXCL. GST)",
      formatCurrency(totalCost),
      specs
    );
  };

  if (!isUserPaid) {
    return <ProCalculatorGate calculatorId="interior" />;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <section>
        <Card title="Interior Requirements">
          <form onSubmit={(e) => e.preventDefault()} className="space-y-6">
            <IndiaLocationGstBar
              cityKey={cityKey}
              onCityChange={setCityKey}
              includeGst={includeGst}
              onGstChange={setIncludeGst}
            />

            <div>
              <span className="block text-xs font-bold text-gray-600 uppercase tracking-wider mb-2">
                Quick BHK Size Presets
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {BHK_PRESETS.map((preset) => (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => setArea(preset.area)}
                    className={`py-2 px-2 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                      area === preset.area
                        ? "bg-secondary text-white border-secondary"
                        : "bg-white text-gray-700 border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <Input
              label="Total Built-up Area (sq. ft.)"
              icon="fas fa-ruler-combined"
              type="number"
              value={area}
              onChange={(e) => setArea(e.target.value)}
            />

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-3">Quality of Finish</label>
              <div className="grid grid-cols-1 gap-3">
                {Object.entries(QUALITY_RATES).map(([key, { name, rate, description }]) => (
                  <label 
                    key={key} 
                    className={`
                      relative flex items-start p-4 rounded-xl border-2 cursor-pointer transition-all
                      ${quality === key ? 'border-primary bg-primary/5 shadow-sm' : 'border-gray-200 hover:border-gray-300'}
                    `}
                  >
                    <input
                      type="radio"
                      name="quality"
                      value={key}
                      checked={quality === key}
                      onChange={() => setQuality(key as keyof typeof QUALITY_RATES)}
                      className="mt-1 w-4 h-4 text-primary focus:ring-primary border-gray-300"
                    />
                    <div className="ml-3 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`block text-sm font-bold ${quality === key ? 'text-primary' : 'text-gray-900'}`}>
                          {name}
                        </span>
                        <span className="text-[11px] font-bold text-gray-500">₹{rate}/sq.ft base</span>
                      </div>
                      <span className="block text-xs text-gray-500 mt-1">{description}</span>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Room / Scope Toggles */}
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-2.5">
              <p className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                Room &amp; Scope Toggles
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SCOPE_ITEMS.map((item) => (
                  <label key={item.key} className="flex items-start gap-2.5 p-2 rounded-lg bg-white border border-gray-100 cursor-pointer text-xs">
                    <input
                      type="checkbox"
                      checked={scopes[item.key]}
                      onChange={() => toggleScope(item.key)}
                      className="mt-0.5 rounded text-primary"
                    />
                    <span>
                      <strong className="text-gray-800">{item.label}</strong>{" "}
                      <span className="text-gray-400">({item.pct}%)</span>
                      <span className="block text-[10px] text-gray-500">{item.hint}</span>
                    </span>
                  </label>
                ))}
                <label className="flex items-start gap-2.5 p-2 rounded-lg bg-amber-50/70 border border-amber-200/70 cursor-pointer text-xs sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={includePooja}
                    onChange={(e) => setIncludePooja(e.target.checked)}
                    className="mt-0.5 rounded text-primary"
                  />
                  <span>
                    <strong className="text-gray-800">Pooja / Mandir Unit</strong>{" "}
                    <span className="text-amber-800 font-semibold">(+₹{QUALITY_RATES[quality].poojaAddon.toLocaleString()} base)</span>
                    <span className="block text-[10px] text-gray-500">Carved/CNC jaali backdrop, drawer storage &amp; warm spotlight</span>
                  </span>
                </label>
              </div>
            </div>
          </form>
        </Card>
      </section>

      <section ref={resultsRef}>
        {totalCost > 0 ? (
          <Card title="Interior Budget Estimate" className="border-primary/20 shadow-glow relative">
            <div className="text-center py-6">
                <p className="text-gray-500 text-xs font-bold uppercase tracking-widest mb-1">
                  Estimated Budget ({includeGst ? "Incl. 18% GST" : "Excl. GST"})
                </p>
                <h2 className="text-4xl font-extrabold text-secondary tracking-tight">{formatCurrency(totalCost)}</h2>
                <p className="text-xs text-gray-500 mt-1">{calc.cityLabel}</p>
            </div>

            <div className="space-y-6">
              <PaywallLock
                title="Unlock Room-by-Room Woodwork & Ceiling BOQ"
                subtitle="Access exact percentage allocations, material specifications (IS:710 Marine Ply vs HDHMR), and contractor-grade client PDF quotations."
                minTier="basic"
                bullets={[
                  "Itemized modular kitchen, wardrobe & false ceiling takeoff",
                  "Substrate grade guidelines (BWP 710 vs Commercial MR)",
                  "Branded PDF client proposal download & save access"
                ]}
              >
                <div className="overflow-hidden rounded-xl border border-gray-100">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-gray-50 text-gray-600 font-semibold uppercase text-xs">
                      <tr>
                        <th className="px-4 py-3">Component</th>
                        <th className="px-4 py-3">Allocation</th>
                        <th className="px-4 py-3 text-right">Approx Cost</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {calc.rows.map((row) => (
                        <tr key={row.key}>
                          <td className="px-4 py-3 font-medium">{row.label}</td>
                          <td className="px-4 py-3 text-gray-500">{row.pct}%</td>
                          <td className="px-4 py-3 text-right font-medium">{formatCurrency(row.cost)}</td>
                        </tr>
                      ))}
                      {includeGst && (
                        <>
                          <tr className="bg-gray-50/70 font-semibold">
                            <td className="px-4 py-3">Subtotal (Excl. GST)</td>
                            <td className="px-4 py-3 text-gray-400">-</td>
                            <td className="px-4 py-3 text-right">{formatCurrency(calc.subtotal)}</td>
                          </tr>
                          <tr className="bg-amber-50/70 font-semibold text-amber-900">
                            <td className="px-4 py-3">GST (18%)</td>
                            <td className="px-4 py-3">-</td>
                            <td className="px-4 py-3 text-right">{formatCurrency(calc.gstAmount)}</td>
                          </tr>
                        </>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="h-64 mt-4">
                  <Chart data={calc.chartData} colors={CHART_COLORS} />
                </div>
              </PaywallLock>

              {/* Room-Specific Precision Calculators (Removes Redundancy) */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-primary/5 via-[#c5a059]/10 to-transparent border border-[#c5a059]/30 space-y-2.5">
                <div className="flex items-center gap-2 text-primary font-bold text-xs">
                  <i className="fas fa-layer-group"></i>
                  <span>Looking for Technical Room-Specific Quotations?</span>
                </div>
                <p className="text-[11px] text-gray-600 dark:text-zinc-400 leading-relaxed">
                  This macro estimate calculates whole-flat woodwork. For itemized technical calculations with running feet, IS:710 ply, and waterproofing protocols:
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Link
                    href="/?region=IN&calc=india-kitchen#tools"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-850 border border-gray-200 dark:border-zinc-700 text-secondary dark:text-zinc-100 font-bold hover:border-primary text-xs shadow-xs transition-colors"
                  >
                    <i className="fas fa-kitchen-set text-primary"></i>
                    <span>Modular Kitchen (Running Feet &amp; Baskets) →</span>
                  </Link>
                  <Link
                    href="/?region=IN&calc=india-bathroom#tools"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-850 border border-gray-200 dark:border-zinc-700 text-secondary dark:text-zinc-100 font-bold hover:border-primary text-xs shadow-xs transition-colors"
                  >
                    <i className="fas fa-bath text-primary"></i>
                    <span>Bathroom Renovation &amp; Glass Partition →</span>
                  </Link>
                </div>
              </div>

              <div className="space-y-3 mt-6">
                <WhatsAppShareButton
                  title="Interior Design Cost Estimate"
                  total={formatCurrency(totalCost)}
                  details={[
                    { label: "City Tier", value: calc.cityLabel },
                    { label: "Built-up Area", value: `${area} sq.ft` },
                    { label: "Quality Package", value: `${calc.ratePreset.name} (₹${calc.ratePreset.rate}/sq.ft base)` },
                    ...calc.rows.map((r) => ({ label: r.label, value: formatCurrency(r.cost) })),
                    { label: "GST", value: includeGst ? "Included (18%)" : "Excluded" },
                  ]}
                  className="w-full"
                  buttonText="Share Interior Estimate on WhatsApp"
                />

                {hasPaid ? (
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={handleDownloadPDF}
                      disabled={isDownloading}
                      className="flex items-center justify-center gap-2 py-3 px-4 bg-white dark:bg-zinc-900 border-2 border-secondary dark:border-zinc-700 text-secondary dark:text-zinc-100 font-bold rounded-xl hover:bg-secondary dark:hover:bg-zinc-800 hover:text-white transition-all duration-300 cursor-pointer"
                    >
                      <i className={`fas ${isDownloading ? "fa-spinner fa-spin" : "fa-file-pdf"}`}></i>
                      <span>{isDownloading ? "Processing..." : "Download PDF"}</span>
                    </button>
                    <button
                      onClick={handleSave}
                      disabled={isSaving}
                      className="flex items-center justify-center gap-2 py-3 px-4 bg-primary text-white dark:text-zinc-950 font-bold rounded-xl hover:bg-primary-hover transition-all duration-300 shadow-float transform active:scale-95 cursor-pointer"
                    >
                      <i className={`fas ${isSaving ? "fa-spinner fa-spin" : "fa-save"}`}></i>
                      <span>{isSaving ? "Save" : "Save Project"}</span>
                    </button>
                  </div>
                ) : (
                  <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div>
                      <span className="font-bold text-slate-800 dark:text-zinc-200 text-xs block">
                        🔒 Unlock Technical Specs &amp; PDF Report
                      </span>
                      <span className="text-[11px] text-gray-500 dark:text-zinc-400">Save projects to your dashboard and download professional client quotes.</span>
                    </div>
                    <a href="/upgrade" className="px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-lg shadow-sm whitespace-nowrap no-underline cursor-pointer">
                      Upgrade — ₹199
                    </a>
                  </div>
                )}
              </div>
            </div>
          </Card>
        ) : (
          <div className="h-full flex flex-col items-center justify-center bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200 p-12 text-center text-gray-400">
            <i className="fas fa-couch text-4xl mb-4 text-gray-300"></i>
            <p>Enter details to view estimate</p>
          </div>
        )}
      </section>
    </div>
  );
};

export default InteriorCalculator;