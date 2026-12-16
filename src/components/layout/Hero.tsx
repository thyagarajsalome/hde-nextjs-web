"use client";
import React from "react";
import Image from "next/image";
import Link from "next/link";
import { useGSAPHeroParallax } from "../../hooks/useGSAP";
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
    badge: "2026 Indian CPWD & Market Rates • Free Tools",
    headline: "Calculate House Construction & Interior Costs in Minutes",
    subtitle:
      "Instant turnkey civil estimates, home loan EMI comparisons, doors & windows, plumbing, and solar subsidy calculators.",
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
    badge: "2026 USA Contractor & Remodel Benchmarks • Free Tools",
    headline: "Plan USA Home Building, Remodeling & Real Estate Costs",
    subtitle:
      "Compare rent vs. buy wealth, estimate framing, flooring, and barndominium budgets, or preview real floors in 3D.",
    imageUrl: "/images/hero/hero-usa.webp",
    imageAlt: "Home Design English - USA Real Estate & Remodel Cost Estimator",
    primaryCtaLabel: "Launch Free Calculators",
    secondaryCta: { label: "3D Flooring Visualizer", href: "/flooring-visualizer" },
    quickTools: [
      { id: "usa-rent-vs-buy", label: "Rent vs. Buy", icon: "fas fa-balance-scale" },
      { id: "usa-flooring", label: "Flooring Cost", icon: "fas fa-layer-group" },
      { id: "usa-barndominium", label: "Barndominium", icon: "fas fa-warehouse" },
      { id: "usa-framing", label: "Framing & Drywall", icon: "fas fa-hammer" },
    ],
  },
  AE: {
    badge: "Dubai Real Estate & DLD Closing Benchmarks • Free Tools",
    headline: "Calculate Dubai DLD Fees, Mortgage EMI & Rental Yield",
    subtitle:
      "Evaluate 4% DLD transfer fees, RERA service charges, and net ROI across 15+ top freehold Dubai communities.",
    imageUrl: "/images/hero/hero-uae.webp",
    imageAlt: "Home Design English - Dubai Property & Investment Calculator",
    primaryCtaLabel: "Calculate DLD & ROI",
    secondaryCta: { label: "Partner Agent Directory", href: "/dubai-property/partners" },
    quickTools: [
      { href: "#tools", label: "DLD & Mortgage Calc", icon: "fas fa-calculator" },
      { href: "#areas", label: "Compare 15+ Dubai Areas", icon: "fas fa-map-marked-alt" },
      { href: "/dubai-property/partners/jvc", label: "JVC Market & Agents", icon: "fas fa-building" },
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

  // Parallax effect for the container and content
  useGSAPHeroParallax("#home", ".hero-content");

  // Always render immediately from SSR default (no blank null flash waiting on /api/geo)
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
    <section
      id="home"
      className="relative w-full min-h-[290px] sm:min-h-[340px] lg:min-h-[380px] py-8 sm:py-10 overflow-clip flex items-center bg-[#0f2042]"
    >
      {/* Background Banner — eagerly loaded for optimal LCP */}
      <div className="absolute inset-0">
        <Image
          src={config.imageUrl}
          alt={config.imageAlt}
          fill
          priority
          fetchPriority="high"
          loading="eager"
          sizes="100vw"
          quality={85}
          className="object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#071126]/90 via-[#0f2042]/80 to-[#0f2042]/50"
          aria-hidden="true"
        />
      </div>

      {/* Above-the-fold Value Proposition & Quick-Start CTAs */}
      <div className="hero-content relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/20 backdrop-blur-sm text-amber-300 text-[11px] sm:text-xs font-bold tracking-wide">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
            <span>{config.badge}</span>
          </div>

          <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-black text-white tracking-tight leading-[1.12]">
            {config.headline}
          </h1>

          <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
            {config.subtitle}
          </p>

          {/* Primary + Secondary CTAs */}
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
              className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-[#c5a059] hover:bg-[#b38e47] text-white font-black text-xs sm:text-sm uppercase tracking-wider shadow-lg transition-all cursor-pointer"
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
              className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold text-xs sm:text-sm backdrop-blur-sm transition-all no-underline"
            >
              <span>{config.secondaryCta.label}</span>
              <i className="fas fa-arrow-right text-xs" />
            </Link>
          </div>

          {/* 1-Click Quick-Jump Calculator Chips */}
          <div className="pt-2 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300 mr-1">
              Popular:
            </span>
            {config.quickTools.map((tool) =>
              tool.href && !tool.href.startsWith("#") ? (
                <Link
                  key={tool.label}
                  href={tool.href}
                  onClick={() => handleQuickToolClick(tool)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/30 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition-colors no-underline"
                >
                  <i className={`${tool.icon} text-[#c5a059] text-[11px]`} />
                  <span>{tool.label}</span>
                </Link>
              ) : (
                <button
                  key={tool.label}
                  type="button"
                  onClick={() => handleQuickToolClick(tool)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/30 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  <i className={`${tool.icon} text-[#c5a059] text-[11px]`} />
                  <span>{tool.label}</span>
                </button>
              )
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
