"use client";

import React from "react";
import Link from "next/link";
import FlooringVisualizer from "./FlooringVisualizer";
import { useRegion } from "@/context/RegionContext";

export interface FlooringFaqItem {
  question: string;
  answer: string;
}

interface FlooringVisualizerPageClientProps {
  initialIsUS?: boolean;
  faqs?: FlooringFaqItem[];
}

const MATERIAL_COMPARISON_ROWS = [
  {
    material: "Solid Hardwood (Honey Oak)",
    cost: "$8 – $12 / sq.ft",
    bestRooms: "Living Rooms, Dining, Bedrooms",
    pros: "Refinishable, timeless grain, strong resale ROI",
    lifespan: "30 – 80+ years",
  },
  {
    material: "Engineered Wood (Herringbone Walnut)",
    cost: "$7 – $11 / sq.ft",
    bestRooms: "Living Rooms, Foyers, Condos",
    pros: "Dimensionally stable over concrete slabs",
    lifespan: "20 – 40 years",
  },
  {
    material: "Waterproof LVP (Weathered Plank)",
    cost: "$5 – $7 / sq.ft",
    bestRooms: "Kitchens, Basements, Whole Home",
    pros: "100% waterproof core, pet/scratch resistant, fast click install",
    lifespan: "15 – 25 years",
  },
  {
    material: "Porcelain, Marble & Ceramic Tile",
    cost: "$6 – $12 / sq.ft",
    bestRooms: "Kitchens, Bathrooms, Entryways",
    pros: "Heatproof, moisture-proof, ideal for warm US climates",
    lifespan: "30 – 50+ years",
  },
  {
    material: "Plush & Textured Carpet",
    cost: "$3.50 – $5 / sq.ft",
    bestRooms: "Bedrooms, Family Rooms, Stairs",
    pros: "Lowest installed cost, quiet acoustics, cozy underfoot",
    lifespan: "8 – 12 years",
  },
];

const DEFAULT_FAQS: FlooringFaqItem[] = [
  {
    question: "How does the interactive room flooring visualizer work?",
    answer:
      "Select Living Room or Kitchen, then tap any finish thumbnail to preview realistic planks, grain scale, and room lighting before ordering.",
  },
  {
    question: "How much does new flooring installation cost in the USA in 2026?",
    answer:
      "Installed rates typically run $3.50–$5/sq.ft for carpet, $5–$7/sq.ft for waterproof LVP, $6–$10/sq.ft for tile, and $7–$12/sq.ft for hardwood.",
  },
];

export default function FlooringVisualizerPageClient({
  initialIsUS = false,
  faqs = DEFAULT_FAQS,
}: FlooringVisualizerPageClientProps) {
  const { region, setRegion, isReady } = useRegion();
  // Keep SSR output full & indexable on us.homedesignenglish.com instead of blocking behind a spinner
  const isUSMode = isReady ? region === "US" : initialIsUS;

  // Strictly available for USA users
  if (!isUSMode) {
    const switchToUsa = () => {
      setRegion("US");
      if (
        typeof window !== "undefined" &&
        !window.location.hostname.includes("localhost") &&
        !window.location.hostname.includes("127.0.0.1")
      ) {
        window.location.href = "https://us.homedesignenglish.com/flooring-visualizer";
      }
    };

    return (
      <div className="min-h-[65vh] bg-slate-50 flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#0f2042] flex items-center justify-center text-xl mx-auto">
            <i className="fas fa-flag-usa"></i>
          </div>
          <h1 className="text-xl font-bold text-slate-900">
            USA Interactive Flooring Visualizer
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            This room flooring visualizer and its material finishes (LVP, Honey Oak Hardwood, Carpet &amp; Tile) are exclusively tailored for US homes on{" "}
            <span className="font-semibold text-slate-800">us.homedesignenglish.com</span>.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={switchToUsa}
              className="px-4 py-2.5 rounded-xl bg-[#0f2042] hover:bg-[#1a3360] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Open in USA Mode 🇺🇸
            </button>
            <Link
              href="/"
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors no-underline"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-5xl mx-auto space-y-10">
        <header className="text-center space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-[#0f2042] border border-blue-200 text-[11px] font-bold uppercase tracking-wider">
            <i className="fas fa-layer-group text-[#c5a059]"></i>
            <span>USA Home Design Visualizer</span>
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Interactive Flooring Visualizer (LVP, Hardwood, Tile &amp; Carpet)
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto">
            Preview Honey Oak Hardwood, Herringbone Walnut, Weathered LVP, Porcelain Tile, and Wall-to-Wall Carpet side by side in real American Living Rooms and Kitchens before ordering materials.
          </p>
        </header>

        <FlooringVisualizer />

        {/* Primary Cost Estimator CTA */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Ready to Price Your Flooring Project?
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Calculate square footage with 10–15% waste factor, US installation labor, underlayment, and baseboards.
            </p>
          </div>
          <Link
            href="/?region=US&calc=usa-flooring#tools"
            className="px-5 py-2.5 rounded-xl bg-[#c5a059] hover:bg-[#b58e45] text-white font-bold text-xs sm:text-sm transition-colors no-underline whitespace-nowrap shrink-0"
          >
            Open USA Flooring Cost Estimator →
          </Link>
        </div>

        {/* 2026 Flooring Cost & Material Comparison Guide (Indexable SEO Content) */}
        <article className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="space-y-2">
            <h2 id="flooring-comparison-heading" className="text-xl sm:text-2xl font-extrabold text-slate-900">
              2026 USA Flooring Cost &amp; Material Comparison Guide
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Choosing between Luxury Vinyl Plank (LVP), engineered walnut, solid oak hardwood, porcelain tile, and carpet starts with seeing how tone and scale look against cabinetry and natural daylight. Compare installed US homeowner averages before booking contractor quotes:
            </p>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-labelledby="flooring-comparison-heading"
            className="flooring-table-wrapper rounded-xl border border-slate-200"
          >
            <table className="flooring-comparison-table text-left text-xs sm:text-sm">
              <caption className="sr-only">
                2026 USA Flooring Material Installed Costs, Best Rooms, and Lifespan Comparison
              </caption>
              <thead className="bg-slate-100 text-slate-800 text-xs uppercase tracking-wider">
                <tr>
                  <th className="p-3.5 font-bold border-b border-slate-200">Material</th>
                  <th className="p-3.5 font-bold border-b border-slate-200">Installed Cost (2026)</th>
                  <th className="p-3.5 font-bold border-b border-slate-200">Best Rooms</th>
                  <th className="p-3.5 font-bold border-b border-slate-200">Key Pros</th>
                  <th className="p-3.5 font-bold border-b border-slate-200">Lifespan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {MATERIAL_COMPARISON_ROWS.map((row) => (
                  <tr key={row.material} className="hover:bg-slate-50/70">
                    <th className="p-3.5 font-bold text-slate-900">{row.material}</th>
                    <td className="p-3.5 font-semibold text-[#0f2042]">{row.cost}</td>
                    <td className="p-3.5">{row.bestRooms}</td>
                    <td className="p-3.5">{row.pros}</td>
                    <td className="p-3.5 whitespace-nowrap">{row.lifespan}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Room-by-Room Tips + Internal Links */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-5 space-y-2">
              <h3 className="text-base font-bold text-slate-900">
                Living Room Flooring Selection Tips
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Warm mid-tone planks like <strong>Honey Oak</strong> and wide-format <strong>Herringbone Walnut</strong> expand open floor plans visually, while <strong>Weathered LVP</strong> gives the wood look at half the maintenance cost for busy households.
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-5 space-y-2">
              <h3 className="text-base font-bold text-slate-900">
                Kitchen Tile &amp; Waterproof Surfaces
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Kitchens face grease, standing spills, and heavy chair movement. Switch to the Kitchen scene above to test <strong>White Marble Tile</strong>, <strong>Terracotta Tile</strong>, or classic <strong>Checkerboard Tile</strong> with stain-resistant grout lines.
              </p>
            </div>
          </div>

          {/* Contextual Links to USA Calculators & Guides */}
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2.5 text-xs">
            <span className="font-bold text-slate-700">Explore More USA Tools:</span>
            <Link
              href="/real-estate"
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold no-underline"
            >
              All USA Cost Calculators
            </Link>
            <Link
              href="/real-estate/texas"
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold no-underline"
            >
              Texas Remodel Hub
            </Link>
            <Link
              href="/real-estate/florida"
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold no-underline"
            >
              Florida Remodel Hub
            </Link>
            <Link
              href="/real-estate/california"
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold no-underline"
            >
              California Remodel Hub
            </Link>
            <Link
              href="/blog/home-depot-carpet-installation-cost-vs-local-contractors"
              className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-semibold no-underline"
            >
              Carpet Installation Cost Guide →
            </Link>
          </div>
        </article>

        {/* Accessible, Find-in-Page Searchable FAQ Accordion */}
        <section
          aria-labelledby="flooring-faq-heading"
          className="flooring-faq bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-4"
        >
          <h2 id="flooring-faq-heading" className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Flooring Visualizer &amp; Cost FAQ
          </h2>
          <div className="divide-y divide-slate-200">
            {faqs.map((faq) => (
              <details key={faq.question} className="py-3.5 group">
                <summary className="text-sm sm:text-base font-bold text-slate-900 hover:text-[#0f2042] py-1">
                  {faq.question}
                </summary>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed pt-2 pl-4">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
