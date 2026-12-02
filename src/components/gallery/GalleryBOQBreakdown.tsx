"use client";

import React from "react";

export interface GalleryBOQItem {
  label: string;
  amount: number;
  icon: string;
}

interface GalleryBOQBreakdownProps {
  title: string;
  items: GalleryBOQItem[];
}

export default function GalleryBOQBreakdown({
  title,
  items,
}: GalleryBOQBreakdownProps) {
  if (!items || items.length === 0) return null;

  return (
    <details className="group rounded-xl border border-amber-200/70 dark:border-amber-900/40 bg-white/80 dark:bg-zinc-900/70">
      <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-slate-800 dark:text-zinc-200 select-none">
        <span className="flex items-center gap-2">
          <i className="fas fa-chevron-right text-[10px] text-amber-600 transition-transform duration-200 group-open:rotate-90"></i>
          <span>{title}</span>
        </span>
        <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
          View Turnkey Split
        </span>
      </summary>
      <div className="px-3.5 pb-3 pt-2 border-t border-amber-100 dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
        {items.map((item) => (
          <div
            key={item.label}
            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50/80 dark:bg-zinc-800/50"
          >
            <span className="text-slate-600 dark:text-zinc-300 flex items-center gap-1.5 truncate">
              <i className={`fas ${item.icon} text-[10px] text-amber-600/80 shrink-0`}></i>
              <span className="truncate">{item.label}</span>
            </span>
            <span className="font-bold text-slate-900 dark:text-zinc-100 font-mono shrink-0">
              ₹{item.amount.toLocaleString("en-IN")}
            </span>
          </div>
        ))}
      </div>
    </details>
  );
}
