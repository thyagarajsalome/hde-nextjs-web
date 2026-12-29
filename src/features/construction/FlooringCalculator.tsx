"use client";
import React, { useState, useEffect, useMemo } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useUser } from "../../context/UserContext";
import { useProjectActions } from "../../hooks/useProjectActions";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import Chart from "../../components/ui/Chart";
import PaywallLock from "../../components/ui/PaywallLock";
import ProCalculatorGate from "../../components/ui/ProCalculatorGate";
import IndiaLocationGstBar from "../../components/india/IndiaLocationGstBar";
import { applyIndiaAdjustment, DEFAULT_INDIA_GST_RATE } from "../../data/indiaRates";
import { formatCurrency } from "../../utils/currency";
import WhatsAppShareButton from "../../components/ui/WhatsAppShareButton";

// ── Types & Constants ─────────────────────────────────────────────────────────
const FLOORING_TYPES = {
  vitrified: { name: "Vitrified Tiles (600×600)",       rate: 120, wastage: 0.10, labor: 35, desc: "Most popular choice. Durable, easy to maintain, available in endless designs.", pros: "Low maintenance, durable, variety of designs", cons: "Can be slippery when wet; grout needs sealing", thickness: "8–10mm", brand: "Kajaria / Somany / Johnson" },
  gvt:       { name: "GVT / PGVT (800×800 High Gloss)", rate: 200, wastage: 0.10, labor: 42, desc: "Glazed Vitrified — mirror-like gloss. Ideal for living rooms and lobbies.", pros: "Elegant finish, easy cleaning, stain resistant", cons: "Shows scratches over time, slippery", thickness: "10mm", brand: "Kajaria Eternity / Asian Granito" },
  marble:    { name: "Indian Marble (Rajasthani White)", rate: 280, wastage: 0.15, labor: 60, desc: "Timeless luxury with natural veining. Needs periodic sealing and polishing.", pros: "Premium look, cool underfoot, ages gracefully", cons: "Porous, stains from acids; needs polishing every 3–5 yrs", thickness: "18–20mm", brand: "Makrana / Kishangarh Marble" },
  granite:   { name: "Granite (Black / Multi-colour)",  rate: 380, wastage: 0.10, labor: 65, desc: "Extremely hard and scratch-resistant. Best for high-traffic areas.", pros: "Very durable, heat resistant, low maintenance", cons: "Heavy, cold underfoot, limited patterns", thickness: "18–20mm", brand: "Local Quarry / Gem Granites" },
  wood:      { name: "Wooden Laminate (AC4 Grade)",     rate: 160, wastage: 0.05, labor: 30, desc: "Warm aesthetic at an affordable price. Not suitable for wet areas.", pros: "Warm feel, easy installation, consistent pattern", cons: "Not waterproof, scratches, cannot be polished", thickness: "8–12mm", brand: "Pergo / Kronotex / Quick-Step" },
  hardwood:  { name: "Engineered Hardwood (Teak/Oak)",  rate: 450, wastage: 0.08, labor: 55, desc: "Real wood veneer over plywood core. Better moisture resistance than solid wood.", pros: "Natural wood look, can be sanded once, durable", cons: "Expensive, moderate moisture resistance", thickness: "12–15mm", brand: "Greenply / Xylos / Indo Teak" },
  epoxy:     { name: "Epoxy / 3D Floor Coating",        rate: 95,  wastage: 0.02, labor: 45, desc: "Seamless, hygienic surface ideal for garages, kitchens, and hospitals.", pros: "Seamless (no grout), chemical resistant, easy to clean", cons: "Slippery, cracks over time, UV yellowing", thickness: "3–5mm", brand: "Asian Paints Apcolite Epoxy / Sika" },
};

const TILE_PATTERNS = [
  { name: "Straight Lay",     wastage: "5–8%",  icon: "⬜", desc: "Simplest layout. Tiles aligned with room edges. Lowest wastage." },
  { name: "Diagonal (45°)",   wastage: "10–15%",icon: "◇",  desc: "Elegant, makes room feel larger. Higher wastage at edges." },
  { name: "Herringbone",      wastage: "12–18%",icon: "⬡",  desc: "Classic zigzag. Popular for wood floors and narrow corridors." },
  { name: "Staggered (Brick)",wastage: "8–10%", icon: "🧱", desc: "Each row offset by half a tile. Hides lippage effectively." },
];

const ROOM_SUGGESTIONS = [
  { room: "Living Room",  rec: "gvt",       reason: "High gloss GVT makes the space feel larger and luxurious." },
  { room: "Bedroom",      rec: "wood",      reason: "Wooden laminate adds warmth and a cozy, comfortable feel." },
  { room: "Kitchen",      rec: "vitrified", reason: "Matte vitrified tiles — easy to clean, anti-slip finish recommended." },
  { room: "Bathroom",     rec: "vitrified", reason: "Anti-skid vitrified (300×300). Look for R-rating R10 or above." },
  { room: "Terrace",      rec: "vitrified", reason: "Outdoor-rated anti-skid vitrified or stone finish tiles (30×30)." },
  { room: "Study/Office", rec: "wood",      reason: "Laminate or engineered wood — quiet, warm, professional look." },
];

const CHART_COLORS = ["#c5a059", "#0f2042", "#5c473c", "#dfd0bf"];

// ── Component ──────────────────────────────────────────────────────────────────
const FlooringCalculator: React.FC = () => {
  const { hasPaid, planTier, role }  = useUser();
  const isUserPaid = Boolean(hasPaid || role === 'admin' || (planTier && planTier !== 'free'));
  const { saveProject, downloadSpreadsheetPDF, isSaving, isDownloading } = useProjectActions("flooring");

  const [area,           setArea]           = useState("");
  const [flooringType,   setFlooringType]   = useState<keyof typeof FLOORING_TYPES>("vitrified");
  const [includeSkirting,setIncludeSkirting]= useState(true);
  const [cityKey,        setCityKey]        = useState("national");
  const [includeGst,     setIncludeGst]     = useState(false);
  const [activeInfo,     setActiveInfo]     = useState<"specs"|"pattern"|"rooms">("specs");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      const urlArea = urlParams.get("area");
      const sharedArea = window.localStorage.getItem("hde_shared_area");
      if (urlArea && !isNaN(Number(urlArea)) && Number(urlArea) > 0) {
        setArea(urlArea);
      } else if (sharedArea && !area) {
        setArea(sharedArea);
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined" && area) {
      window.localStorage.setItem("hde_shared_area", area);
    }
  }, [area]);

  const parsedArea = parseFloat(area) || 0;
  const ft         = FLOORING_TYPES[flooringType];

  const breakdown = useMemo(() => {
    if (parsedArea <= 0) return null;
    const materialArea      = parsedArea * (1 + ft.wastage);
    const baseMaterial      = materialArea * ft.rate;
    const baseLabor         = parsedArea * ft.labor;
    const skirtingLen       = includeSkirting ? Math.sqrt(parsedArea) * 4 : 0;
    const baseSkirtingMat   = includeSkirting ? skirtingLen * (ft.rate * 0.8) : 0;
    const baseSkirtingLab   = includeSkirting ? skirtingLen * 20 : 0;
    const baseSupplies      = parsedArea * 28;   // cement, sand, grout
    const basePolishing     = (flooringType === "marble" || flooringType === "granite") ? parsedArea * 25 : 0;

    const adj = applyIndiaAdjustment({
      materialCost: baseMaterial + baseSkirtingMat + baseSupplies,
      laborCost: baseLabor + baseSkirtingLab + basePolishing,
      cityKey,
      includeGst,
      gstRate: DEFAULT_INDIA_GST_RATE,
    });

    const mFactor = adj.city.materialFactor;
    const lFactor = adj.city.laborFactor;
    const materialCost  = Math.round(baseMaterial * mFactor);
    const laborCost     = Math.round(baseLabor * lFactor);
    const skirtingCost  = Math.round(baseSkirtingMat * mFactor + baseSkirtingLab * lFactor);
    const suppliesCost  = Math.round(baseSupplies * mFactor);
    const polishingCost = Math.round(basePolishing * lFactor);
    const tileBoxes     = (flooringType === "vitrified" || flooringType === "gvt") ? Math.ceil(materialArea / 16) : 0;
    const subtotal      = materialCost + laborCost + skirtingCost + suppliesCost + polishingCost;
    const gstAmount     = includeGst ? Math.round(subtotal * DEFAULT_INDIA_GST_RATE) : 0;

    return {
      cityLabel: adj.city.label,
      material: materialCost,
      labor: laborCost,
      skirting: skirtingCost,
      supplies: suppliesCost,
      polishing: polishingCost,
      tileBoxes,
      subtotal,
      gstAmount,
      skirtingLen: Math.round(skirtingLen),
      wastageArea: Math.round(materialArea - parsedArea),
      laborRateAdjusted: Math.round(ft.labor * lFactor),
      totalCost: subtotal + gstAmount,
    };
  }, [parsedArea, flooringType, includeSkirting, ft, cityKey, includeGst]);

  const handleSave = () => {
    if (breakdown) saveProject({ area, flooringType, includeSkirting, cityKey, includeGst, breakdown }, breakdown.totalCost);
  };

  const handleDownloadPDF = () => {
    if (!breakdown) return;
    const rows: [string,string,string][] = [
      ["Material",  `${Math.round(parsedArea * (1 + ft.wastage))} sqft (incl. ${breakdown.wastageArea} sqft wastage${breakdown.tileBoxes > 0 ? `, ~${breakdown.tileBoxes} boxes` : ""})`, formatCurrency(breakdown.material)],
      ["Labor",     `Installation charges (Rs. ${breakdown.laborRateAdjusted}/sqft)`,       formatCurrency(breakdown.labor)],
      ["Supplies",  "Cement, Sand, Grout, Spacers",formatCurrency(breakdown.supplies)],
    ];
    if (breakdown.skirting > 0)  rows.push(["Skirting",  `${breakdown.skirtingLen} R.ft`, formatCurrency(breakdown.skirting)]);
    if (breakdown.polishing > 0) rows.push(["Grinding & Polishing", `${parsedArea} sqft`, formatCurrency(breakdown.polishing)]);
    if (includeGst) {
      rows.push(["Subtotal (Excl. GST)", "Before taxes", formatCurrency(breakdown.subtotal)]);
      rows.push(["GST (18%)", "Indicative goods/contract GST", formatCurrency(breakdown.gstAmount)]);
    }
    const specs = [
      `City / Market Tier: ${breakdown.cityLabel} | GST: ${includeGst ? "Included (18%)" : "Excluded"}`,
      `Material: ${ft.name} | Area: ${parsedArea} sq.ft`,
    ];
    downloadSpreadsheetPDF(`Flooring-Estimate-${area}sqft`, ["Component","Details","Cost"], rows, includeGst ? "TOTAL ESTIMATE (INCL. GST)" : "TOTAL ESTIMATE (EXCL. GST)", formatCurrency(breakdown.totalCost), specs);
  };

  if (!isUserPaid) {
    return <ProCalculatorGate calculatorId="flooring" />;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

      {/* ── Left ── */}
      <div className="space-y-5">
        <Card title="Flooring Details">
          <form onSubmit={e => e.preventDefault()} className="space-y-5">
            <IndiaLocationGstBar
              cityKey={cityKey}
              onCityChange={setCityKey}
              includeGst={includeGst}
              onGstChange={setIncludeGst}
            />
            <Input label="Carpet Area (sq. ft.)" icon="fas fa-ruler-combined" type="number" placeholder="e.g., 800" value={area} onChange={e => setArea(e.target.value)} />

            {/* Flooring type grid */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Flooring Material</label>
              <div className="grid grid-cols-1 gap-2">
                {Object.entries(FLOORING_TYPES).map(([key, val]) => (
                  <label key={key}
                    className={`flex items-start gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${flooringType === key ? "border-primary bg-primary/5" : "border-gray-200 hover:border-gray-300"}`}>
                    <input type="radio" name="flooring" value={key} checked={flooringType === key} onChange={() => setFlooringType(key as any)} className="mt-1 text-primary" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-gray-800">{val.name}</span>
                        <span className="text-xs bg-primary/10 text-primary font-bold px-2 py-0.5 rounded-full">₹{val.rate}/sqft</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">{val.desc}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
              <label className="flex items-center cursor-pointer select-none">
                <input type="checkbox" checked={includeSkirting} onChange={e => setIncludeSkirting(e.target.checked)}
                  className="w-5 h-5 text-primary rounded border-gray-300 focus:ring-primary cursor-pointer" />
                <span className="ml-3 text-gray-700 font-medium text-sm">Include Skirting (4" wall border)</span>
              </label>
              <p className="text-xs text-gray-400 mt-1 ml-8">Adds ~₹50–80/R.ft for material + fixing</p>
            </div>
          </form>
        </Card>

        {/* ── Info Tabs ── */}
        <Card title="Material Guide">
          <div className="flex gap-2 mb-4 border-b border-gray-100 pb-3 flex-wrap">
            {(["specs","pattern","rooms"] as const).map(tab => (
              <button key={tab} onClick={() => setActiveInfo(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${activeInfo === tab ? "bg-secondary text-white" : "text-gray-500 hover:bg-gray-100"}`}>
                {tab === "specs" ? "📋 Material Specs" : tab === "pattern" ? "🔲 Tile Patterns" : "🏠 Room Guide"}
              </button>
            ))}
          </div>

          {activeInfo === "specs" && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: "Thickness",     value: ft.thickness },
                  { label: "Wastage Allow", value: `${(ft.wastage * 100).toFixed(0)}%` },
                  { label: "Labor Rate",    value: `₹${ft.labor}/sqft` },
                  { label: "Recommended",   value: ft.brand },
                ].map((item, i) => (
                  <div key={i} className="bg-gray-50 rounded-lg p-3 border border-gray-100">
                    <p className="text-xs text-gray-400">{item.label}</p>
                    <p className="text-sm font-bold text-gray-800 truncate">{item.value}</p>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-2 mt-2">
                <div className="p-3 bg-green-50 rounded-lg border border-green-100">
                  <p className="text-xs font-bold text-green-700 mb-1">✅ Pros</p>
                  <p className="text-xs text-green-600">{ft.pros}</p>
                </div>
                <div className="p-3 bg-red-50 rounded-lg border border-red-100">
                  <p className="text-xs font-bold text-red-700 mb-1">⚠️ Cons</p>
                  <p className="text-xs text-red-600">{ft.cons}</p>
                </div>
              </div>
            </div>
          )}

          {activeInfo === "pattern" && (
            <div className="space-y-2">
              {TILE_PATTERNS.map((pat, i) => (
                <div key={i} className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
                  <span className="text-2xl">{pat.icon}</span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-gray-800">{pat.name}</span>
                      <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">{pat.wastage} wastage</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">{pat.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeInfo === "rooms" && (
            <div className="space-y-2">
              {ROOM_SUGGESTIONS.map((r, i) => (
                <div key={i} className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
                  <i className="fas fa-door-open text-primary mt-0.5 flex-shrink-0"></i>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-gray-800">{r.room}</span>
                      <span className="text-xs bg-primary/10 text-primary font-medium px-2 py-0.5 rounded-full">{FLOORING_TYPES[r.rec as keyof typeof FLOORING_TYPES].name.split("(")[0].trim()}</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">{r.reason}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* ── Right ── */}
      <div>
        {breakdown && breakdown.totalCost > 0 ? (
          <Card title="Flooring Cost Estimate" className="border-primary/20 shadow-glow">
            <div className="text-center py-4 bg-gray-50 rounded-xl mb-5">
              <p className="text-xs font-bold text-gray-400 uppercase mb-1">
                Total Estimate ({includeGst ? "Incl. 18% GST" : "Excl. GST"})
              </p>
              <h2 className="text-4xl font-extrabold text-secondary">{formatCurrency(breakdown.totalCost)}</h2>
              <p className="text-xs text-gray-400 mt-1">
                for {parsedArea} sq.ft — {ft.name} · {breakdown.cityLabel}
              </p>
            </div>

            <PaywallLock
              title="Unlock Detailed Flooring Material & Labor Takeoff"
              subtitle="View separate tile box count, cement mortar bags, epoxy grout quantity, and contractor laying labor rates."
              minTier="basic"
              bullets={[
                "Tile count & box breakdown with wastage allowance",
                "Cement bags & sand volume for bedding mortar",
                "Contractor laying labor rates & PDF export"
              ]}
            >
              <div className="overflow-hidden rounded-xl border border-gray-100 mb-5">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-xs text-gray-500 uppercase font-bold">
                    <tr>
                      <th className="px-4 py-3 text-left">Component</th>
                      <th className="px-4 py-3 text-right hidden sm:table-cell">Details</th>
                      <th className="px-4 py-3 text-right">Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    <tr>
                      <td className="px-4 py-3 font-medium">Material</td>
                      <td className="px-4 py-3 text-gray-400 text-xs text-right hidden sm:table-cell">
                        +{breakdown.wastageArea} sqft wastage{breakdown.tileBoxes > 0 ? ` (~${breakdown.tileBoxes} boxes)` : ""}
                      </td>
                      <td className="px-4 py-3 text-right font-bold">{formatCurrency(breakdown.material)}</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-medium">Labor</td>
                      <td className="px-4 py-3 text-gray-400 text-xs text-right hidden sm:table-cell">₹{breakdown.laborRateAdjusted}/sqft</td>
                      <td className="px-4 py-3 text-right">{formatCurrency(breakdown.labor)}</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-medium">Supplies</td>
                      <td className="px-4 py-3 text-gray-400 text-xs text-right hidden sm:table-cell">Cement, sand, grout</td>
                      <td className="px-4 py-3 text-right">{formatCurrency(breakdown.supplies)}</td>
                    </tr>
                    {breakdown.skirting > 0 && (
                      <tr>
                        <td className="px-4 py-3 font-medium">Skirting</td>
                        <td className="px-4 py-3 text-gray-400 text-xs text-right hidden sm:table-cell">{breakdown.skirtingLen} R.ft</td>
                        <td className="px-4 py-3 text-right">{formatCurrency(breakdown.skirting)}</td>
                      </tr>
                    )}
                    {breakdown.polishing > 0 && (
                      <tr>
                        <td className="px-4 py-3 font-medium">Grinding & Polishing</td>
                        <td className="px-4 py-3 text-gray-400 text-xs text-right hidden sm:table-cell">Initial polish</td>
                        <td className="px-4 py-3 text-right">{formatCurrency(breakdown.polishing)}</td>
                      </tr>
                    )}
                    {includeGst && (
                      <>
                        <tr className="bg-gray-50/70">
                          <td className="px-4 py-2.5 font-semibold text-gray-700">Subtotal (Excl. GST)</td>
                          <td className="px-4 py-2.5 text-gray-400 text-xs text-right hidden sm:table-cell">Before tax</td>
                          <td className="px-4 py-2.5 text-right font-semibold">{formatCurrency(breakdown.subtotal)}</td>
                        </tr>
                        <tr className="bg-amber-50/70">
                          <td className="px-4 py-2.5 font-semibold text-amber-900">GST (18%)</td>
                          <td className="px-4 py-2.5 text-amber-700 text-xs text-right hidden sm:table-cell">Indicative tax</td>
                          <td className="px-4 py-2.5 text-right font-semibold text-amber-900">{formatCurrency(breakdown.gstAmount)}</td>
                        </tr>
                      </>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="h-56 mb-5">
                <Chart data={{ Material: breakdown.material, Labor: breakdown.labor, Supplies: breakdown.supplies, Skirting: breakdown.skirting || 0 }} colors={CHART_COLORS} />
              </div>
            </PaywallLock>

            {/* Maintenance reminder */}
            <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl text-xs text-blue-700 mb-5">
              <i className="fas fa-lightbulb mr-1"></i>
              <strong>Maintenance tip for {ft.name.split("(")[0].trim()}:</strong> {
                flooringType === "marble" ? "Polish every 3–5 years. Seal annually. Avoid acidic cleaners." :
                flooringType === "granite" ? "Seal once a year. Use pH-neutral cleaner. Lasts decades." :
                flooringType === "wood" || flooringType === "hardwood" ? "Avoid water pooling. Use felt pads on furniture. Re-coat every 5–7 years." :
                "Damp mop with pH-neutral cleaner. Re-seal grout every 2 years."
              }
            </div>

            <div className="space-y-3 mt-4">
              <WhatsAppShareButton
                title="Flooring Cost Estimate"
                total={formatCurrency(breakdown.totalCost)}
                details={[
                  { label: "Carpet Area", value: `${parsedArea} sq.ft` },
                  { label: "Material", value: ft.name },
                  { label: "Tiles & Material", value: formatCurrency(breakdown.material) },
                  { label: "Labor & Laying", value: formatCurrency(breakdown.labor) },
                  { label: "Supplies (Cement & Grout)", value: formatCurrency(breakdown.supplies) },
                ]}
                className="w-full"
                buttonText="Share Flooring Quote via WhatsApp"
              />

              {hasPaid ? (
                <div className="grid grid-cols-2 gap-4">
                  <button onClick={handleDownloadPDF} disabled={isDownloading}
                    className="flex items-center justify-center gap-2 py-3 px-4 bg-white dark:bg-zinc-900 border-2 border-secondary dark:border-zinc-700 text-secondary dark:text-zinc-100 font-bold rounded-xl hover:bg-secondary dark:hover:bg-zinc-800 hover:text-white transition-all cursor-pointer">
                    <i className={`fas ${isDownloading ? "fa-spinner fa-spin" : "fa-file-pdf"}`}></i>
                    <span>Download PDF</span>
                  </button>
                  <button onClick={handleSave} disabled={isSaving}
                    className="flex items-center justify-center gap-2 py-3 px-4 bg-primary text-white dark:text-zinc-950 font-bold rounded-xl hover:bg-primary-hover transition-all shadow-float active:scale-95 cursor-pointer">
                    <i className={`fas ${isSaving ? "fa-spinner fa-spin" : "fa-save"}`}></i>
                    <span>{isSaving ? "Saving..." : "Save Project"}</span>
                  </button>
                </div>
              ) : (
                <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div>
                    <span className="font-bold text-slate-800 dark:text-zinc-200 text-xs block">
                      🔒 Unlock Material Specs &amp; PDF Report
                    </span>
                    <span className="text-[11px] text-gray-500 dark:text-zinc-400">Save flooring projects to your dashboard and download client PDF estimates.</span>
                  </div>
                  <a href="/upgrade" className="px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-lg shadow-sm whitespace-nowrap no-underline cursor-pointer">
                    Upgrade — ₹199
                  </a>
                </div>
              )}
            </div>
          </Card>
        ) : (
          <div className="flex flex-col items-center justify-center bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200 p-12 text-center text-gray-400 min-h-[400px]">
            <i className="fas fa-layer-group text-4xl mb-4 text-gray-300"></i>
            <p className="font-medium">Enter carpet area to view estimate</p>
            <p className="text-xs mt-2 text-gray-300">Select a flooring type and area to get a detailed breakdown</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default FlooringCalculator;