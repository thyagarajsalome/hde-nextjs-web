import React from "react";
import { Metadata } from "next";
import Link from "next/link";
import DubaiPropertyCalculatorView from "@/components/dubai/DubaiPropertyCalculatorView";

export const metadata: Metadata = {
  title: "Dubai DLD Fee, Mortgage & Rental Yield Calculator (2026) | HDE UAE",
  description:
    "Calculate 4% DLD transfer fees, trustee charges, mortgage EMI, RERA service charges, net rental yield, and AED 2M UAE Golden Visa eligibility.",
  keywords:
    "dubai property cost calculator, dubai dld fee calculator, dubai rental yield calculator, dubai mortgage emi calculator, uae golden visa property calculator",
  alternates: {
    canonical: "https://dubai.homedesignenglish.com/dubai-property/calculator",
  },
  openGraph: {
    title: "Dubai DLD Fee, Mortgage & Rental Yield Calculator (2026) | HDE",
    description:
      "Calculate 4% DLD fees, trustee charges, mortgage EMI, net yield, and Golden Visa eligibility in AED, INR, and USD.",
    url: "https://dubai.homedesignenglish.com/dubai-property/calculator",
    type: "website",
  },
};

const CALCULATOR_FAQS = [
  {
    question: "What are the mandatory Dubai Land Department (DLD) closing fees?",
    answer:
      "Buyers pay a 4% DLD transfer fee plus an AED 580 admin fee (AED 430 for land, AED 40 for off-plan Oqood registration). Trustee registration charges AED 2,000 + VAT below AED 500k or AED 4,000 + VAT above AED 500k.",
  },
  {
    question: "How is Net Rental Yield calculated in Dubai?",
    answer:
      "Net Rental Yield subtracts annual RERA community service charges from gross annual rent, then divides by total effective purchase cost (purchase price + closing fees).",
  },
];

export default function DubaiPropertyCalculatorPage() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Dubai Property Cost, Mortgage & Rental Yield Calculator",
    url: "https://dubai.homedesignenglish.com/dubai-property/calculator",
    applicationCategory: "FinanceApplication",
    operatingSystem: "All",
    offers: { "@type": "Offer", price: "0", priceCurrency: "AED" },
  };

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-zinc-950">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />

      <section className="bg-white dark:bg-zinc-900 border-b border-gray-200 dark:border-zinc-800 py-10 px-4">
        <div className="max-w-4xl mx-auto text-center space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-[#0f2042] border border-[#c5a059]/40 text-xs font-bold uppercase tracking-wider">
            🇦🇪 Official 2026 UAE Benchmarks
          </span>
          <h1 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-zinc-100 tracking-tight">
            Dubai DLD Fee, Mortgage &amp; Rental Yield Calculator
          </h1>
          <p className="text-sm sm:text-base text-gray-600 dark:text-zinc-400 max-w-2xl mx-auto">
            Model 4% DLD transfer fees, agency commission, monthly mortgage EMI, annual RERA service charges, net ROI, and AED 2M Golden Visa eligibility in AED, INR, or USD.
          </p>
        </div>
      </section>

      <DubaiPropertyCalculatorView />

      {/* Topical SEO Guides Footer Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14">
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-200 dark:border-zinc-800 p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {CALCULATOR_FAQS.map((faq) => (
              <div key={faq.question} className="space-y-1.5">
                <h2 className="text-base font-bold text-slate-900 dark:text-zinc-100">
                  {faq.question}
                </h2>
                <p className="text-xs sm:text-sm text-gray-600 dark:text-zinc-400 leading-relaxed">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
          <div className="pt-4 border-t border-gray-100 dark:border-zinc-800 flex flex-wrap items-center gap-2.5 text-xs">
            <span className="font-bold text-gray-700 dark:text-zinc-300">2026 Dubai Guides:</span>
            <Link href="/blog/true-cost-of-buying-property-in-dubai-2026" className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold no-underline">
              True Cost of Buying Property
            </Link>
            <Link href="/blog/dubai-golden-visa-property-investment-rules-2026" className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold no-underline">
              10-Year Golden Visa Rules
            </Link>
            <Link href="/blog/best-dubai-areas-rental-yield-roi-2026" className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold no-underline">
              Best Rental Yield Areas
            </Link>
            <Link href="/blog/off-plan-vs-ready-property-dubai-2026" className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold no-underline">
              Off-Plan vs Ready Guide
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
