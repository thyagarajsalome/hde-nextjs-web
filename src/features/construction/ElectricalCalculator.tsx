"use client";
import React, { useState, useRef, useEffect, useMemo } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useUser } from "../../context/UserContext";
import Chart from "../../components/ui/Chart";
import { useProjectActions } from "../../hooks/useProjectActions";
import { Card } from "../../components/ui/Card";
import { formatCurrency } from "../../utils/currency";
import WhatsAppShareButton from "../../components/ui/WhatsAppShareButton";
import IndiaLocationGstBar from "../../components/india/IndiaLocationGstBar";
import { applyIndiaAdjustment, DEFAULT_INDIA_GST_RATE } from "../../data/indiaRates";

// ── Constants ──────────────────────────────────────────────────────────────────
const POINT_RATES = { light: 700, fan: 800, power: 1300, mcb: 28000 };
const ADDON_RATES = { inverter: 14000, evCharger: 9500, earthingPit: 12000 };

const QUALITY_OPTIONS = {
  basic:   { name: "Basic (Anchor/Roma/Mylinc)",        factor: 1.0 },
  premium: { name: "Premium (Legrand/Schneider)",        factor: 1.6 },
  smart:   { name: "Smart Home (WiFi / Touch Switches)", factor: 3.8 },
};

const CHART_COLORS = ["#c5a059", "#0f2042", "#5c473c", "#dfd0bf"];

const WIRING_TYPES = [
  { type: "FR-LSH Wire",    size: "1.5 / 2.5 / 4 sqmm", brand: "Finolex / Polycab / Havells", use: "Internal house wiring — standard choice", note: "Flame retardant, low smoke halogen-free. IS 694 certified." },
  { type: "FRLS Wire",      size: "1.5 / 2.5 / 4 sqmm", brand: "KEI / RR Kabel",              use: "Budget alternative to FR-LSH",            note: "Flame retardant, low smoke. Adequate for residential." },
  { type: "Armoured Cable", size: "4 / 6 / 10 sqmm",    brand: "Havells / Polycab",            use: "Underground / outdoor runs",             note: "PVC armoured protection. Use for DB feeder cables." },
];

const SAFETY_TIPS = [
  { icon: "fas fa-plug",         color: "text-red-500",    tip: "Always use 3-pin earthed sockets for AC, geyser, washing machine and other 15A loads." },
  { icon: "fas fa-bolt",         color: "text-orange-500", tip: "Install a separate ELCB (Earth Leakage Circuit Breaker) for wet areas — bathroom, kitchen, outdoor." },
  { icon: "fas fa-shield-alt",   color: "text-blue-500",   tip: "Use minimum 2.5 sqmm FR-LSH wire for all power points. Never use 1.5 sqmm for AC or geyser circuits." },
  { icon: "fas fa-fire",         color: "text-red-600",    tip: "Keep wire joints inside junction boxes. Never splice wires inside walls — causes fire hazards." },
  { icon: "fas fa-home",         color: "text-green-500",  tip: "Plan dedicated circuits for kitchen appliances, AC units, geyser — never share with lighting circuits." },
  { icon: "fas fa-certificate",  color: "text-purple-500", tip: "Insist on ISI-marked switches, sockets and MCBs. Cheap uncertified items are a fire risk." },
];

const LOAD_GUIDE = [
  { appliance: "LED Light (10W)",       current: "0.04A", circuit: "5A", qty: "10–15 per circuit" },
  { appliance: "Ceiling Fan (75W)",     current: "0.33A", circuit: "5A", qty: "8–10 per circuit"  },
  { appliance: "AC 1.5 Ton Split",      current: "7–9A",  circuit: "16A dedicated", qty: "1 per circuit" },
  { appliance: "Geyser (2000W)",        current: "9A",    circuit: "16A dedicated", qty: "1 per circuit" },
  { appliance: "Microwave / OTG",       current: "8–10A", circuit: "16A",           qty: "1 per circuit" },
  { appliance: "Washing Machine",       current: "5–8A",  circuit: "16A",           qty: "1 per circuit" },
  { appliance: "Refrigerator (250L)",   current: "1.5A",  circuit: "5A / 6A",       qty: "1 per circuit" },
  { appliance: "EV Charger (Level-1)",  current: "16A",   circuit: "20A dedicated", qty: "1 per circuit" },
];

// ── Component ──────────────────────────────────────────────────────────────────
const ElectricalCalculator: React.FC = () => {
  const { hasPaid }  = useUser();
  const { saveProject, downloadSpreadsheetPDF, isSaving, isDownloading } = useProjectActions("electrical");
  const resultsRef   = useRef<HTMLDivElement>(null);

  const [lightPoints, setLightPoints] = useState("20");
  const [fanPoints,   setFanPoints]   = useState("8");
  const [powerPoints, setPowerPoints] = useState("6");
  const [quality,     setQuality]     = useState<keyof typeof QUALITY_OPTIONS>("basic");
  const [acPoints,    setAcPoints]    = useState("2");
  const [geyserPoints,setGeyserPoints]= useState("2");
  const [includeInverter, setIncludeInverter] = useState(true);
  const [includeEvCharger, setIncludeEvCharger] = useState(false);
  const [includeEarthing, setIncludeEarthing] = useState(true);
  const [cityKey, setCityKey] = useState("national");
  const [includeGst, setIncludeGst] = useState(false);
  const [activeTab,   setActiveTab]   = useState<"result"|"wiring"|"load"|"safety">("result");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sharedArea = window.localStorage.getItem("hde_shared_area");
      const sharedQuality = window.localStorage.getItem("hde_shared_quality");
      if (sharedArea) {
        const areaNum = parseFloat(sharedArea) || 0;
        if (areaNum > 0) {
          setLightPoints(Math.max(10, Math.round(areaNum / 50)).toString());
          setFanPoints(Math.max(2, Math.round(areaNum / 150)).toString());
          setPowerPoints(Math.max(2, Math.round(areaNum / 200)).toString());
          setAcPoints(Math.max(1, Math.round(areaNum / 500)).toString());
          setGeyserPoints(Math.max(1, Math.round(areaNum / 600)).toString());
        }
      }
      if (sharedQuality) {
        if (sharedQuality in QUALITY_OPTIONS) {
          setQuality(sharedQuality as any);
        } else {
          setQuality("basic");
        }
      }
    }
  }, []);

  const calc = useMemo(() => {
    const lCount = parseInt(lightPoints) || 0;
    const fCount = parseInt(fanPoints)   || 0;
    const pCount = parseInt(powerPoints) || 0;
    const aCount = parseInt(acPoints)    || 0;
    const gCount = parseInt(geyserPoints)|| 0;
    const option = QUALITY_OPTIONS[quality] || QUALITY_OPTIONS.basic;
    const factor = option.factor;

    const baseLight   = lCount * POINT_RATES.light  * factor;
    const baseFan     = fCount * POINT_RATES.fan    * factor;
    const basePower   = pCount * POINT_RATES.power  * factor;
    const baseAc      = aCount * POINT_RATES.power  * 1.5 * factor;  // dedicated circuit premium
    const baseGeyser  = gCount * POINT_RATES.power  * 1.3 * factor;
    const baseBoard   = POINT_RATES.mcb * Math.min(factor, 2);
    const baseInverter = includeInverter ? ADDON_RATES.inverter : 0;
    const baseEv       = includeEvCharger ? ADDON_RATES.evCharger : 0;
    const baseEarthing = includeEarthing ? ADDON_RATES.earthingPit : 0;

    const rawSubtotal = baseLight + baseFan + basePower + baseAc + baseGeyser + baseBoard + baseInverter + baseEv + baseEarthing;
    // Standard Indian concealed wiring split: ~72% material (wire/conduit/switches/MCB) + ~28% electrician labor
    const adj = applyIndiaAdjustment({
      materialCost: rawSubtotal * 0.72,
      laborCost: rawSubtotal * 0.28,
      cityKey,
      includeGst,
      gstRate: DEFAULT_INDIA_GST_RATE,
    });
    const combinedFactor = rawSubtotal > 0 ? adj.subtotal / rawSubtotal : 1;

    const lightCost    = Math.round(baseLight * combinedFactor);
    const fanCost      = Math.round(baseFan * combinedFactor);
    const powerCost    = Math.round(basePower * combinedFactor);
    const acCost       = Math.round(baseAc * combinedFactor);
    const geyserCost   = Math.round(baseGeyser * combinedFactor);
    const boardCost    = Math.round(baseBoard * combinedFactor);
    const inverterCost = Math.round(baseInverter * combinedFactor);
    const evCost       = Math.round(baseEv * combinedFactor);
    const earthingCost = Math.round(baseEarthing * combinedFactor);
    const subtotal     = lightCost + fanCost + powerCost + acCost + geyserCost + boardCost + inverterCost + evCost + earthingCost;
    const gstAmount    = includeGst ? Math.round(subtotal * DEFAULT_INDIA_GST_RATE) : 0;
    const total        = subtotal + gstAmount;

    return {
      cityLabel: adj.city.label,
      lightCost,
      fanCost,
      powerCost,
      acCost,
      geyserCost,
      boardCost,
      inverterCost,
      evCost,
      earthingCost,
      materialPart: adj.materialAdjusted,
      laborPart: adj.laborAdjusted,
      subtotal,
      gstAmount,
      total,
      lCount,
      fCount,
      pCount,
      aCount,
      gCount,
    };
  }, [lightPoints, fanPoints, powerPoints, acPoints, geyserPoints, quality, includeInverter, includeEvCharger, includeEarthing, cityKey, includeGst]);

  const handleSave = () => {
    if (calc.total > 0) saveProject({ lightPoints, fanPoints, powerPoints, acPoints, geyserPoints, quality, includeInverter, includeEvCharger, includeEarthing, cityKey, includeGst, breakdown: calc }, calc.total);
  };

  const handleDownloadPDF = () => {
    const rows: [string,string,string][] = [
      ["Light / Plug Points (6A)", `${calc.lCount} pts`, formatCurrency(calc.lightCost)],
      ["Fan Points",               `${calc.fCount} pts`, formatCurrency(calc.fanCost)],
      ["Power Sockets (15A)",      `${calc.pCount} pts`, formatCurrency(calc.powerCost)],
      ["AC Dedicated Circuits",    `${calc.aCount} pts`, formatCurrency(calc.acCost)],
      ["Geyser Circuits",          `${calc.gCount} pts`, formatCurrency(calc.geyserCost)],
      ["Distribution Board & MCBs","1 set (ISI)",        formatCurrency(calc.boardCost)],
    ];
    if (calc.inverterCost > 0) rows.push(["Inverter / UPS Backup Wiring", "Dedicated phase/neutral", formatCurrency(calc.inverterCost)]);
    if (calc.evCost > 0) rows.push(["EV Charger Point (20A/32A)", "4-6 sqmm + RCCB/MCB", formatCurrency(calc.evCost)]);
    if (calc.earthingCost > 0) rows.push(["Earthing Pit (IS 3043)", "Copper/GI plate earthing", formatCurrency(calc.earthingCost)]);
    if (includeGst) {
      rows.push(["Subtotal (Excl. GST)", "Before tax", formatCurrency(calc.subtotal)]);
      rows.push(["GST (18%)", "Indicative tax", formatCurrency(calc.gstAmount)]);
    }
    const specs = [
      `City / Market Tier: ${calc.cityLabel} | GST: ${includeGst ? "Included (18%)" : "Excluded"}`,
      `Brand Tier: ${QUALITY_OPTIONS[quality].name}`,
    ];
    downloadSpreadsheetPDF(`Electrical-Estimate`, ["Component","Quantity / Spec","Cost"], rows, includeGst ? "TOTAL ESTIMATE (INCL. GST)" : "TOTAL ESTIMATE (EXCL. GST)", formatCurrency(calc.total), specs);
  };

  const fields = [
    { label: "Light / Plug Points (6A)", icon: "far fa-lightbulb", val: lightPoints, set: setLightPoints, hint: "~3–4 per room" },
    { label: "Fan Points",               icon: "fas fa-fan",        val: fanPoints,   set: setFanPoints,   hint: "1–2 per room" },
    { label: "Power Sockets (15A)",      icon: "fas fa-plug",       val: powerPoints, set: setPowerPoints, hint: "Kitchen, utility" },
    { label: "AC Dedicated Circuits",    icon: "fas fa-snowflake",  val: acPoints,    set: setAcPoints,    hint: "1 per AC unit"  },
    { label: "Geyser Circuits",          icon: "fas fa-fire-flame-simple", val: geyserPoints, set: setGeyserPoints, hint: "1 per bathroom" },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

      {/* ── Left ── */}
      <div className="space-y-5">
        <Card title="⚡ Electrical Point Estimator">
          <div className="mb-4">
            <IndiaLocationGstBar
              cityKey={cityKey}
              onCityChange={setCityKey}
              includeGst={includeGst}
              onGstChange={setIncludeGst}
            />
          </div>
          <div className="grid grid-cols-1 gap-4">
            {fields.map((f, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gray-50 rounded-xl flex items-center justify-center flex-shrink-0">
                  <i className={`${f.icon} text-primary`}></i>
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-bold text-gray-700 mb-1">{f.label} <span className="text-gray-400 font-normal">({f.hint})</span></label>
                  <input type="number" value={f.val} onChange={e => f.set(e.target.value)} min="0"
                    className="w-full p-2.5 border-2 border-gray-200 rounded-lg text-sm focus:border-primary outline-none bg-white disabled:bg-gray-50" />
                </div>
              </div>
            ))}
          </div>

          {/* Quality */}
          <div className="mt-5">
            <label className="block text-sm font-bold text-gray-700 mb-2">Switch & Wire Quality</label>
            <div className="space-y-2">
              {Object.entries(QUALITY_OPTIONS).map(([k, v]) => (
                <label key={k} className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${quality === k ? "border-primary bg-primary/5" : "border-gray-200 hover:border-gray-300"}`}>
                  <input type="radio" name="eq" value={k} checked={quality === k} onChange={() => setQuality(k as any)} className="text-primary" />
                  <span className="text-sm font-semibold text-gray-800">{v.name}</span>
                  <span className="ml-auto text-xs text-gray-400">×{v.factor.toFixed(1)}</span>
                </label>
              ))}
            </div>
          </div>

          {/* India-specific Add-Ons */}
          <div className="mt-5 pt-4 border-t border-gray-100 space-y-2.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-600">
              Essential Indian Home Add-Ons
            </label>
            <label className="flex items-start gap-2.5 text-xs cursor-pointer">
              <input type="checkbox" checked={includeInverter} onChange={(e) => setIncludeInverter(e.target.checked)} className="mt-0.5 rounded text-primary" />
              <span><strong>Inverter / UPS Backup Wiring</strong> (+₹14,000 base; wiring only)</span>
            </label>
            <label className="flex items-start gap-2.5 text-xs cursor-pointer">
              <input type="checkbox" checked={includeEvCharger} onChange={(e) => setIncludeEvCharger(e.target.checked)} className="mt-0.5 rounded text-primary" />
              <span><strong>EV Charger Dedicated Circuit</strong> (+₹9,500 base; 4–6 sqmm + RCCB)</span>
            </label>
            <label className="flex items-start gap-2.5 text-xs cursor-pointer">
              <input type="checkbox" checked={includeEarthing} onChange={(e) => setIncludeEarthing(e.target.checked)} className="mt-0.5 rounded text-primary" />
              <span><strong>Copper / GI Earthing Pit (IS 3043)</strong> (+₹12,000 base)</span>
            </label>
          </div>
        </Card>

        {/* Wiring Guide */}
        <Card title="🔌 Wiring Reference">
          <div className="space-y-3">
            {WIRING_TYPES.map((w, i) => (
              <div key={i} className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-gray-800 text-sm">{w.type}</span>
                  <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">{w.size}</span>
                </div>
                <p className="text-xs text-primary font-medium mb-1">{w.brand}</p>
                <p className="text-xs text-gray-500">{w.note}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* ── Right ── */}
      <div className="space-y-5">
        {calc.total > 0 ? (
          <>
            {/* Tab Switcher */}
            <div className="flex gap-2 flex-wrap">
              {(["result","load","safety"] as const).map(tab => (
                <button key={tab} onClick={() => setActiveTab(tab)}
                  className={`px-3 py-2 rounded-lg text-xs font-bold capitalize transition-all ${activeTab === tab ? "bg-secondary text-white" : "bg-white text-gray-500 border border-gray-200 hover:bg-gray-50"}`}>
                  {tab === "result" ? "💰 Cost Estimate" : tab === "load" ? "🔋 Load Guide" : "🛡 Safety Rules"}
                </button>
              ))}
            </div>

            {activeTab === "result" && (
          <Card title="Electrical Estimate" className="border-primary/20">
                <div className="text-center py-4 bg-gray-50 rounded-xl mb-5">
                  <p className="text-xs font-bold text-gray-400 uppercase">
                    Total Electrical Estimate ({includeGst ? "Incl. 18% GST" : "Excl. GST"})
                  </p>
                  <h2 className="text-4xl font-extrabold text-secondary">{formatCurrency(calc.total)}</h2>
                  <p className="text-xs text-gray-500 mt-1">{calc.cityLabel}</p>
                </div>
                <div className="overflow-x-auto rounded-xl border border-gray-100 mb-5">
                  <table className="w-full text-sm min-w-0">
                    <thead className="bg-gray-50 text-xs text-gray-500 uppercase font-bold">
                      <tr>
                        <th className="px-4 py-2 text-left">Component</th>
                        <th className="px-4 py-2 text-center">Qty</th>
                        <th className="px-4 py-2 text-right">Cost</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {[
                        { label: "Lights & Plugs (6A)", qty: `${calc.lCount} pts`, cost: calc.lightCost },
                        { label: "Fan Points",          qty: `${calc.fCount} pts`, cost: calc.fanCost   },
                        { label: "Power Sockets (15A)", qty: `${calc.pCount} pts`, cost: calc.powerCost },
                        { label: "AC Circuits",         qty: `${calc.aCount} pts`, cost: calc.acCost    },
                        { label: "Geyser Circuits",     qty: `${calc.gCount} pts`, cost: calc.geyserCost},
                        { label: "Distribution Board",  qty: "1 set",              cost: calc.boardCost  },
                        ...(calc.inverterCost > 0 ? [{ label: "Inverter / UPS Wiring", qty: "1 set", cost: calc.inverterCost }] : []),
                        ...(calc.evCost > 0 ? [{ label: "EV Charger Circuit", qty: "1 set", cost: calc.evCost }] : []),
                        ...(calc.earthingCost > 0 ? [{ label: "Earthing Pit (IS 3043)", qty: "1 pit", cost: calc.earthingCost }] : []),
                      ].map((r, i) => (
                        <tr key={i}><td className="px-4 py-2">{r.label}</td><td className="px-4 py-2 text-center text-gray-500">{r.qty}</td><td className="px-4 py-2 text-right font-semibold">{formatCurrency(r.cost)}</td></tr>
                      ))}
                      {includeGst && (
                        <>
                          <tr className="bg-gray-50/70 font-semibold">
                            <td className="px-4 py-2">Subtotal (Excl. GST)</td>
                            <td className="px-4 py-2 text-center text-gray-400">-</td>
                            <td className="px-4 py-2 text-right">{formatCurrency(calc.subtotal)}</td>
                          </tr>
                          <tr className="bg-amber-50/70 font-semibold text-amber-900">
                            <td className="px-4 py-2">GST (18%)</td>
                            <td className="px-4 py-2 text-center">-</td>
                            <td className="px-4 py-2 text-right">{formatCurrency(calc.gstAmount)}</td>
                          </tr>
                        </>
                      )}
                    </tbody>
                  </table>
                </div>
                <div className="h-52 mb-5">
                  <Chart data={{ "Wiring & Conduit": calc.subtotal * 0.35, "Switches & Sockets": calc.subtotal * 0.27, "Labor": calc.laborPart, "DB / Earthing": calc.subtotal * 0.10 }} colors={CHART_COLORS} />
                </div>
                <div className="p-3 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs text-zinc-600 dark:text-zinc-400 mb-4">
                  <i className="fas fa-info-circle mr-1 text-primary"></i> Estimate covers wiring, conduits, switches, sockets, MCBs and labor. Does not include light fixtures, fans, ACs or heavy appliances.
                </div>
                <div className="space-y-3 mt-4">
                  <WhatsAppShareButton
                    title="Electrical Point Estimate"
                    total={formatCurrency(calc.total)}
                    details={[
                      { label: "Light/Plug Points", value: `${calc.lCount} pts` },
                      { label: "Fan Points", value: `${calc.fCount} pts` },
                      { label: "Power Sockets", value: `${calc.pCount} pts` },
                      { label: "AC Circuits", value: `${calc.aCount} pts` },
                      { label: "Geyser Circuits", value: `${calc.gCount} pts` },
                    ]}
                    className="w-full"
                    buttonText="Share Electrical Quote via WhatsApp"
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <button onClick={handleDownloadPDF} disabled={isDownloading} className="flex items-center justify-center gap-2 py-3 bg-white dark:bg-zinc-900 border-2 border-secondary dark:border-zinc-700 text-secondary dark:text-zinc-100 font-bold rounded-xl hover:bg-secondary dark:hover:bg-zinc-800 hover:text-white transition-all cursor-pointer">
                      <i className={`fas ${isDownloading ? "fa-spinner fa-spin" : "fa-file-pdf"}`}></i> Export PDF
                    </button>
                    <button onClick={handleSave} disabled={isSaving} className="flex items-center justify-center gap-2 py-3 bg-primary text-white dark:text-zinc-950 font-bold rounded-xl hover:bg-primary-hover transition-all cursor-pointer">
                      <i className={`fas ${isSaving ? "fa-spinner fa-spin" : "fa-save"}`}></i> Save Project
                    </button>
                  </div>
                </div>
              </Card>
            )}

            {activeTab === "load" && (
              <Card title="Appliance Load Reference">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-gray-50 text-gray-500 uppercase font-bold">
                      <tr>
                        <th className="px-3 py-2 text-left">Appliance</th>
                        <th className="px-3 py-2 text-right">Current</th>
                        <th className="px-3 py-2 text-right">Circuit</th>
                        <th className="px-3 py-2 text-right hidden sm:table-cell">Capacity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {LOAD_GUIDE.map((l, i) => (
                        <tr key={i} className="hover:bg-gray-50">
                          <td className="px-3 py-2 font-medium text-gray-800">{l.appliance}</td>
                          <td className="px-3 py-2 text-right text-gray-500">{l.current}</td>
                          <td className="px-3 py-2 text-right"><span className="bg-primary/10 text-primary font-bold px-1.5 py-0.5 rounded text-xs">{l.circuit}</span></td>
                          <td className="px-3 py-2 text-right text-gray-400 hidden sm:table-cell">{l.qty}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}

            {activeTab === "safety" && (
              <Card title="Electrical Safety Rules">
                <div className="space-y-3">
                  {SAFETY_TIPS.map((s, i) => (
                    <div key={i} className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
                      <i className={`${s.icon} ${s.color} mt-0.5 flex-shrink-0`}></i>
                      <p className="text-xs text-gray-700 leading-relaxed">{s.tip}</p>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200 p-12 text-center text-gray-400 min-h-[400px]">
            <i className="fas fa-bolt text-4xl mb-4 text-gray-300"></i>
            <p className="font-medium">Enter point counts to view estimate</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ElectricalCalculator;