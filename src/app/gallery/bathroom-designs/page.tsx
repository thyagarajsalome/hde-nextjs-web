"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { BathroomDesign, BathroomLayoutType } from '@/types/gallery';
import { bathroomGalleryService } from '@/services/bathroomGalleryService';
import {
  estimateIndiaBathroomCost,
  formatGalleryTitle,
  resolveBathroomCardPricing,
  BathroomTier,
  CostEstimateResult,
} from '@/utils/indiaCostEstimator';
import GalleryBOQBreakdown, { GalleryBOQItem } from '@/components/gallery/GalleryBOQBreakdown';
import { useUser } from '@/context/UserContext';
import { trackEvent } from '@/lib/analytics';

const LAYOUT_TYPES: BathroomLayoutType[] = [
  'Master Bathroom',
  'Wet & Dry Partition',
  'Compact 3-Fixture',
  'Powder Room',
  'Luxury Suite',
];

export default function BathroomGalleryPage() {
  const { hasPaid, planTier, role } = useUser();
  const isUserPaid = Boolean(hasPaid || role === 'admin' || (planTier && planTier !== 'free'));
  const [designs, setDesigns] = useState<BathroomDesign[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState<string>('All');
  const [activeModalDesign, setActiveModalDesign] = useState<BathroomDesign | null>(null);
  const router = useRouter();

  const [calcLength, setCalcLength] = useState<number>(8);
  const [calcWidth, setCalcWidth] = useState<number>(7);
  const [calcSqft, setCalcSqft] = useState<number>(56);
  const [calcTier, setCalcTier] = useState<BathroomTier>('Premium');
  const [calcResult, setCalcResult] = useState<CostEstimateResult | null>(null);

  const recalcBudget = useCallback(
    (l: number, w: number, sqft: number, tier: BathroomTier, layoutType?: BathroomLayoutType) => {
      setCalcResult(
        estimateIndiaBathroomCost({
          lengthFt: l,
          widthFt: w,
          areaSqFt: sqft,
          layoutType: layoutType || (activeModalDesign?.layout_type as BathroomLayoutType) || 'Wet & Dry Partition',
          qualityTier: tier,
        })
      );
    },
    [activeModalDesign]
  );

  const handleLengthChange = (val: number) => {
    setCalcLength(val);
    const w = Number(calcWidth) || 0;
    const sqft = val > 0 && w > 0 ? val * w : calcSqft;
    if (val > 0 && w > 0) setCalcSqft(sqft);
    if (activeModalDesign) recalcBudget(val, w, sqft, calcTier);
  };

  const handleWidthChange = (val: number) => {
    setCalcWidth(val);
    const l = Number(calcLength) || 0;
    const sqft = val > 0 && l > 0 ? l * val : calcSqft;
    if (val > 0 && l > 0) setCalcSqft(sqft);
    if (activeModalDesign) recalcBudget(l, val, sqft, calcTier);
  };

  const handleSqftChange = (val: number) => {
    setCalcSqft(val);
    if (activeModalDesign) recalcBudget(calcLength, calcWidth, val, calcTier);
  };

  const handleTierChange = (val: BathroomTier) => {
    setCalcTier(val);
    if (activeModalDesign) recalcBudget(calcLength, calcWidth, calcSqft, val);
  };

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await bathroomGalleryService.getActiveDesigns();
        setDesigns(data);
      } catch (err) {
        console.error('Failed to load bathroom gallery:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleOpenModal = useCallback(async (design: BathroomDesign) => {
    const resolved = resolveBathroomCardPricing(design);
    setCalcLength(resolved.lengthFt);
    setCalcWidth(resolved.widthFt);
    setCalcSqft(resolved.areaSqFt);
    setCalcTier(resolved.tier);
    setCalcResult(
      estimateIndiaBathroomCost({
        lengthFt: resolved.lengthFt,
        widthFt: resolved.widthFt,
        areaSqFt: resolved.areaSqFt,
        layoutType: (design.layout_type as BathroomLayoutType) || 'Wet & Dry Partition',
        qualityTier: resolved.tier,
      })
    );
    setActiveModalDesign(design);
    trackEvent('gallery_design_inspected', {
      gallery: 'bathroom',
      design_id: design.id,
      layout: design.layout_type || 'Wet & Dry Partition',
      tier: resolved.tier,
      sqft: resolved.areaSqFt,
    });

    try {
      const full = await bathroomGalleryService.getDesignById(design.id);
      if (full) setActiveModalDesign(full);
    } catch {
      // Fallback card data is sufficient
    }
  }, []);

  useEffect(() => {
    if (!activeModalDesign) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveModalDesign(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeModalDesign]);

  const filteredDesigns = useMemo(() => {
    if (selectedType === 'All') return designs;
    return designs.filter((d) => {
      if (selectedType === 'Compact 3-Fixture') {
        return (
          d.layout_type === 'Compact 3-Fixture' ||
          d.slug?.toLowerCase().includes('3-fixture') ||
          d.title?.toLowerCase().includes('3-fixture') ||
          (Array.isArray(d.keywords) && d.keywords.includes('Compact 3-Fixture'))
        );
      }
      if (selectedType === 'Wet & Dry Partition') {
        return (
          d.layout_type === 'Wet & Dry Partition' &&
          !d.slug?.toLowerCase().includes('3-fixture') &&
          !d.title?.toLowerCase().includes('3-fixture') &&
          !(Array.isArray(d.keywords) && d.keywords.includes('Compact 3-Fixture'))
        );
      }
      return d.layout_type === selectedType;
    });
  }, [designs, selectedType]);

  const boqItems: GalleryBOQItem[] = useMemo(() => {
    const boq = calcResult?.bathroomBOQ;
    if (!boq) return [];
    return [
      { label: 'Waterproofing (2-Coat)', amount: boq.waterproofing, icon: 'fa-droplet' },
      { label: 'Wall & Floor Tiling', amount: boq.tiling, icon: 'fa-th' },
      { label: 'Concealed CPVC Piping', amount: boq.plumbingPiping, icon: 'fa-wrench' },
      { label: 'Sanitaryware & Tank', amount: boq.sanitaryware, icon: 'fa-toilet' },
      { label: 'CP Diverter & Rain Shower', amount: boq.cpFittings, icon: 'fa-shower' },
      { label: '10mm Glass Partition', amount: boq.glassPartition, icon: 'fa-border-none' },
      { label: 'Floating Vanity & Top', amount: boq.vanityCounter, icon: 'fa-sink' },
      { label: 'Mirror, Electrical & Labor', amount: boq.electricalMirror + boq.labor, icon: 'fa-hammer' },
    ];
  }, [calcResult]);

  const handleOpenCalculator = (design: BathroomDesign) => {
    trackEvent('gallery_open_in_calculator', {
      gallery: 'bathroom',
      design_id: design.id,
      tier: calcTier,
      is_paid: isUserPaid,
    });
    if (!isUserPaid) {
      router.push('/upgrade?calc=india-bathroom');
      return;
    }

    const params = new URLSearchParams({
      region: 'IN',
      calc: 'india-bathroom',
      area: String(calcSqft || '56'),
      type: design.layout_type || 'Wet & Dry Partition',
      title: formatGalleryTitle(design.title),
      tier: calcTier,
    });
    if (calcLength) params.set('length', String(calcLength));
    if (calcWidth) params.set('width', String(calcWidth));
    if (design.fittings_brand) params.set('fittings', design.fittings_brand);
    if (design.partition_type) params.set('partition', design.partition_type);
    if (design.tile_concept) params.set('tiles', design.tile_concept);

    router.push(`/?${params.toString()}#tools`);
  };

  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-zinc-950 py-8 sm:py-10 px-4 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            "name": "Modern Bathroom Designs & 2026 Turnkey Cost in India",
            "description": "Explore 9:16 modern bathroom designs with wet and dry partitions, vanity concepts, and realistic 2026 Indian turnkey budgets.",
            "url": "https://www.homedesignenglish.com/gallery/bathroom-designs",
            "inLanguage": "en-IN",
            "hasPart": filteredDesigns.slice(0, 10).map((item) => ({
              "@type": "ImageObject",
              "contentUrl": item.image_url,
              "name": formatGalleryTitle(item.title),
            })),
          }),
        }}
      />

      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Navigation Bar + Gallery Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-zinc-400">
            <Link href="/" className="hover:text-primary transition-colors">Home</Link>
            <span>/</span>
            <span className="text-slate-400">Inspiration Gallery</span>
            <span>/</span>
            <span className="text-slate-900 dark:text-zinc-100 font-semibold">Modern Bathrooms</span>
          </nav>

          <nav aria-label="Switch inspiration gallery" className="inline-flex p-1 bg-slate-200/70 dark:bg-zinc-800 rounded-xl">
            <Link
              href="/gallery/kitchen-designs"
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white no-underline flex items-center gap-1.5 transition-colors"
            >
              <i className="fas fa-kitchen-set text-emerald-600 text-[11px]"></i>
              <span>Kitchen Designs</span>
            </Link>
            <Link
              href="/gallery/bathroom-designs"
              aria-current="page"
              className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-white dark:bg-zinc-900 text-[#0f2042] dark:text-[#c5a059] shadow-2xs no-underline flex items-center gap-1.5"
            >
              <i className="fas fa-bath text-blue-600 text-[11px]"></i>
              <span>Bathroom Designs</span>
            </Link>
          </nav>
        </div>

        {/* Focused Hero Header */}
        <header className="text-center max-w-3xl mx-auto space-y-2.5 pt-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-400/30 text-blue-800 dark:text-blue-300 text-[11px] font-bold uppercase tracking-wider">
            <span>🇮🇳</span>
            <span>2026 Indian Standard Turnkey Rates</span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-secondary dark:text-zinc-100 tracking-tight">
            Modern Bathroom Designs &amp; Cost
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-zinc-400 leading-relaxed">
            Explore Indian bathroom renovations with realistic turnkey estimates including 2-coat waterproofing, wall &amp; floor tiling, concealed CPVC plumbing, sanitaryware, CP fittings, glass partitions &amp; labor.
          </p>
        </header>

        {/* What Turnkey Pricing Includes Strip */}
        <div className="max-w-4xl mx-auto bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] sm:text-xs text-slate-600 dark:text-zinc-300 shadow-2xs">
          <span className="font-bold text-slate-800 dark:text-zinc-100">Turnkey Quote Includes:</span>
          <span className="flex items-center gap-1.5"><i className="fas fa-check text-emerald-500 text-[10px]"></i>Dr. Fixit Waterproofing</span>
          <span className="flex items-center gap-1.5"><i className="fas fa-check text-emerald-500 text-[10px]"></i>7ft+ Vitrified Tiles &amp; Epoxying</span>
          <span className="flex items-center gap-1.5"><i className="fas fa-check text-emerald-500 text-[10px]"></i>Concealed Piping &amp; Diverters</span>
          <span className="flex items-center gap-1.5"><i className="fas fa-check text-emerald-500 text-[10px]"></i>Sanitaryware, Glass &amp; Labor</span>
        </div>

        {/* Layout Filters + Count */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
          <div className="flex items-center justify-center flex-wrap gap-2">
            {['All', ...LAYOUT_TYPES].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setSelectedType(type)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  selectedType === type
                    ? 'bg-[#0f2042] text-white shadow-sm'
                    : 'bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:border-slate-400'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
          {!loading && (
            <span className="text-xs font-medium text-slate-500 dark:text-zinc-400 shrink-0">
              Showing <strong className="text-slate-900 dark:text-zinc-100">{filteredDesigns.length}</strong> curated bathrooms
            </span>
          )}
        </div>

        {/* Clean Immediate Skeleton Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" aria-busy="true">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div
                key={n}
                className="bg-white dark:bg-zinc-900 rounded-2xl overflow-hidden border border-slate-200/80 dark:border-zinc-800 shadow-xs animate-pulse flex flex-col"
              >
                <div className="aspect-[9/16] w-full bg-slate-200/80 dark:bg-zinc-800" />
                <div className="p-4 space-y-2.5">
                  <div className="h-4 bg-slate-200 dark:bg-zinc-800 rounded w-3/4" />
                  <div className="h-3 bg-slate-100 dark:bg-zinc-800/60 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredDesigns.length === 0 ? (
          <div className="py-16 text-center text-slate-500 bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 p-8">
            <i className="fas fa-bath text-3xl text-slate-300 mb-2"></i>
            <p className="text-sm font-semibold">No bathroom designs found for this layout.</p>
            <button
              type="button"
              onClick={() => setSelectedType('All')}
              className="mt-4 px-4 py-2 rounded-xl bg-[#0f2042] text-white text-xs font-bold cursor-pointer"
            >
              View All Bathrooms
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredDesigns.map((design) => {
              const pricing = resolveBathroomCardPricing(design);
              const cleanTitle = formatGalleryTitle(design.title);

              return (
                <article
                  key={design.id}
                  className="group bg-white dark:bg-zinc-900 rounded-2xl overflow-hidden border border-slate-200/80 dark:border-zinc-800 shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => handleOpenModal(design)}
                    className="text-left flex-1 flex flex-col w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-[#c5a059]"
                  >
                    {/* 9:16 Media Container */}
                    <div className="relative aspect-[9/16] w-full overflow-hidden bg-slate-100 dark:bg-zinc-800">
                      <Image
                        src={design.image_url}
                        alt={design.alt_text || cleanTitle}
                        width={720}
                        height={1280}
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />

                      {/* Top Badges */}
                      <div className="absolute top-3 left-3 right-3 flex justify-between items-center gap-1.5 z-10 pointer-events-none">
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/95 dark:bg-zinc-900/95 text-slate-800 dark:text-zinc-200 backdrop-blur-md shadow-xs">
                          {design.layout_type}
                        </span>
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-950/75 text-amber-300 backdrop-blur-md">
                          {pricing.tier}
                        </span>
                      </div>

                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent pointer-events-none" />

                      {/* Clean On-Image Pricing Overlay */}
                      <div className="absolute bottom-3 left-3 right-3 z-10 pointer-events-none space-y-0.5">
                        <div className="flex items-center justify-between gap-2 text-[10px] font-semibold">
                          <span className="text-emerald-300 uppercase tracking-wider">Turnkey Renovation</span>
                          <span className="text-slate-200 font-mono">{pricing.ratePerUnit}</span>
                        </div>
                        <p className="text-lg font-extrabold text-white leading-tight drop-shadow-xs">
                          {pricing.formattedBudget}
                        </p>
                        <p className="text-[11px] text-slate-300 font-medium">
                          {design.dimensions}
                        </p>
                      </div>
                    </div>

                    {/* Card Details Footer */}
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3 w-full">
                      <div>
                        <h2 className="font-bold text-sm text-slate-900 dark:text-zinc-100 group-hover:text-primary transition-colors line-clamp-2 leading-snug">
                          {cleanTitle}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 line-clamp-1">
                          {design.tile_concept}
                        </p>
                      </div>

                      <div className="flex items-center justify-between text-xs pt-2.5 border-t border-slate-100 dark:border-zinc-800 w-full">
                        <span className="text-[11px] text-slate-400 font-medium truncate pr-2">
                          {design.partition_type}
                        </span>
                        <span className="text-[#b38936] dark:text-[#c5a059] font-bold text-xs flex items-center gap-1 shrink-0 group-hover:translate-x-1 transition-transform">
                          <span>Inspect &amp; Calculate</span>
                          <i className="fas fa-arrow-right text-[10px]"></i>
                        </span>
                      </div>
                    </div>
                  </button>
                </article>
              );
            })}
          </div>
        )}

        {/* Gallery Level Disclaimer */}
        <div className="p-3.5 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed flex items-start gap-2.5 max-w-4xl mx-auto">
          <i className="fas fa-info-circle text-slate-400 mt-0.5 shrink-0 text-xs"></i>
          <span>
            <strong className="font-semibold text-slate-700 dark:text-zinc-300">Estimate Basis:</strong> Turnkey budgets reflect 2026 Indian Tier-1/2 city renovation pricing (waterproofing, wall/floor tiling, concealed CPVC piping, sanitaryware, CP diverters, glass partition, vanity, and installation labor). Decorative props are excluded.
          </span>
        </div>
      </div>

      {/* Interactive Detail & BOQ Modal */}
      {activeModalDesign && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="bathroom-modal-title"
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-6 overflow-y-auto animate-fadeIn"
          onClick={() => setActiveModalDesign(null)}
        >
          <div
            className="relative bg-white dark:bg-zinc-900 rounded-3xl max-w-4xl w-full overflow-hidden shadow-2xl border border-slate-200/80 dark:border-zinc-800 my-auto grid grid-cols-1 md:grid-cols-12"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Left Image Column */}
            <div className="md:col-span-5 bg-zinc-950 relative aspect-[9/16] md:aspect-auto md:min-h-[540px]">
              <Image
                src={activeModalDesign.image_url}
                alt={activeModalDesign.alt_text || formatGalleryTitle(activeModalDesign.title)}
                width={720}
                height={1280}
                priority
                className="w-full h-full object-cover"
              />
              <span className="absolute top-4 left-4 px-3 py-1 rounded-full text-xs font-bold bg-black/75 text-white backdrop-blur-md">
                {activeModalDesign.layout_type}
              </span>
            </div>

            {/* Right Interactive Calculator & Breakdown */}
            <div className="md:col-span-7 p-5 sm:p-7 flex flex-col justify-between space-y-5 overflow-y-auto max-h-[85vh]">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="text-[11px] font-bold text-primary uppercase tracking-wider">
                      🇮🇳 2026 Indian Turnkey Bathroom Estimate
                    </span>
                    <h2 id="bathroom-modal-title" className="text-lg sm:text-2xl font-extrabold text-secondary dark:text-zinc-100 mt-1">
                      {formatGalleryTitle(activeModalDesign.title)}
                    </h2>
                  </div>
                  <button
                    type="button"
                    aria-label="Close design details"
                    onClick={() => setActiveModalDesign(null)}
                    className="w-9 h-9 rounded-full bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 text-slate-600 dark:text-zinc-300 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                {/* Live Interactive Dimension & Tier Estimator */}
                <div className="p-4 sm:p-5 rounded-2xl bg-[#fffcf5] dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 space-y-3.5">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-amber-200/60 dark:border-amber-900/30">
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-zinc-100 text-xs flex items-center gap-1.5">
                        <i className="fas fa-bolt text-amber-500"></i>
                        <span>Customize Bathroom Size &amp; Fitting Tier</span>
                      </h3>
                      <p className="text-slate-500 dark:text-zinc-400 text-[10px]">
                        Updates turnkey renovation cost &amp; trade split live.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-zinc-400 mb-1">Length (ft)</label>
                      <input
                        type="number"
                        min="3"
                        max="50"
                        value={calcLength}
                        onChange={(e) => handleLengthChange(Number(e.target.value))}
                        className="w-full p-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm font-bold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-zinc-400 mb-1">Width (ft)</label>
                      <input
                        type="number"
                        min="3"
                        max="50"
                        value={calcWidth}
                        onChange={(e) => handleWidthChange(Number(e.target.value))}
                        className="w-full p-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm font-bold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-zinc-400 mb-1">Area (sq ft)</label>
                      <input
                        type="number"
                        min="10"
                        max="1000"
                        value={calcSqft}
                        onChange={(e) => handleSqftChange(Number(e.target.value))}
                        className="w-full p-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-zinc-900 text-sm font-black text-amber-700 dark:text-amber-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-zinc-400 mb-1">CP Fittings &amp; Sanitaryware Tier</label>
                    <select
                      value={calcTier}
                      onChange={(e) => handleTierChange(e.target.value as BathroomTier)}
                      className="w-full p-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs sm:text-sm font-bold text-slate-900 dark:text-white"
                    >
                      <option value="Standard">Standard — Jaquar / Hindware / Cera</option>
                      <option value="Premium">Premium — Kohler / Jaquar Artize + Glass</option>
                      <option value="Luxury">Luxury — Grohe / Hansgrohe + Porcelain Slabs</option>
                    </select>
                  </div>

                  {/* Estimated Total Box */}
                  <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold text-amber-900 dark:text-amber-300 block">
                        Estimated Turnkey Budget ({calcTier})
                      </span>
                      <span className="text-lg sm:text-xl font-black text-amber-950 dark:text-amber-200 font-mono">
                        {calcResult?.formattedBudget}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-slate-700 dark:text-zinc-300 bg-white/80 dark:bg-zinc-900/80 px-2.5 py-1 rounded-lg shrink-0 font-mono">
                      {calcResult?.ratePerUnit}
                    </span>
                  </div>

                  {/* Live Itemized Turnkey BOQ Split */}
                  <GalleryBOQBreakdown
                    title={`Itemized Trade Split (~₹${calcResult?.bathroomBOQ?.totalCost.toLocaleString('en-IN')})`}
                    items={boqItems}
                  />
                </div>

                {/* Key Specs Grid */}
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/40 border border-slate-100 dark:border-zinc-800">
                    <span className="text-slate-400 block font-medium">Dimensions</span>
                    <span className="font-bold text-slate-800 dark:text-zinc-200">{activeModalDesign.dimensions}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/40 border border-slate-100 dark:border-zinc-800">
                    <span className="text-slate-400 block font-medium">Partition</span>
                    <span className="font-bold text-slate-800 dark:text-zinc-200 line-clamp-1">{activeModalDesign.partition_type}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/40 border border-slate-100 dark:border-zinc-800">
                    <span className="text-slate-400 block font-medium">Vanity Style</span>
                    <span className="font-bold text-slate-800 dark:text-zinc-200 line-clamp-1">{activeModalDesign.vanity_type}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/40 border border-slate-100 dark:border-zinc-800">
                    <span className="text-slate-400 block font-medium">CP Fittings</span>
                    <span className="font-bold text-slate-800 dark:text-zinc-200 line-clamp-1">{activeModalDesign.fittings_brand}</span>
                  </div>
                </div>

                {activeModalDesign.tile_concept && (
                  <div className="p-3 rounded-xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/30 space-y-1">
                    <p className="text-[11px] font-bold text-blue-900 dark:text-blue-300 uppercase tracking-wide">
                      <i className="fas fa-layer-group mr-1.5"></i>Tile Concept &amp; Wall Dado
                    </p>
                    <p className="text-xs text-slate-700 dark:text-zinc-300 leading-relaxed">
                      {activeModalDesign.tile_concept}
                    </p>
                  </div>
                )}

                {activeModalDesign.features && activeModalDesign.features.length > 0 && (
                  <div>
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-2">
                      Included Fixtures &amp; Hardware:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {activeModalDesign.features.map((feat, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300"
                        >
                          <i className="fas fa-check text-emerald-500 text-[10px] mr-1.5"></i>
                          {feat}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Pro Calculator Deep Link CTA */}
              <div className="pt-4 border-t border-slate-200 dark:border-zinc-800 space-y-2">
                <button
                  type="button"
                  onClick={() => handleOpenCalculator(activeModalDesign)}
                  className="w-full py-3.5 rounded-xl font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all bg-[#c5a059] hover:bg-[#b38e47] text-white cursor-pointer"
                >
                  {isUserPaid ? (
                    <>
                      <i className="fas fa-calculator"></i>
                      <span>Customize Full BOQ in Bathroom Calculator</span>
                      <i className="fas fa-arrow-right text-xs"></i>
                    </>
                  ) : (
                    <>
                      <i className="fas fa-crown text-amber-100"></i>
                      <span>Unlock Detailed BOQ &amp; PDF Export in HDE Pro</span>
                      <i className="fas fa-arrow-right text-xs"></i>
                    </>
                  )}
                </button>
                <p className="text-[11px] text-center text-slate-400">
                  {isUserPaid
                    ? "Opens India Bathroom Calculator pre-filled with these dimensions and fixtures."
                    : "Pro members unlock sanitaryware takeoffs, 2-coat waterproofing specs & contractor PDFs."}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
