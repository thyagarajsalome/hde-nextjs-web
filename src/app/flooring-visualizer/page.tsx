import React from "react";
import { Metadata } from "next";
import { headers } from "next/headers";
import FlooringVisualizerPageClient from "@/components/usa/FlooringVisualizerPageClient";

const FLOORING_FAQS = [
  {
    question: "How does the interactive room flooring visualizer work?",
    answer:
      "Select Living Room or Kitchen, then tap any finish thumbnail—such as Honey Oak Hardwood, Herringbone Walnut, Weathered LVP, Porcelain Tile, Slate Stone, or Carpet—to preview realistic planks, grain scale, and lighting directly inside the room before buying materials.",
  },
  {
    question: "How much does new flooring installation cost in the USA in 2026?",
    answer:
      "Installed flooring prices typically range from $3.50–$5.00/sq.ft for carpet, $5.00–$7.00/sq.ft for waterproof Luxury Vinyl Plank (LVP), $6.00–$10.00/sq.ft for porcelain or ceramic tile, and $7.00–$12.00/sq.ft for engineered or solid hardwood including standard labor and 10% waste.",
  },
  {
    question: "Which flooring is best between LVP and Hardwood for living rooms and kitchens?",
    answer:
      "Waterproof Luxury Vinyl Plank (LVP) excels in kitchens, mudrooms, basements, and homes with pets or heavy moisture because it resists spills without warping. Solid or engineered hardwood delivers higher resale ROI and a warmer natural grain in main living rooms and dining spaces.",
  },
  {
    question: "Should I add a waste factor when ordering flooring boxes?",
    answer:
      "Yes. Add at least 10% overage for straight plank layouts in rectangular rooms, and 15% for herringbone patterns, diagonal layouts, bay windows, or heavy tile cuts.",
  },
];

export async function generateMetadata(): Promise<Metadata> {
  const headerList = await headers();
  const host = headerList.get("host")?.toLowerCase() || "";
  const isUS = host.startsWith("us.") || host.includes("us.localhost");

  return {
    title: "Interactive Flooring Visualizer (LVP, Hardwood, Tile & Carpet) | HDE USA",
    description:
      "Preview Honey Oak Hardwood, Herringbone Walnut, Weathered LVP, Porcelain Tile, and Carpet in real Living Room and Kitchen scenes before installing.",
    keywords:
      "interactive flooring visualizer, room flooring visualizer, LVP vs hardwood visualizer, kitchen tile preview, hardwood floor visualizer USA, flooring cost estimator",
    alternates: {
      canonical: "https://us.homedesignenglish.com/flooring-visualizer",
    },
    robots: isUS ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: {
      title: "Interactive Flooring Visualizer | HDE USA",
      description:
        "Switch between Living Room and Kitchen scenes to preview US hardwood, LVP, carpet, and tile finishes.",
      url: "https://us.homedesignenglish.com/flooring-visualizer",
      type: "website",
    },
  };
}

export default async function FlooringVisualizerPage() {
  const headerList = await headers();
  const host = headerList.get("host")?.toLowerCase() || "";
  const isUS = host.startsWith("us.") || host.includes("us.localhost");

  const appSchema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "HDE Interactive USA Flooring Visualizer",
    url: "https://us.homedesignenglish.com/flooring-visualizer",
    applicationCategory: "DesignApplication",
    operatingSystem: "All",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    description:
      "Free interactive US room flooring visualizer to preview Hardwood, LVP, Porcelain Tile, Stone, and Carpet in Living Room and Kitchen scenes.",
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FLOORING_FAQS.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(appSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <FlooringVisualizerPageClient initialIsUS={isUS} faqs={FLOORING_FAQS} />
    </>
  );
}
