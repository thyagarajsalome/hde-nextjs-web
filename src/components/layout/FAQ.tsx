"use client";
import React from "react";
import { useRegion } from "../../context/RegionContext";

export const DUBAI_HOME_FAQS = [
  {
    question: "How accurate is the Dubai Property Cost & DLD Calculator?",
    answer:
      "The calculator models official statutory Dubai charges including the 4% Dubai Land Department (DLD) transfer fee, AED 580 admin fee, property trustee conveyancing fees, 0.25% mortgage registration, bank arrangement charges, and RERA service charges. Always confirm unit-specific developer NOC and Oqood charges prior to transfer.",
  },
  {
    question: "What are the total upfront buying costs in Dubai?",
    answer:
      "Cash buyers purchasing a ready property should budget roughly 6.5% to 7.5% above the purchase price (4% DLD, 2% broker commission, trustee & NOC fees). Off-plan developer purchases typically require around 4% DLD plus Oqood admin fees, while mortgage buyers add roughly 1.25% in bank arrangement and mortgage registration fees.",
  },
  {
    question: "Does buying property in Dubai qualify for a 10-Year UAE Golden Visa?",
    answer:
      "Yes. Purchasing one or more properties in Dubai with a combined value of AED 2,000,000 or more (including mortgaged properties, subject to current DLD and ICP rules) generally qualifies owners and their immediate family for a renewable 10-year UAE Golden Visa.",
  },
  {
    question: "How are rental yields and net ROI calculated for Dubai apartments?",
    answer:
      "Gross rental yield divides annual rent by property price (typically 5.5% to 8.5% in communities like JVC, Business Bay, and Dubai Marina). Net ROI deducts annual RERA-regulated community service charges (AED/sq.ft) so investors see true tax-free take-home cash flow.",
  },
  {
    question: "Can international investors buy Dubai property in INR or USD?",
    answer:
      "Title deeds and DLD fees are registered in UAE Dirhams (AED), but international buyers from India, the UK, Europe, and the US routinely remit funds in USD, GBP, EUR, or INR (under India's LRS framework). Our calculator supports instant AED, INR, and USD currency switching.",
  },
];

interface FAQProps {
  initialRegion?: "IN" | "US" | "AE";
}

export default function FAQ({ initialRegion }: FAQProps = {}) {
  const { region } = useRegion();
  const effectiveRegion = region || initialRegion || "IN";

  if (effectiveRegion === "AE") {
    return (
      <section id="faq" className="pt-14 pb-8 bg-white border-t border-gray-100">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-3xl font-extrabold text-center text-secondary mb-10">
            Dubai Property &amp; DLD Fee FAQs
          </h2>
          <div className="space-y-4">
            {DUBAI_HOME_FAQS.map((faq) => (
              <details
                key={faq.question}
                className="group bg-white p-6 rounded-2xl border border-gray-200/80 shadow-sm transition-all duration-300 [&_summary::-webkit-details-marker]:hidden open:border-primary/30 open:ring-1 open:ring-primary/20"
              >
                <summary className="flex justify-between items-center font-bold text-gray-800 cursor-pointer list-none text-base md:text-lg focus:outline-none">
                  <span>{faq.question}</span>
                  <span className="transition-transform duration-300 group-open:rotate-180 text-primary">
                    <i className="fas fa-chevron-down"></i>
                  </span>
                </summary>
                <p className="mt-4 text-gray-600 text-sm md:text-base leading-relaxed">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="faq" className="pt-14 pb-8 bg-white border-t border-gray-100">
      <div className="max-w-4xl mx-auto px-4">
        <h2 className="text-3xl font-extrabold text-center text-secondary mb-10">Frequently Asked Questions</h2>
        <div className="space-y-4">
          <details className="group bg-white p-6 rounded-2xl border border-gray-200/80 shadow-sm transition-all duration-300 [&_summary::-webkit-details-marker]:hidden open:border-primary/30 open:ring-1 open:ring-primary/20">
            <summary className="flex justify-between items-center font-bold text-gray-800 cursor-pointer list-none text-base md:text-lg focus:outline-none">
              <span>How accurate is this calculator?</span>
              <span className="transition-transform duration-300 group-open:rotate-180 text-primary">
                <i className="fas fa-chevron-down"></i>
              </span>
            </summary>
            <p className="mt-4 text-gray-600 text-sm md:text-base leading-relaxed">
              {effectiveRegion === "US"
                ? "This tool provides a preliminary estimate based on generalized industry averages in the United States. Actual costs will vary based on your state, specific material choices (like lumber grades or shingle types), and local contractor labor rates. Always consult a professional contractor for a detailed quote."
                : "This tool provides a preliminary estimate based on generalized industry averages in India. Actual costs will vary based on your city, specific material choices, labor rates, and architectural complexity. Always consult a professional contractor for a detailed quote."}
            </p>
          </details>

          {effectiveRegion !== "US" ? (
            <details className="group bg-white p-6 rounded-2xl border border-gray-200/80 shadow-sm transition-all duration-300 [&_summary::-webkit-details-marker]:hidden open:border-primary/30 open:ring-1 open:ring-primary/20">
              <summary className="flex justify-between items-center font-bold text-gray-800 cursor-pointer list-none text-base md:text-lg focus:outline-none">
                <span>What is included in the &quot;Pro&quot; version?</span>
                <span className="transition-transform duration-300 group-open:rotate-180 text-primary">
                  <i className="fas fa-chevron-down"></i>
                </span>
              </summary>
              <p className="mt-4 text-gray-600 text-sm md:text-base leading-relaxed">
                Upgrading to a Pro plan (unlocked by purchasing credit packages starting from ₹199) unlocks all specialized calculators (<strong className="text-primary">Materials BOQ</strong>, Flooring, Painting, Plumbing, Electrical, Interiors, Doors &amp; Windows), enables Standard &amp; Premium quality estimates in the main construction calculator, and removes all restrictions on saving or sharing reports.
              </p>
            </details>
          ) : (
            <details className="group bg-white p-6 rounded-2xl border border-gray-200/80 shadow-sm transition-all duration-300 [&_summary::-webkit-details-marker]:hidden open:border-primary/30 open:ring-1 open:ring-primary/20">
              <summary className="flex justify-between items-center font-bold text-gray-800 cursor-pointer list-none text-base md:text-lg focus:outline-none">
                <span>What is included in the Premium features?</span>
                <span className="transition-transform duration-300 group-open:rotate-180 text-primary">
                  <i className="fas fa-chevron-down"></i>
                </span>
              </summary>
              <p className="mt-4 text-gray-600 text-sm md:text-base leading-relaxed">
                All of our real estate and construction calculators are completely free to use. Purchasing a credit package (starting at $9.99) unlocks the ability to save your projects to a secure dashboard, export professional PDF reports for your lender or contractor, and compare multiple property scenarios side-by-side.
              </p>
            </details>
          )}

          <details className="group bg-white p-6 rounded-2xl border border-gray-200/80 shadow-sm transition-all duration-300 [&_summary::-webkit-details-marker]:hidden open:border-primary/30 open:ring-1 open:ring-primary/20">
            <summary className="flex justify-between items-center font-bold text-gray-800 cursor-pointer list-none text-base md:text-lg focus:outline-none">
              <span>What costs are NOT included in the estimate?</span>
              <span className="transition-transform duration-300 group-open:rotate-180 text-primary">
                <i className="fas fa-chevron-down"></i>
              </span>
            </summary>
            <p className="mt-4 text-gray-600 text-sm md:text-base leading-relaxed">
              The estimate covers core construction and finishing materials. It does not include the cost of land, architectural fees, government permits, utility connections, interior furnishings (furniture, appliances), landscaping, or boundary walls.
            </p>
          </details>

          <details className="group bg-white p-6 rounded-2xl border border-gray-200/80 shadow-sm transition-all duration-300 [&_summary::-webkit-details-marker]:hidden open:border-primary/30 open:ring-1 open:ring-primary/20">
            <summary className="flex justify-between items-center font-bold text-gray-800 cursor-pointer list-none text-base md:text-lg focus:outline-none">
              <span>How does my location affect the cost?</span>
              <span className="transition-transform duration-300 group-open:rotate-180 text-primary">
                <i className="fas fa-chevron-down"></i>
              </span>
            </summary>
            <p className="mt-4 text-gray-600 text-sm md:text-base leading-relaxed">
              {effectiveRegion === "US"
                ? "Costs differ significantly between states. Metropolitan areas in California or New York have much higher labor and material costs compared to the Midwest. Our calculator provides a national average; please adjust for your local market."
                : "Costs differ significantly between cities. Metropolitan areas like Mumbai, Delhi, or Bengaluru have higher labor and material costs compared to smaller towns. Our calculator provides a general average; please adjust for your local market."}
            </p>
          </details>

          {effectiveRegion === "US" ? (
            <details className="group bg-white p-6 rounded-2xl border border-gray-200/80 shadow-sm transition-all duration-300 [&_summary::-webkit-details-marker]:hidden open:border-primary/30 open:ring-1 open:ring-primary/20">
              <summary className="flex justify-between items-center font-bold text-gray-800 cursor-pointer list-none text-base md:text-lg focus:outline-none">
                <span>Are the USA calculators free to use?</span>
                <span className="transition-transform duration-300 group-open:rotate-180 text-primary">
                  <i className="fas fa-chevron-down"></i>
                </span>
              </summary>
              <p className="mt-4 text-gray-600 text-sm md:text-base leading-relaxed">
                Yes! Our USA suite of tools, including the Roofing, Framing, and Drywall calculators, are currently 100% free to use while they are in early beta.
              </p>
            </details>
          ) : (
            <details className="group bg-white p-6 rounded-2xl border border-gray-200/80 shadow-sm transition-all duration-300 [&_summary::-webkit-details-marker]:hidden open:border-primary/30 open:ring-1 open:ring-primary/20">
              <summary className="flex justify-between items-center font-bold text-gray-800 cursor-pointer list-none text-base md:text-lg focus:outline-none">
                <span>Can I use the specialized calculators without a Pro account?</span>
                <span className="transition-transform duration-300 group-open:rotate-180 text-primary">
                  <i className="fas fa-chevron-down"></i>
                </span>
              </summary>
              <p className="mt-4 text-gray-600 text-sm md:text-base leading-relaxed">
                The basic Construction, Loan EMI, and Eligibility calculators are free to use. To access the specialized calculators for Interiors, Doors &amp; Windows, Flooring, Painting, Plumbing, Electrical, and <strong className="text-primary">Materials BOQ</strong>, you will need to upgrade to a Pro account.
              </p>
            </details>
          )}
        </div>
      </div>
    </section>
  );
}
