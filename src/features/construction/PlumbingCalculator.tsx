"use client";
import React, { useState, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import Chart from "../../components/ui/Chart";
import { useUser } from "../../context/UserContext";
import { useProjectActions } from "../../hooks/useProjectActions";
import { Card } from "../../components/ui/Card";
import { formatCurrency } from "../../utils/currency";
import WhatsAppShareButton from "../../components/ui/WhatsAppShareButton";
import IndiaLocationGstBar from "../../components/india/IndiaLocationGstBar";
import { applyIndiaAdjustment, DEFAULT_INDIA_GST_RATE } from "../../data/indiaRates";

// ── Constants ──────────────────────────────────────────────────────────────────
const UNIT_RATES = {
  kitchen:    { name: "Kitchen (Sink + Taps + Drain)", rate: 13000 },
  commonBath: { name: "Common Bathroom (Basic)",        rate: 28000 },
  masterBath: { name: "Master Bathroom (Premium)",      rate: 50000 },
};

const TANK_OPTIONS = {
  "500L":  { label: "500L Tank + 0.5HP Pump",  desc: "1–2 bathrooms, compact home",              rate: 18000 },
  "1000L": { label: "1000L 3-Layer + 0.5HP",   desc: "2–3 bathrooms, standard Indian home",      rate: 26000 },
  "2000L": { label: "2000L Tank + 1HP Pump",   desc: "4+ bathrooms / duplex / joint family",     rate: 39000 },
} as const;

const PIPE_TIERS = {
  economy:  { name: "UPVC (Cold) + Standard SWR",     desc: "Budget cold-water lines",              pipeFactor: 0.90 },
  standard: { name: "CPVC (IS 15778) + ISI SWR",      desc: "Hot & cold supply (recommended)",      pipeFactor: 1.00 },
  premium:  { name: "Heavy-Duty CPVC + Acoustic SWR", desc: "Low-noise drainage for multi-storey",  pipeFactor: 1.18 },
} as const;

const SOLAR_OPTIONS = {
  "200": { label: "200 LPD (Family of 3–4)", rate: 28000 },
  "300": { label: "300 LPD (Family of 5–6)", rate: 45000 },
} as const;

const QUALITY_OPTIONS = {
  basic:    { name: "Basic (PVC / Chrome-plated)",      factor: 0.8 },
  standard: { name: "Standard (Jaguar / Parryware)",    factor: 1.0 },
  premium:  { name: "Premium (Grohe / Kohler / Jaquar)",factor: 1.8 },
};

const CHART_COLORS = ["#c5a059", "#0f2042", "#5c473c", "#0e7490"];

const PIPE_TYPES = [
  { type: "CPVC Pipe",   brand: "Ashirvad / Supreme / Finolex", size: "½\" to 2\"", use: "Hot & cold water supply (recommended for India)", note: "Temperature resistant up to 93°C. IS 15778 certified. Preferred for all internal plumbing." },
  { type: "UPVC Pipe",   brand: "Prince / Astral / Jain",       size: "½\" to 4\"", use: "Cold water supply and drainage",                   note: "Cost-effective for cold water. Not suitable for hot water lines." },
  { type: "GI Pipe",     brand: "Tata Steel / Surya",            size: "½\" to 3\"", use: "Overhead tank outlets, main supply line",         note: "Galvanised iron. Heavy, durable, but corrodes over 15–20 years. Avoid for internal use." },
  { type: "HDPE Pipe",   brand: "Supreme / Jain Irrigation",     size: "¾\" to 6\"", use: "Underground & sump connections",                  note: "Best for underground runs. Flexible, corrosion-proof. IS 4984 certified." },
  { type: "SWR Pipe",    brand: "Finolex / Wavin / Prince",      size: "75mm to 160mm", use: "Soil, waste & rainwater drainage",             note: "Structured Wall Ring (SWR) — for drain / waste water only. NOT for supply lines." },
];

const FIXTURE_BRANDS = [
  { category: "Economy",  brands: ["Hindware Basic","Cera Melody","Parryware Budget"],           range: "₹3,000–8,000 per bathroom set"  },
  { category: "Mid-Range",brands: ["Parryware","Cera","Jaquar Budget","American Standard"],       range: "₹8,000–20,000 per bathroom set" },
  { category: "Premium",  brands: ["Jaquar (Kubix/Ornamix)","Grohe","Hansgrohe","Kohler"],        range: "₹25,000–1,00,000+ per bathroom" },
];

const WATER_TIPS = [
  { icon: "fas fa-tint-slash",   title: "Dual-flush Toilets",     body: "Save up to 40% water vs single-flush. 3L/6L options. Look for BEE 5-star rated products." },
  { icon: "fas fa-shower",       title: "Low-flow Showerheads",   body: "Aerating showerheads use 6–8 litres/min vs 15–20 litres/min standard. No perceived difference in shower experience." },
  { icon: "fas fa-faucet",       title: "Aerator Tap Fittings",   body: "Mix air with water flow. Reduces flow to 4–6 L/min without pressure loss. Cheap add-on upgrade." },
  { icon: "fas fa-recycle",      title: "Grey-water Recycling",   body: "Route bathroom wash-basin and shower water to garden or toilet flush. Saves 30–40% of total household water usage." },
  { icon: "fas fa-thermometer",  title: "Tankless Geysers",       body: "Instant geysers eliminate standby heat loss. For a family of 4, saves ₹1,500–2,500/yr on electricity vs storage geyser." },
  { icon: "fas fa-wrench",       title: "Pressure Regulator",     body: "Install a PRV (Pressure Reducing Valve) if municipal supply pressure exceeds 3 bar. Prevents fixture wear and leaks." },
];

// ── Component ──────────────────────────────────────────────────────────────────
const PlumbingCalculator: React.FC = () => {
  const { hasPaid }  = useUser();
  const { saveProject, downloadSpreadsheetPDF, isSaving, isDownloading } = useProjectActions("plumbing");

  const [kitchens,      setKitchens]      = useState("1");
  const [commonBaths,   setCommonBaths]   = useState("2");
  const [masterBaths,   setMasterBaths]   = useState("1");
  const [includeMotor,  setIncludeMotor]  = useState(true);
  const [tankSize,      setTankSize]      = useState<keyof typeof TANK_OPTIONS>("1000L");
  const [pipeTier,      setPipeTier]      = useState<keyof typeof PIPE_TIERS>("standard");
  const [includeSolar,  setIncludeSolar]  = useState(false);
  const [solarSize,     setSolarSize]     = useState<keyof typeof SOLAR_OPTIONS>("200");
  const [quality,       setQuality]       = useState<keyof typeof QUALITY_OPTIONS>("standard");
  const [cityKey,       setCityKey]       = useState("national");
  const [includeGst,    setIncludeGst]    = useState(false);
  const [activeTab,     setActiveTab]     = useState<"result"|"pipes"|"water">("result");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const searchParams = new URLSearchParams(window.location.search);
      const qKitchens = searchParams.get("kitchens");
      const qCommon = searchParams.get("commonBaths");
      const qMaster = searchParams.get("masterBaths");
      if (qKitchens) setKitchens(qKitchens);
      if (qCommon) setCommonBaths(qCommon);
      if (qMaster) setMasterBaths(qMaster);
    }
  }, []);

  const calc = useMemo(() => {
    const kCount = parseInt(kitchens)    || 0;
    const cCount = parseInt(commonBaths) || 0;
    const mCount = parseInt(masterBaths) || 0;
    const f      = QUALITY_OPTIONS[quality].factor;
    const pipeF  = PIPE_TIERS[pipeTier].pipeFactor;
    // Piping accounts for ~30% of room plumbing base cost; adjust only that portion for pipe tier
    const roomPipeAdj = 0.70 + 0.30 * pipeF;

    const baseKitchen    = kCount * UNIT_RATES.kitchen.rate    * f * roomPipeAdj;
    const baseCommonBath = cCount * UNIT_RATES.commonBath.rate * f * roomPipeAdj;
    const baseMasterBath = mCount * UNIT_RATES.masterBath.rate * f * roomPipeAdj;
    const baseMotor      = includeMotor ? TANK_OPTIONS[tankSize].rate : 0;
    const baseSolar      = includeSolar ? SOLAR_OPTIONS[solarSize].rate : 0;

    const rawSubtotal = baseKitchen + baseCommonBath + baseMasterBath + baseMotor + baseSolar;
    // Standard Indian plumbing split: ~75% material (fixtures, pipes, tank, solar) + ~25% plumber labor
    const adj = applyIndiaAdjustment({
      materialCost: rawSubtotal * 0.75,
      laborCost: rawSubtotal * 0.25,
      cityKey,
      includeGst,
      gstRate: DEFAULT_INDIA_GST_RATE,
    });
    const combinedFactor = rawSubtotal > 0 ? adj.subtotal / rawSubtotal : 1;

    const kitchenCost    = Math.round(baseKitchen * combinedFactor);
    const commonBathCost = Math.round(baseCommonBath * combinedFactor);
    const masterBathCost = Math.round(baseMasterBath * combinedFactor);
    const motorCost      = Math.round(baseMotor * combinedFactor);
    const solarCost      = Math.round(baseSolar * combinedFactor);
    const subtotal       = kitchenCost + commonBathCost + masterBathCost + motorCost + solarCost;
    const gstAmount      = includeGst ? Math.round(subtotal * DEFAULT_INDIA_GST_RATE) : 0;
    const total          = subtotal + gstAmount;

    const roomSubtotal   = kitchenCost + commonBathCost + masterBathCost;
    const utilitiesCost  = motorCost + solarCost;

    return {
      cityLabel: adj.city.label,
      kitchenCost,
      commonBathCost,
      masterBathCost,
      motorCost,
      solarCost,
      roomSubtotal,
      utilitiesCost,
      materialPart: adj.materialAdjusted,
      laborPart: adj.laborAdjusted,
      subtotal,
      gstAmount,
      total,
      kCount,
      cCount,
      mCount,
    };
  }, [kitchens, commonBaths, masterBaths, includeMotor, tankSize, pipeTier, includeSolar, solarSize, quality, cityKey, includeGst]);

  const handleSave = () => {
    if (calc.total > 0) {
      saveProject(
        { kitchens, commonBaths, masterBaths, includeMotor, tankSize, pipeTier, includeSolar, solarSize, quality, cityKey, includeGst, breakdown: calc },
        calc.total
      );
    }
  };

  const handleDownloadPDF = () => {
    const rows: [string,string,string][] = [
      ["Kitchen / Utility",          `${calc.kCount} unit(s)`, formatCurrency(calc.kitchenCost)],
      ["Common Bathrooms",           `${calc.cCount} unit(s)`, formatCurrency(calc.commonBathCost)],
      ["Master Bathrooms (Premium)", `${calc.mCount} unit(s)`, formatCurrency(calc.masterBathCost)],
    ];
    if (calc.motorCost > 0) rows.push([`Overhead Tank + Motor (${tankSize})`, TANK_OPTIONS[tankSize].label, formatCurrency(calc.motorCost)]);
    if (calc.solarCost > 0) rows.push([`Solar Water Heater (${solarSize} LPD)`, "Collector + tank + hot-water loop", formatCurrency(calc.solarCost)]);
    if (includeGst) {
      rows.push(["Subtotal (Excl. GST)", "Before tax", formatCurrency(calc.subtotal)]);
      rows.push(["GST (18%)", "Indicative tax", formatCurrency(calc.gstAmount)]);
    }
    const specs = [
      `City / Market Tier: ${calc.cityLabel} | GST: ${includeGst ? "Included (18%)" : "Excluded"}`,
      `Fixtures: ${QUALITY_OPTIONS[quality].name}`,
      `Piping System: ${PIPE_TIERS[pipeTier].name}`,
      `Tank / Pump: ${includeMotor ? TANK_OPTIONS[tankSize].label : "Not included"} | Solar: ${includeSolar ? `${solarSize} LPD` : "Not included"}`,
    ];
    downloadSpreadsheetPDF(
      `Plumbing-Estimate`,
      ["Item","Quantity / Spec","Cost"],
      rows,
      includeGst ? "TOTAL ESTIMATE (INCL. GST)" : "TOTAL ESTIMATE (EXCL. GST)",
      formatCurrency(calc.total),
      specs
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

      {/* ── Left ── */}
      <div className="space-y-5">
        <Card title="🚿 Whole-House Civil Plumbing Calculator">
          {/* Bathroom Remodel Link (Eliminates Redundancy) */}
          <div className="p-3.5 rounded-xl bg-cyan-50 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-800/40 text-xs mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 text-cyan-800 dark:text-cyan-300">
              <i className="fas fa-info-circle text-cyan-600 shrink-0"></i>
              <span className="text-[11px]">
                Looking to renovate a <strong>single bathroom</strong> with waterproofing, wall tiles &amp; glass partition?
              </span>
            </div>
            <Link
              href="/?region=IN&calc=india-bathroom#tools"
              className="inline-flex items-center gap-1 font-bold text-cyan-700 dark:text-cyan-400 hover:underline shrink-0 text-xs"
            >
              <span>Bathroom Renovation Calculator →</span>
            </Link>
          </div>

          <div className="space-y-4">
            <IndiaLocationGstBar
              cityKey={cityKey}
              onCityChange={setCityKey}
              includeGst={includeGst}
              onGstChange={setIncludeGst}
            />

            {[
              { label: "Kitchens / Utility Rooms", icon: "fas fa-utensils", val: kitchens,    set: setKitchens,    info: `₹${(UNIT_RATES.kitchen.rate/1000).toFixed(0)}k/unit — Sink, mixer tap, drain` },
              { label: "Master Bathrooms",          icon: "fas fa-bath",     val: masterBaths, set: setMasterBaths, info: `₹${(UNIT_RATES.masterBath.rate/1000).toFixed(0)}k/unit — Full set, premium fittings` },
              { label: "Common Bathrooms",          icon: "fas fa-toilet",   val: commonBaths, set: setCommonBaths, info: `₹${(UNIT_RATES.commonBath.rate/1000).toFixed(0)}k/unit — Standard fittings` },
            ].map((f, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-10 h-10 bg-cyan-50 rounded-xl flex items-center justify-center flex-shrink-0">
                  <i className={`${f.icon} text-cyan-600`}></i>
                </div>
                <div className="flex-1">
                  <label className="block text-xs font-bold text-gray-700 mb-0.5">{f.label}</label>
                  <p className="text-xs text-gray-400 mb-1">{f.info}</p>
                  <input type="number" min="0" value={f.val} onChange={e => f.set(e.target.value)}
                    className="w-full p-2.5 border-2 border-gray-200 rounded-lg text-sm focus:border-primary outline-none bg-white disabled:bg-gray-50" />
                </div>
              </div>
            ))}

            {/* Motor & Tank */}
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-100 space-y-3">
              <label className="flex items-center cursor-pointer gap-3 select-none">
                <input type="checkbox" checked={includeMotor} onChange={e => setIncludeMotor(e.target.checked)}
                  className="w-5 h-5 text-primary rounded border-gray-300 focus:ring-primary accent-primary cursor-pointer" />
                <div>
                  <span className="text-sm font-bold text-gray-700">Include Overhead Tank &amp; Motor Pump</span>
                  <p className="text-xs text-gray-400">{TANK_OPTIONS[tankSize].desc}</p>
                </div>
                <span className="ml-auto text-sm font-bold text-primary">{formatCurrency(TANK_OPTIONS[tankSize].rate)}</span>
              </label>
              {includeMotor && (
                <div className="grid grid-cols-3 gap-2 pt-1">
                  {(Object.keys(TANK_OPTIONS) as Array<keyof typeof TANK_OPTIONS>).map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setTankSize(size)}
                      className={`py-2 px-2 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                        tankSize === size
                          ? "bg-secondary text-white border-secondary"
                          : "bg-white text-gray-700 border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Solar Water Heater */}
            <div className="p-4 bg-amber-50/60 rounded-xl border border-amber-200/70 space-y-3">
              <label className="flex items-center cursor-pointer gap-3 select-none">
                <input type="checkbox" checked={includeSolar} onChange={e => setIncludeSolar(e.target.checked)}
                  className="w-5 h-5 text-primary rounded border-gray-300 focus:ring-primary accent-primary cursor-pointer" />
                <div>
                  <span className="text-sm font-bold text-gray-700">Solar Water Heater &amp; Hot-Water Loop</span>
                  <p className="text-xs text-gray-500">Solar collector + insulated CPVC hot-water return line</p>
                </div>
                <span className="ml-auto text-sm font-bold text-primary">{formatCurrency(SOLAR_OPTIONS[solarSize].rate)}</span>
              </label>
              {includeSolar && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {(Object.keys(SOLAR_OPTIONS) as Array<keyof typeof SOLAR_OPTIONS>).map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSolarSize(size)}
                      className={`py-2 px-2 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                        solarSize === size
                          ? "bg-secondary text-white border-secondary"
                          : "bg-white text-gray-700 border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      {SOLAR_OPTIONS[size].label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Piping System Tier */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Piping System Tier (CPVC / UPVC / SWR)</label>
              <div className="space-y-2">
                {(Object.entries(PIPE_TIERS) as Array<[keyof typeof PIPE_TIERS, (typeof PIPE_TIERS)[keyof typeof PIPE_TIERS]]>).map(([k, v]) => (
                  <label key={k} className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${pipeTier === k ? "border-cyan-600 bg-cyan-50/50" : "border-gray-200 hover:border-gray-300"}`}>
                    <input type="radio" name="pipeTier" value={k} checked={pipeTier === k} onChange={() => setPipeTier(k)} className="text-cyan-600" />
                    <div>
                      <span className="block text-sm font-semibold text-gray-800">{v.name}</span>
                      <span className="block text-[11px] text-gray-500">{v.desc}</span>
                    </div>
                    <span className="ml-auto text-xs text-gray-400">×{v.pipeFactor.toFixed(2)}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Quality */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Fixture Quality</label>
              <div className="space-y-2">
                {Object.entries(QUALITY_OPTIONS).map(([k, v]) => (
                  <label key={k} className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${quality === k ? "border-primary bg-primary/5" : "border-gray-200 hover:border-gray-300"}`}>
                    <input type="radio" name="pq" value={k} checked={quality === k} onChange={() => setQuality(k as any)} className="text-primary" />
                    <span className="text-sm font-semibold text-gray-800">{v.name}</span>
                    <span className="ml-auto text-xs text-gray-400">×{v.factor.toFixed(1)}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* Fixture Brand Guide */}
        <Card title="🏷 Fixture Brand Guide">
          <div className="space-y-3">
            {FIXTURE_BRANDS.map((g, i) => (
              <div key={i} className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold text-gray-800 text-sm">{g.category}</span>
                  <span className="text-xs bg-primary/10 text-primary font-bold px-2 py-0.5 rounded-full">{g.range}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {g.brands.map((b, bi) => (
                    <span key={bi} className="text-xs bg-white border border-gray-200 text-gray-600 px-2 py-0.5 rounded-full">{b}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* ── Right ── */}
      <div className="space-y-5">
        {calc.total > 0 ? (
          <>
            <div className="flex gap-2 flex-wrap">
              {(["result","pipes","water"] as const).map(tab => (
                <button key={tab} onClick={() => setActiveTab(tab)}
                  className={`px-3 py-2 rounded-lg text-xs font-bold capitalize transition-all ${activeTab === tab ? "bg-secondary text-white" : "bg-white text-gray-500 border border-gray-200 hover:bg-gray-50"}`}>
                  {tab === "result" ? "💰 Cost Estimate" : tab === "pipes" ? "🔧 Pipe Types" : "💧 Water-saving Tips"}
                </button>
              ))}
            </div>

            {activeTab === "result" && (
              <Card title="Plumbing Estimate" className="border-primary/20">
                <div className="text-center py-4 bg-gray-50 rounded-xl mb-5">
                  <p className="text-xs font-bold text-gray-400 uppercase">
                    Total Plumbing Estimate ({includeGst ? "Incl. 18% GST" : "Excl. GST"})
                  </p>
                  <h2 className="text-4xl font-extrabold text-secondary">{formatCurrency(calc.total)}</h2>
                  <p className="text-xs text-gray-500 mt-1">{calc.cityLabel}</p>
                </div>
                <div className="overflow-x-auto rounded-xl border border-gray-100 mb-5">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-xs text-gray-500 uppercase font-bold">
                      <tr>
                        <th className="px-4 py-2 text-left">Item</th>
                        <th className="px-4 py-2 text-center">Qty</th>
                        <th className="px-4 py-2 text-right">Cost</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {[
                        { label: "Master Bathrooms",  qty: `${calc.mCount}`, cost: calc.masterBathCost },
                        { label: "Common Bathrooms",  qty: `${calc.cCount}`, cost: calc.commonBathCost },
                        { label: "Kitchens / Utility",qty: `${calc.kCount}`, cost: calc.kitchenCost    },
                        ...(calc.motorCost > 0 ? [{ label: `Overhead Tank & Pump (${tankSize})`, qty: "1 set", cost: calc.motorCost }] : []),
                        ...(calc.solarCost > 0 ? [{ label: `Solar Water Heater (${solarSize} LPD)`, qty: "1 set", cost: calc.solarCost }] : []),
                      ].map((r, i) => (
                        <tr key={i}><td className="px-4 py-2 font-medium">{r.label}</td><td className="px-4 py-2 text-center text-gray-500">{r.qty}</td><td className="px-4 py-2 text-right font-semibold">{formatCurrency(r.cost)}</td></tr>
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
                  <Chart
                    data={{
                      "Fixtures & Fittings": Math.round(calc.roomSubtotal * 0.45),
                      "CPVC / SWR Pipes": Math.round(calc.roomSubtotal * 0.30),
                      "Labor": calc.laborPart,
                      ...(calc.utilitiesCost > 0 ? { "Tank / Pump / Solar": Math.round(calc.utilitiesCost * 0.75) } : {}),
                    }}
                    colors={CHART_COLORS}
                  />
                </div>
                <div className="p-3 bg-cyan-50 dark:bg-cyan-950/20 border border-cyan-100 dark:border-cyan-900/50 rounded-xl text-xs text-cyan-700 dark:text-cyan-400 mb-4">
                  <i className="fas fa-info-circle mr-1 text-primary"></i> Estimate covers fixtures, {PIPE_TIERS[pipeTier].name}, and labor{includeMotor ? `, plus ${tankSize} overhead tank & pump` : ""}{includeSolar ? ` and ${solarSize} LPD solar water heater line` : ""}. Excludes water softener, RO purifier, and underground sump civil work.
                </div>
                <div className="space-y-3 mt-4">
                  <WhatsAppShareButton
                    title="Plumbing Cost Estimate"
                    total={formatCurrency(calc.total)}
                    details={[
                      { label: "City Tier", value: calc.cityLabel },
                      { label: "Master Bathrooms", value: `${calc.mCount} unit(s)` },
                      { label: "Common Bathrooms", value: `${calc.cCount} unit(s)` },
                      { label: "Kitchens", value: `${calc.kCount} unit(s)` },
                      { label: "Piping Tier", value: PIPE_TIERS[pipeTier].name },
                      { label: "Motor & Tank", value: calc.motorCost > 0 ? `${tankSize} included` : "None" },
                      { label: "Solar Heater", value: calc.solarCost > 0 ? `${solarSize} LPD` : "None" },
                      { label: "Quality Level", value: QUALITY_OPTIONS[quality].name },
                      { label: "GST", value: includeGst ? "Included (18%)" : "Excluded" },
                    ]}
                    className="w-full"
                    buttonText="Share Plumbing Quote via WhatsApp"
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

            {activeTab === "pipes" && (
              <Card title="Pipe Type Reference">
                <div className="space-y-3">
                  {PIPE_TYPES.map((p, i) => (
                    <div key={i} className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold text-gray-800 text-sm">{p.type}</span>
                        <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">{p.size}</span>
                      </div>
                      <p className="text-xs text-primary font-medium mb-1">{p.brand}</p>
                      <p className="text-xs text-gray-500 mb-1"><strong>Use:</strong> {p.use}</p>
                      <p className="text-xs text-gray-400">{p.note}</p>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {activeTab === "water" && (
              <Card title="💧 Water-saving Features">
                <div className="space-y-3">
                  {WATER_TIPS.map((t, i) => (
                    <div key={i} className="flex items-start gap-3 p-3 bg-cyan-50 rounded-xl border border-cyan-100">
                      <i className={`${t.icon} text-cyan-600 mt-0.5 flex-shrink-0`}></i>
                      <div>
                        <p className="text-sm font-bold text-gray-800">{t.title}</p>
                        <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">{t.body}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200 p-12 text-center text-gray-400 min-h-[400px]">
            <i className="fas fa-bath text-4xl mb-4 text-gray-300"></i>
            <p className="font-medium">Enter room counts to view estimate</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default PlumbingCalculator;