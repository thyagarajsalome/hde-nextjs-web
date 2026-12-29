"use client";
// src/features/construction/DoorsWindowsCalculator.tsx
import React, { useState, useEffect, useMemo } from "react";
import { useProjectActions } from "../../hooks/useProjectActions";
import { formatCurrency } from "../../utils/currency";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import Chart from "../../components/ui/Chart";
import WhatsAppShareButton from "../../components/ui/WhatsAppShareButton";
import IndiaLocationGstBar from "../../components/india/IndiaLocationGstBar";
import { applyIndiaAdjustment, DEFAULT_INDIA_GST_RATE } from "../../data/indiaRates";

interface DoorsWindowsCalculatorProps {
  hasPaid?: boolean;
}

const doorFrameTypes = {
  sal:     { name: "Sal / Honne Wood Chaukhat", rate: 4200,  desc: "Seasoned hardwood frame for bedrooms & internal doors" },
  wpc:     { name: "WPC Waterproof Frame",      rate: 3800,  desc: "Termite-proof & waterproof — ideal for bathrooms/utility" },
  granite: { name: "Granite / Pressed Steel",   rate: 3200,  desc: "Low-maintenance modern frame for budget builds" },
  teak:    { name: "CP / Burma Teak Frame",     rate: 14000, desc: "Heavy solid teak main-door chaukhat with architrave" },
} as const;

const doorShutterTypes = {
  flush: { name: "Flush Door Shutter (Laminate)", rate: 4200,  desc: "Standard waterproof flush shutter with 1mm laminate" },
  panel: { name: "Moulded Panel Shutter",         rate: 6500,  desc: "Decorative moulded panel shutter for bedrooms" },
  teak:  { name: "Solid Teak Main Shutter",       rate: 28000, desc: "Carved solid teak shutter for entrance doors" },
} as const;

const windowTypes = {
  aluminum: { name: "Aluminum Frame (Powder Coated)", rate: 450,  desc: "Budget sliding window with 5mm clear glass" },
  upvc:     { name: "UPVC Frame (Soundproof)",        rate: 600,  desc: "Multi-chamber UPVC profile with 6mm toughened glass" },
  wood:     { name: "Wooden Frame (Hardwood)",        rate: 1200, desc: "Traditional solid wood frame with brass fittings" },
} as const;

const WINDOW_ADDON_RATES = {
  mesh:  140, // SS 304 / pleated mosquito mesh per sq.ft
  grill: 220, // MS bright/square bar safety grill (painted) per sq.ft
} as const;

const CHART_COLORS = ["#d97706", "#b45309", "#2563eb", "#10b981", "#64748b"];

const DoorsWindowsCalculator: React.FC<DoorsWindowsCalculatorProps> = ({ hasPaid }) => {
  const { saveProject, downloadSpreadsheetPDF, isSaving, isDownloading } = useProjectActions("doors-windows");

  const [doorCount, setDoorCount] = useState("6");
  const [doorFrameType, setDoorFrameType] = useState<keyof typeof doorFrameTypes>("sal");
  const [doorType, setDoorType] = useState<keyof typeof doorShutterTypes>("flush");
  const [windowCount, setWindowCount] = useState("5");
  const [windowWidth, setWindowWidth] = useState("5");
  const [windowHeight, setWindowHeight] = useState("4");
  const [windowType, setWindowType] = useState<keyof typeof windowTypes>("upvc");
  const [includeHardware, setIncludeHardware] = useState(true);
  const [includeMesh, setIncludeMesh] = useState(true);
  const [includeGrill, setIncludeGrill] = useState(true);
  const [cityKey, setCityKey] = useState("national");
  const [includeGst, setIncludeGst] = useState(false);

  // Sync to/from localStorage for builder funnel connection
  useEffect(() => {
    if (typeof window !== "undefined") {
      const sharedArea = window.localStorage.getItem("hde_shared_area");
      if (sharedArea) {
        const areaNum = parseFloat(sharedArea) || 0;
        if (areaNum > 0) {
          setDoorCount(Math.max(3, Math.round(areaNum / 200)).toString());
          setWindowCount(Math.max(3, Math.round(areaNum / 250)).toString());
        }
      }
    }
  }, []);

  const calc = useMemo(() => {
    const numDoors = parseInt(doorCount) || 0;
    const baseFrame = numDoors * doorFrameTypes[doorFrameType].rate;
    const baseShutter = numDoors * doorShutterTypes[doorType].rate;

    const numWindows = parseInt(windowCount) || 0;
    const width = parseFloat(windowWidth) || 0;
    const height = parseFloat(windowHeight) || 0;
    const wArea = numWindows * width * height;
    const baseWindow = Math.round(wArea * windowTypes[windowType].rate);

    // Standard mortise locks, SS hinges, tower bolts & stoppers
    const baseHardware = includeHardware ? (numDoors * 2500 + numWindows * 600) : 0;
    const baseMesh = includeMesh ? Math.round(wArea * WINDOW_ADDON_RATES.mesh) : 0;
    const baseGrill = includeGrill ? Math.round(wArea * WINDOW_ADDON_RATES.grill) : 0;

    const rawSubtotal = baseFrame + baseShutter + baseWindow + baseHardware + baseMesh + baseGrill;
    // Standard Indian joinery & fenestration split: ~80% material + ~20% carpentry/fabrication/fixing labor
    const adj = applyIndiaAdjustment({
      materialCost: rawSubtotal * 0.80,
      laborCost: rawSubtotal * 0.20,
      cityKey,
      includeGst,
      gstRate: DEFAULT_INDIA_GST_RATE,
    });
    const combinedFactor = rawSubtotal > 0 ? adj.subtotal / rawSubtotal : 1;

    const frameCost = Math.round(baseFrame * combinedFactor);
    const shutterCost = Math.round(baseShutter * combinedFactor);
    const doorCost = frameCost + shutterCost;
    const windowCost = Math.round(baseWindow * combinedFactor);
    const hardwareCost = Math.round(baseHardware * combinedFactor);
    const meshCost = Math.round(baseMesh * combinedFactor);
    const grillCost = Math.round(baseGrill * combinedFactor);
    const subtotal = doorCost + windowCost + hardwareCost + meshCost + grillCost;
    const gstAmount = includeGst ? Math.round(subtotal * DEFAULT_INDIA_GST_RATE) : 0;
    const totalCost = subtotal + gstAmount;

    return {
      cityLabel: adj.city.label,
      numDoors,
      numWindows,
      frameCost,
      shutterCost,
      doorCost,
      windowCost,
      hardwareCost,
      meshCost,
      grillCost,
      subtotal,
      gstAmount,
      totalCost,
      totalWindowArea: wArea,
    };
  }, [doorCount, doorFrameType, doorType, windowCount, windowWidth, windowHeight, windowType, includeHardware, includeMesh, includeGrill, cityKey, includeGst]);

  const { doorCost, windowCost, hardwareCost, meshCost, grillCost, totalCost, totalWindowArea } = calc;

  const chartData: Record<string, number> = useMemo(() => {
    if (calc.subtotal <= 0) return {} as Record<string, number>;
    const data: Record<string, number> = {
      "Door Frames": calc.frameCost,
      "Door Shutters": calc.shutterCost,
      "Windows (Profile + Glass)": calc.windowCost,
    };
    if (calc.hardwareCost > 0) {
      data["Hardware & Locks"] = calc.hardwareCost;
    }
    if (calc.meshCost + calc.grillCost > 0) {
      data["Mesh & MS Grills"] = calc.meshCost + calc.grillCost;
    }
    return data;
  }, [calc]);

  const handleDownloadPDF = () => {
    const rows: [string, string, string, string][] = [
      ["Door Frames (Chaukhat)", `${calc.numDoors} units (${doorFrameTypes[doorFrameType].name})`, `₹${doorFrameTypes[doorFrameType].rate}/unit`, formatCurrency(calc.frameCost)],
      ["Door Shutters", `${calc.numDoors} units (${doorShutterTypes[doorType].name})`, `₹${doorShutterTypes[doorType].rate}/unit`, formatCurrency(calc.shutterCost)],
      ["Windows (Frame + Glass)", `${calc.numWindows} units (${totalWindowArea} sq.ft)`, `₹${windowTypes[windowType].rate}/sq.ft`, formatCurrency(windowCost)],
    ];

    if (hardwareCost > 0) {
      rows.push(["Hardware & Ironmongery", `${calc.numDoors} mortise locks + SS hinges`, "Godrej / Europa spec", formatCurrency(hardwareCost)]);
    }
    if (meshCost > 0) {
      rows.push(["Mosquito Mesh Track", `${totalWindowArea} sq.ft`, `₹${WINDOW_ADDON_RATES.mesh}/sq.ft`, formatCurrency(meshCost)]);
    }
    if (grillCost > 0) {
      rows.push(["MS Safety Grills", `${totalWindowArea} sq.ft`, `₹${WINDOW_ADDON_RATES.grill}/sq.ft`, formatCurrency(grillCost)]);
    }
    if (includeGst) {
      rows.push(["Subtotal (Excl. GST)", "Before tax", "-", formatCurrency(calc.subtotal)]);
      rows.push(["GST (18%)", "Indicative tax", "18%", formatCurrency(calc.gstAmount)]);
    }

    const specs = [
      `City / Market Tier: ${calc.cityLabel} | GST: ${includeGst ? "Included (18%)" : "Excluded"}`,
      `Doors: ${doorFrameTypes[doorFrameType].name} + ${doorShutterTypes[doorType].name}`,
      `Windows: ${windowTypes[windowType].name} (${totalWindowArea} sq.ft)`,
      `Add-ons: Hardware ${includeHardware ? "Yes" : "No"} | Mesh ${includeMesh ? "Yes" : "No"} | MS Grill ${includeGrill ? "Yes" : "No"}`,
    ];

    downloadSpreadsheetPDF(
      `Doors-Windows-Estimate`,
      ["Component", "Takeoff Details", "Base Rate Spec", "Estimated Cost"],
      rows,
      includeGst ? "TOTAL ESTIMATE (INCL. GST)" : "TOTAL ESTIMATE (EXCL. GST)",
      formatCurrency(totalCost),
      specs
    );
  };

  const handleSave = () => {
    if (totalCost > 0) {
      saveProject(
        {
          doorCount,
          doorFrameType,
          doorType,
          windowCount,
          windowWidth,
          windowHeight,
          windowType,
          includeHardware,
          includeMesh,
          includeGrill,
          cityKey,
          includeGst,
          breakdown: calc,
        },
        totalCost
      );
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
      {/* LEFT COLUMN: Inputs & Selection */}
      <section className="space-y-6">
        <Card title="🚪 Doors & Windows Estimator">
          <div className="space-y-6">
            <IndiaLocationGstBar
              cityKey={cityKey}
              onCityChange={setCityKey}
              includeGst={includeGst}
              onGstChange={setIncludeGst}
            />

            {/* Doors Section */}
            <div className="p-4 bg-gray-50/80 dark:bg-zinc-800/40 rounded-2xl border border-gray-200 dark:border-zinc-800 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-gray-700 dark:text-zinc-200 uppercase tracking-wider flex items-center gap-2">
                  <i className="fas fa-door-closed text-[#c5a059]"></i>
                  <span>Doors Specification (Frame + Shutter)</span>
                </h4>
                <span className="text-[11px] font-bold text-amber-600 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-full">
                  ₹{(doorFrameTypes[doorFrameType].rate + doorShutterTypes[doorType].rate).toLocaleString()}/door
                </span>
              </div>

              <Input
                label="Number of Doors"
                icon="fas fa-hashtag"
                type="number"
                min="1"
                value={doorCount}
                onChange={(e) => setDoorCount(e.target.value)}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-zinc-300 uppercase tracking-wider mb-2">
                    Door Frame (Chaukhat)
                  </label>
                  <select
                    value={doorFrameType}
                    onChange={(e) => setDoorFrameType(e.target.value as keyof typeof doorFrameTypes)}
                    className="w-full p-3 border-2 border-gray-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-zinc-950 text-gray-800 dark:text-zinc-100 text-sm focus:border-primary outline-none"
                  >
                    {Object.entries(doorFrameTypes).map(([key, { name, rate }]) => (
                      <option key={key} value={key} className="dark:bg-zinc-950">
                        {name} (₹{rate.toLocaleString()})
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-gray-400 dark:text-zinc-500 mt-1">{doorFrameTypes[doorFrameType].desc}</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-zinc-300 uppercase tracking-wider mb-2">
                    Door Shutter
                  </label>
                  <select
                    value={doorType}
                    onChange={(e) => setDoorType(e.target.value as keyof typeof doorShutterTypes)}
                    className="w-full p-3 border-2 border-gray-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-zinc-950 text-gray-800 dark:text-zinc-100 text-sm focus:border-primary outline-none"
                  >
                    {Object.entries(doorShutterTypes).map(([key, { name, rate }]) => (
                      <option key={key} value={key} className="dark:bg-zinc-950">
                        {name} (₹{rate.toLocaleString()})
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-gray-400 dark:text-zinc-500 mt-1">{doorShutterTypes[doorType].desc}</p>
                </div>
              </div>
            </div>

            {/* Windows Section */}
            <div className="p-4 bg-gray-50/80 dark:bg-zinc-800/40 rounded-2xl border border-gray-200 dark:border-zinc-800 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-gray-700 dark:text-zinc-200 uppercase tracking-wider flex items-center gap-2">
                  <i className="fas fa-table-cells-large text-blue-500"></i>
                  <span>Windows Specification</span>
                </h4>
                <span className="text-[11px] font-bold text-blue-600 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded-full">
                  ₹{windowTypes[windowType].rate}/sq.ft
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  label="Total Windows"
                  icon="fas fa-hashtag"
                  type="number"
                  min="1"
                  value={windowCount}
                  onChange={(e) => setWindowCount(e.target.value)}
                />
                <Input
                  label="Avg Width (ft)"
                  icon="fas fa-arrows-left-right"
                  type="number"
                  step="0.5"
                  value={windowWidth}
                  onChange={(e) => setWindowWidth(e.target.value)}
                />
                <Input
                  label="Avg Height (ft)"
                  icon="fas fa-arrows-up-down"
                  type="number"
                  step="0.5"
                  value={windowHeight}
                  onChange={(e) => setWindowHeight(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-zinc-300 uppercase tracking-wider mb-2">
                  Window Profile &amp; Frame
                </label>
                <select
                  value={windowType}
                  onChange={(e) => setWindowType(e.target.value as keyof typeof windowTypes)}
                  className="w-full p-3 border-2 border-gray-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-zinc-950 text-gray-800 dark:text-zinc-100 text-sm focus:border-primary outline-none"
                >
                  {Object.entries(windowTypes).map(([key, { name }]) => (
                    <option key={key} value={key} className="dark:bg-zinc-950">
                      {name}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-gray-400 dark:text-zinc-500 mt-1.5">{windowTypes[windowType].desc}</p>
              </div>
            </div>

            {/* Hardware, Mosquito Mesh & MS Safety Grill Toggles */}
            <div className="p-4 bg-gray-50 dark:bg-zinc-800/50 rounded-2xl border border-gray-200 dark:border-zinc-800 space-y-3">
              <p className="text-xs font-black text-gray-700 dark:text-zinc-200 uppercase tracking-wider">
                India Standard Add-ons
              </p>

              <label className="flex items-start cursor-pointer gap-3">
                <input
                  type="checkbox"
                  checked={includeHardware}
                  onChange={(e) => setIncludeHardware(e.target.checked)}
                  className="mt-0.5 w-4 h-4 text-primary rounded border-gray-300 focus:ring-primary cursor-pointer"
                />
                <div>
                  <span className="text-gray-800 dark:text-zinc-200 font-semibold text-xs block">
                    Mortise Locks, Heavy SS Hinges &amp; Tower Bolts
                  </span>
                  <span className="text-[11px] text-gray-400 dark:text-zinc-500 block">
                    Godrej/Europa locks (₹2,500/door) + window fasteners (₹600/window)
                  </span>
                </div>
              </label>

              <label className="flex items-start cursor-pointer gap-3">
                <input
                  type="checkbox"
                  checked={includeMesh}
                  onChange={(e) => setIncludeMesh(e.target.checked)}
                  className="mt-0.5 w-4 h-4 text-primary rounded border-gray-300 focus:ring-primary cursor-pointer"
                />
                <div>
                  <span className="text-gray-800 dark:text-zinc-200 font-semibold text-xs block">
                    Mosquito Mesh Sliding Track (+₹{WINDOW_ADDON_RATES.mesh}/sq.ft base)
                  </span>
                  <span className="text-[11px] text-gray-400 dark:text-zinc-500 block">
                    SS 304 / pleated insect screen matched to {totalWindowArea} sq.ft window area
                  </span>
                </div>
              </label>

              <label className="flex items-start cursor-pointer gap-3">
                <input
                  type="checkbox"
                  checked={includeGrill}
                  onChange={(e) => setIncludeGrill(e.target.checked)}
                  className="mt-0.5 w-4 h-4 text-primary rounded border-gray-300 focus:ring-primary cursor-pointer"
                />
                <div>
                  <span className="text-gray-800 dark:text-zinc-200 font-semibold text-xs block">
                    MS Safety Grills (+₹{WINDOW_ADDON_RATES.grill}/sq.ft base)
                  </span>
                  <span className="text-[11px] text-gray-400 dark:text-zinc-500 block">
                    10–12mm square/bright bar steel grill with primer &amp; enamel paint
                  </span>
                </div>
              </label>
            </div>
          </div>
        </Card>
      </section>

      {/* RIGHT COLUMN: Results & Infographic Donut Chart Wheel */}
      <section className="space-y-6">
        <Card title="📊 Cost Breakdown & Infographic">
          <div>
            {/* Total Banner */}
            <div className="text-center py-6 bg-gradient-to-b from-[#c5a059]/10 to-transparent rounded-2xl border border-[#c5a059]/20 mb-6">
              <p className="text-gray-500 dark:text-zinc-400 text-xs font-bold uppercase tracking-wider mb-1">
                Total Estimated Doors &amp; Windows Cost ({includeGst ? "Incl. 18% GST" : "Excl. GST"})
              </p>
              <h2 className="text-4xl sm:text-5xl font-black text-secondary dark:text-zinc-100 tracking-tight">
                {formatCurrency(totalCost)}
              </h2>
              <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1.5 font-medium">
                {calc.cityLabel} · <strong className="text-gray-800 dark:text-zinc-200">{doorCount} Doors</strong> +{" "}
                <strong className="text-gray-800 dark:text-zinc-200">{windowCount} Windows ({totalWindowArea} sq.ft)</strong>
              </p>
            </div>

            {/* Itemized BOQ Breakdown Table */}
            <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-zinc-800 mb-6">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 dark:bg-zinc-800/60 text-xs text-gray-500 dark:text-zinc-400 uppercase font-bold">
                  <tr>
                    <th className="px-4 py-2 text-left">Item</th>
                    <th className="px-4 py-2 text-center">Qty</th>
                    <th className="px-4 py-2 text-right">Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">
                  <tr>
                    <td className="px-4 py-2 font-medium">Door Frames ({doorFrameTypes[doorFrameType].name})</td>
                    <td className="px-4 py-2 text-center text-gray-500">{calc.numDoors}</td>
                    <td className="px-4 py-2 text-right font-semibold">{formatCurrency(calc.frameCost)}</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 font-medium">Door Shutters ({doorShutterTypes[doorType].name})</td>
                    <td className="px-4 py-2 text-center text-gray-500">{calc.numDoors}</td>
                    <td className="px-4 py-2 text-right font-semibold">{formatCurrency(calc.shutterCost)}</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 font-medium">Windows ({windowTypes[windowType].name})</td>
                    <td className="px-4 py-2 text-center text-gray-500">{totalWindowArea} sq.ft</td>
                    <td className="px-4 py-2 text-right font-semibold">{formatCurrency(windowCost)}</td>
                  </tr>
                  {hardwareCost > 0 && (
                    <tr>
                      <td className="px-4 py-2 font-medium">Hardware &amp; Mortise Locks</td>
                      <td className="px-4 py-2 text-center text-gray-500">{calc.numDoors}D / {calc.numWindows}W</td>
                      <td className="px-4 py-2 text-right font-semibold">{formatCurrency(hardwareCost)}</td>
                    </tr>
                  )}
                  {meshCost > 0 && (
                    <tr>
                      <td className="px-4 py-2 font-medium">Mosquito Mesh Track</td>
                      <td className="px-4 py-2 text-center text-gray-500">{totalWindowArea} sq.ft</td>
                      <td className="px-4 py-2 text-right font-semibold">{formatCurrency(meshCost)}</td>
                    </tr>
                  )}
                  {grillCost > 0 && (
                    <tr>
                      <td className="px-4 py-2 font-medium">MS Safety Grills</td>
                      <td className="px-4 py-2 text-center text-gray-500">{totalWindowArea} sq.ft</td>
                      <td className="px-4 py-2 text-right font-semibold">{formatCurrency(grillCost)}</td>
                    </tr>
                  )}
                  {includeGst && (
                    <>
                      <tr className="bg-gray-50/70 dark:bg-zinc-800/40 font-semibold">
                        <td className="px-4 py-2">Subtotal (Excl. GST)</td>
                        <td className="px-4 py-2 text-center text-gray-400">-</td>
                        <td className="px-4 py-2 text-right">{formatCurrency(calc.subtotal)}</td>
                      </tr>
                      <tr className="bg-amber-50/70 dark:bg-amber-950/30 font-semibold text-amber-900 dark:text-amber-300">
                        <td className="px-4 py-2">GST (18%)</td>
                        <td className="px-4 py-2 text-center">-</td>
                        <td className="px-4 py-2 text-right">{formatCurrency(calc.gstAmount)}</td>
                      </tr>
                    </>
                  )}
                </tbody>
              </table>
            </div>

            {/* 📊 INFOGRAPHIC DONUT CHART BREAKDOWN */}
            <div className="p-4 sm:p-5 rounded-2xl bg-gray-50/80 dark:bg-zinc-800/40 border border-gray-200 dark:border-zinc-800 mb-6">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-xs font-black text-gray-700 dark:text-zinc-200 uppercase tracking-wider flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#c5a059]"></span>
                  <span>Cost Distribution Infographic</span>
                </h4>
                <span className="text-[11px] font-bold text-[#c5a059] bg-[#c5a059]/15 px-2.5 py-0.5 rounded-full">
                  Visual Cost Wheel
                </span>
              </div>

              {/* Chart Wheel Container */}
              <div className="h-64 my-2 flex items-center justify-center">
                <Chart data={chartData} colors={CHART_COLORS} />
              </div>

              {/* Stat Pills Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-4 border-t border-gray-200/70 dark:border-zinc-800 text-center">
                <div className="p-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800">
                  <span className="text-[10px] text-gray-400 block font-semibold">Doors Total</span>
                  <span className="text-xs font-black text-amber-700 dark:text-amber-400 font-mono block mt-0.5">
                    {formatCurrency(doorCost)}
                  </span>
                  <span className="text-[9px] text-gray-500 font-bold">
                    {calc.subtotal > 0 ? `${Math.round((doorCost / calc.subtotal) * 100)}%` : "0%"}
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800">
                  <span className="text-[10px] text-gray-400 block font-semibold">Windows</span>
                  <span className="text-xs font-black text-blue-700 dark:text-blue-400 font-mono block mt-0.5">
                    {formatCurrency(windowCost)}
                  </span>
                  <span className="text-[9px] text-gray-500 font-bold">
                    {calc.subtotal > 0 ? `${Math.round((windowCost / calc.subtotal) * 100)}%` : "0%"}
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800">
                  <span className="text-[10px] text-gray-400 block font-semibold">Hardware</span>
                  <span className="text-xs font-black text-emerald-700 dark:text-emerald-400 font-mono block mt-0.5">
                    {formatCurrency(hardwareCost)}
                  </span>
                  <span className="text-[9px] text-gray-500 font-bold">
                    {calc.subtotal > 0 ? `${Math.round((hardwareCost / calc.subtotal) * 100)}%` : "0%"}
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800">
                  <span className="text-[10px] text-gray-400 block font-semibold">Mesh + Grill</span>
                  <span className="text-xs font-black text-slate-700 dark:text-slate-300 font-mono block mt-0.5">
                    {formatCurrency(meshCost + grillCost)}
                  </span>
                  <span className="text-[9px] text-gray-500 font-bold">
                    {calc.subtotal > 0 ? `${Math.round(((meshCost + grillCost) / calc.subtotal) * 100)}%` : "0%"}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Material Takeoff Badges */}
            <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 mb-6">
              <h4 className="text-xs font-black text-gray-700 dark:text-zinc-300 uppercase tracking-wider mb-3 flex items-center gap-2">
                <i className="fas fa-boxes-stacked text-[#c5a059]"></i>
                <span>Specification Takeoff Summary</span>
              </h4>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                  <span className="text-[10px] font-bold text-gray-500 uppercase block">Total Doors</span>
                  <span className="text-base sm:text-lg font-black text-amber-800 dark:text-amber-300 mt-0.5 block">
                    {doorCount} Sets
                  </span>
                  <span className="text-[10px] text-gray-400 block truncate">{doorShutterTypes[doorType].name}</span>
                </div>
                <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20">
                  <span className="text-[10px] font-bold text-gray-500 uppercase block">Glazing Area</span>
                  <span className="text-base sm:text-lg font-black text-blue-800 dark:text-blue-300 mt-0.5 block">
                    {totalWindowArea} sq.ft
                  </span>
                  <span className="text-[10px] text-gray-400 block">{windowCount} Window Units</span>
                </div>
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                  <span className="text-[10px] font-bold text-gray-500 uppercase block">Security / Mesh</span>
                  <span className="text-base sm:text-lg font-black text-emerald-800 dark:text-emerald-300 mt-0.5 block">
                    {includeGrill ? "Grill" : "No Grill"}
                  </span>
                  <span className="text-[10px] text-gray-400 block">{includeMesh ? "Mesh Incl." : "No Mesh"}</span>
                </div>
              </div>
            </div>

            {/* Actions: WhatsApp Share, PDF Download, Save */}
            <div className="space-y-3.5 pt-2">
              <WhatsAppShareButton
                title="Doors & Windows Estimate"
                total={formatCurrency(totalCost)}
                details={[
                  { label: "City Tier", value: calc.cityLabel },
                  { label: "Door Frames", value: `${calc.numDoors} (${doorFrameTypes[doorFrameType].name})` },
                  { label: "Door Shutters", value: `${calc.numDoors} (${doorShutterTypes[doorType].name})` },
                  { label: "Windows", value: `${calc.numWindows} (${windowTypes[windowType].name}, ${totalWindowArea} sq.ft)` },
                  { label: "Hardware & Locks", value: includeHardware ? "Included" : "Excluded" },
                  { label: "Mosquito Mesh", value: includeMesh ? "Included" : "Excluded" },
                  { label: "MS Safety Grills", value: includeGrill ? "Included" : "Excluded" },
                  { label: "GST", value: includeGst ? "Included (18%)" : "Excluded" },
                ]}
                variant="primary"
                buttonText="Share on WhatsApp"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={handleDownloadPDF}
                  disabled={isDownloading || totalCost <= 0}
                  className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl font-bold text-sm bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-gray-800 dark:text-zinc-100 transition cursor-pointer disabled:opacity-50"
                >
                  <i className={`fas ${isDownloading ? "fa-spinner fa-spin" : "fa-file-pdf"} text-red-500`}></i>
                  <span>Download BOQ PDF</span>
                </button>

                <button
                  onClick={handleSave}
                  disabled={isSaving || totalCost <= 0}
                  className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl font-bold text-sm bg-secondary hover:bg-secondary/90 text-white transition shadow-sm cursor-pointer disabled:opacity-50"
                >
                  <i className={`fas ${isSaving ? "fa-spinner fa-spin" : "fa-floppy-disk"} text-primary`}></i>
                  <span>Save Estimate</span>
                </button>
              </div>
            </div>
          </div>
        </Card>
      </section>
    </div>
  );
};

export default DoorsWindowsCalculator;