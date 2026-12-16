"use client";
import React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRegion } from "../../context/RegionContext";
import { trackEvent } from "../../lib/analytics";

type ActiveRegion = "IN" | "US" | "AE";

interface QuickToolItem {
  id?: string;
  href?: string;
  label: string;
  icon: string;
}

interface HeroRegionConfig {
  badge: string;
  headline: string;
  subtitle: string;
  imageUrl: string;
  imageAlt: string;
  primaryCtaLabel: string;
  secondaryCta: { label: string; href: string };
  quickTools: QuickToolItem[];
}

const HERO_CONFIG: Record<ActiveRegion, HeroRegionConfig> = {
  IN: {
    badge: "2026 India CPWD & Market Rates • Free",
    headline: "House Construction & Interior Cost Calculator",
    subtitle:
      "Get instant turnkey civil budgets, home loan EMI plans, doors & windows, plumbing, and solar subsidy estimates.",
    imageUrl: "/images/hero/hero-india.webp",
    imageAlt: "Home Design English - India House Construction & Interior Calculator",
    primaryCtaLabel: "Start Free Estimate",
    secondaryCta: { label: "Browse House Plans", href: "/plans" },
    quickTools: [
      { id: "construction", label: "Civil Construction", icon: "fas fa-home" },
      { id: "india-emi", label: "Home Loan EMI", icon: "fas fa-university" },
      { id: "doors-windows", label: "Doors & Windows", icon: "fas fa-door-open" },
      { id: "india-solar", label: "Rooftop Solar", icon: "fas fa-solar-panel" },
    ],
  },
  US: {
    badge: "2026 USA Contractor & Remodel Rates • Free",
    headline: "USA Home Building & Remodel Cost Estimator",
    subtitle:
      "Compare rent vs. buy equity, estimate framing, flooring, and barndominium costs, or preview real rooms in 3D.",
    imageUrl: "/images/hero/hero-usa.webp",
    imageAlt: "Home Design English - USA Real Estate & Remodel Cost Estimator",
    primaryCtaLabel: "Launch Calculators",
    secondaryCta: { label: "3D Flooring Visualizer", href: "/flooring-visualizer" },
    quickTools: [
      { id: "usa-rent-vs-buy", label: "Rent vs. Buy", icon: "fas fa-balance-scale" },
      { id: "usa-flooring", label: "Flooring Cost", icon: "fas fa-layer-group" },
      { id: "usa-barndominium", label: "Barndominium", icon: "fas fa-warehouse" },
      { id: "usa-framing", label: "Framing & Drywall", icon: "fas fa-hammer" },
    ],
  },
  AE: {
    badge: "Dubai DLD Fees & Investment Benchmarks • Free",
    headline: "Dubai Property Cost, Mortgage & Yield Calculator",
    subtitle:
      "Calculate 4% DLD transfer fees, RERA service charges, and net rental yield across 15+ freehold communities.",
    imageUrl: "/images/hero/hero-uae.webp",
    imageAlt: "Home Design English - Dubai Property & Investment Calculator",
    primaryCtaLabel: "Calculate DLD & ROI",
    secondaryCta: { label: "Partner Directory", href: "/dubai-property/partners" },
    quickTools: [
      { href: "#tools", label: "DLD & Mortgage Calc", icon: "fas fa-calculator" },
      { href: "#areas", label: "Compare 15+ Areas", icon: "fas fa-map-marked-alt" },
      { href: "/dubai-property/partners/jvc", label: "JVC Partners", icon: "fas fa-building" },
      { href: "/dubai-property/partners", label: "List Your Agency", icon: "fas fa-handshake" },
    ],
  },
};

export interface HeroProps {
  initialBanners?: unknown[];
  initialRegion?: ActiveRegion;
}

export default function Hero({ initialRegion = "IN" }: HeroProps) {
  const { region } = useRegion();

  // Render immediately from SSR default (no blank null flash waiting on /api/geo)
  const effectiveRegion: ActiveRegion =
    region === "US" || region === "AE" || region === "IN" ? region : initialRegion;
  const config = HERO_CONFIG[effectiveRegion];

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleQuickToolClick = (tool: QuickToolItem) => {
    trackEvent("hero_quick_tool_clicked", {
      tool_id: tool.id || tool.href || tool.label,
      tool_label: tool.label,
      region: effectiveRegion,
    });

    if (tool.id && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("hde:select-calc", { detail: { calcId: tool.id } }));
      scrollToSection("tools");
      return;
    }

    if (tool.href?.startsWith("#")) {
      scrollToSection(tool.href.slice(1));
    }
  };

  return (
    <div
      id="home"
      className="bg-white dark:bg-zinc-950 border-b border-gray-200/80 dark:border-zinc-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
          {/* Left Column: Clean, High-Contrast Copy & Quick Actions */}
          <div className="hero-content lg:col-span-6 space-y-4 text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
              <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
              <span>{config.badge}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-[38px] font-black text-[#0f2042] dark:text-zinc-100 tracking-tight leading-[1.15]">
              {config.headline}
            </h1>

            <p className="text-sm sm:text-base text-slate-600 dark:text-zinc-300 leading-relaxed max-w-xl">
              {config.subtitle}
            </p>

            {/* Primary & Secondary Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  trackEvent("hero_cta_clicked", {
                    cta: "primary_start_estimate",
                    region: effectiveRegion,
                  });
                  scrollToSection("tools");
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-[#c5a059] hover:bg-[#b38e47] text-white font-bold text-sm shadow-sm transition-colors cursor-pointer"
              >
                <span>{config.primaryCtaLabel}</span>
                <i className="fas fa-arrow-down text-xs" />
              </button>

              <Link
                href={config.secondaryCta.href}
                onClick={() =>
                  trackEvent("hero_cta_clicked", {
                    cta: "secondary_explore",
                    href: config.secondaryCta.href,
                    region: effectiveRegion,
                  })
                }
                className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-[#0f2042] dark:text-zinc-100 font-bold text-sm transition-colors no-underline"
              >
                <span>{config.secondaryCta.label}</span>
                <i className="fas fa-arrow-right text-xs" />
              </Link>
            </div>

            {/* Clean Quick-Jump Tool Pills */}
            <div className="pt-1 flex flex-wrap items-center gap-2">
              {config.quickTools.map((tool) =>
                tool.href && !tool.href.startsWith("#") ? (
                  <Link
                    key={tool.label}
                    href={tool.href}
                    onClick={() => handleQuickToolClick(tool)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-[#fdfbf7] dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-slate-200 hover:border-[#c5a059] dark:border-zinc-800 text-xs font-semibold text-slate-700 dark:text-zinc-200 transition-colors no-underline"
                  >
                    <i className={`${tool.icon} text-[#c5a059] text-[11px]`} />
                    <span>{tool.label}</span>
                  </Link>
                ) : (
                  <button
                    key={tool.label}
                    type="button"
                    onClick={() => handleQuickToolClick(tool)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-[#fdfbf7] dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-slate-200 hover:border-[#c5a059] dark:border-zinc-800 text-xs font-semibold text-slate-700 dark:text-zinc-200 transition-colors cursor-pointer"
                  >
                    <i className={`${tool.icon} text-[#c5a059] text-[11px]`} />
                    <span>{tool.label}</span>
                  </button>
                )
              )}
            </div>
          </div>

          {/* Right Column: Clean, Unfiltered Showcase Image (No Overlay/Tint) */}
          <div className="lg:col-span-6">
            <div className="relative aspect-[16/9] w-full rounded-2xl overflow-clip border border-gray-200 dark:border-zinc-800 shadow-md bg-slate-100 dark:bg-zinc-900">
              <Image
                src={config.imageUrl}
                alt={config.imageAlt}
                fill
                priority
                fetchPriority="high"
                loading="eager"
                sizes="(max-width: 1024px) 100vw, 50vw"
                quality={85}
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
