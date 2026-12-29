"use client";

import React from "react";
import {
  DEFAULT_INDIA_GST_RATE,
  INDIA_CITY_MULTIPLIERS,
  INDIA_RATES_UPDATED,
  getIndiaCityMultiplier,
} from "@/data/indiaRates";

interface IndiaLocationGstBarProps {
  cityKey: string;
  onCityChange: (key: string) => void;
  includeGst: boolean;
  onGstChange: (checked: boolean) => void;
  gstRate?: number;
}

export default function IndiaLocationGstBar({
  cityKey,
  onCityChange,
  includeGst,
  onGstChange,
  gstRate = DEFAULT_INDIA_GST_RATE,
}: IndiaLocationGstBarProps) {
  const city = getIndiaCityMultiplier(cityKey);
  const gstPct = Math.round(gstRate * 100);

  return (
    <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-zinc-800/60 border border-amber-200/80 dark:border-zinc-700 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-[11px] font-bold uppercase tracking-wider text-[#0f2042] dark:text-[#c5a059] flex items-center gap-1.5">
          <i className="fas fa-location-dot text-xs"></i>
          <span>City / Market Rate Tier</span>
        </label>
        <span className="text-[10px] font-semibold text-slate-500 dark:text-zinc-400">
          Indicative {INDIA_RATES_UPDATED} Rates
        </span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
        <select
          value={city.key}
          onChange={(e) => onCityChange(e.target.value)}
          aria-label="Select Indian city or tier for local rate adjustment"
          className="flex-1 px-3 py-2 text-xs font-semibold rounded-lg border border-amber-300/80 dark:border-zinc-600 bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer"
        >
          {INDIA_CITY_MULTIPLIERS.map((item) => (
            <option key={item.key} value={item.key}>
              {item.label} ({item.tier})
            </option>
          ))}
        </select>

        <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white dark:bg-zinc-900 border border-amber-300/80 dark:border-zinc-600 cursor-pointer select-none shrink-0 text-xs font-bold text-slate-800 dark:text-zinc-200">
          <input
            type="checkbox"
            checked={includeGst}
            onChange={(e) => onGstChange(e.target.checked)}
            className="w-4 h-4 text-primary rounded border-gray-300 focus:ring-primary cursor-pointer"
          />
          <span>Include GST ({gstPct}%)</span>
        </label>
      </div>

      <p className="text-[10px] text-slate-600 dark:text-zinc-400 m-0">
        Applied factors: <strong>Material ×{city.materialFactor.toFixed(2)}</strong> ·{" "}
        <strong>Labor ×{city.laborFactor.toFixed(2)}</strong>
        {includeGst ? ` · GST +${gstPct}% added` : " · Prices shown excl. GST"}
      </p>
    </div>
  );
}
