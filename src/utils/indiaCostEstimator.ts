// src/utils/indiaCostEstimator.ts
import { KitchenLayoutShape, BathroomLayoutType } from '@/types/gallery';

export interface KitchenEstimateInput {
  lengthFt?: number;
  widthFt?: number;
  areaSqFt?: number;
  layoutShape: KitchenLayoutShape;
  qualityTier: 'Economy' | 'Standard' | 'Premium' | 'Ultra Luxury';
  cabinetFinish?: string;
  countertopMaterial?: string;
}

export interface BathroomEstimateInput {
  lengthFt?: number;
  widthFt?: number;
  areaSqFt?: number;
  layoutType: BathroomLayoutType;
  qualityTier: 'Standard' | 'Premium' | 'Luxury';
  hasPartition?: boolean;
}

export interface IndianKitchenBOQ {
  baseCabinets: number;
  wallCabinets: number;
  loftCabinets: number;
  countertop: number;
  hardwareBaskets: number;
  dadoTiles: number;
  chimneyHob: number;
  labor: number;
  totalCost: number;
}

export interface IndianBathroomBOQ {
  waterproofing: number;
  tiling: number;
  plumbingPiping: number;
  sanitaryware: number;
  cpFittings: number;
  glassPartition: number;
  vanityCounter: number;
  electricalMirror: number;
  labor: number;
  totalCost: number;
}

export interface CostEstimateResult {
  minCost: number;
  maxCost: number;
  ratePerUnit: string;
  formattedBudget: string;
  dimensionsStr: string;
  totalSqFt: number;
  kitchenBOQ?: IndianKitchenBOQ;
  bathroomBOQ?: IndianBathroomBOQ;
}

export type KitchenTier = 'Economy' | 'Standard' | 'Premium' | 'Ultra Luxury';
export type BathroomTier = 'Standard' | 'Premium' | 'Luxury';

/**
 * Format Indian Lakhs / Thousands currency string
 */
export function formatIndianBudget(min?: number | null, max?: number | null): string {
  const format = (num?: number | null) => {
    const val = Number(num);
    if (isNaN(val) || val <= 0) return '₹0';
    if (val >= 100000) {
      const lakhs = val / 100000;
      return `₹${lakhs.toFixed(2).replace(/\.00$/, '')} Lakhs`;
    }
    return `₹${val.toLocaleString('en-IN')}`;
  };
  return `${format(min)} - ${format(max)}`;
}

/** Parse room length, width, and total sq ft from a design's dimensions label. */
export function parseRoomDimensions(
  dimensionsStr?: string,
  defaults: { l: number; w: number } = { l: 12, w: 10 }
): { lengthFt: number; widthFt: number; areaSqFt: number } {
  const sqftMatch = dimensionsStr?.match(/(\d+(?:\.\d+)?)\s*(?:sq\s*ft|sqft)/i);
  const dimMatch = dimensionsStr?.match(
    /(\d+(?:\.\d+)?)\s*(?:ft|'|feet)?\s*[×xX*]\s*(\d+(?:\.\d+)?)/i
  );
  const lengthFt = dimMatch ? Math.max(3, Math.round(Number(dimMatch[1]))) : defaults.l;
  const widthFt = dimMatch ? Math.max(3, Math.round(Number(dimMatch[2]))) : defaults.w;
  const areaSqFt = sqftMatch
    ? Math.max(12, Math.round(Number(sqftMatch[1])))
    : lengthFt * widthFt;
  return { lengthFt, widthFt, areaSqFt };
}

/** Clean raw uploaded filenames or typos in gallery design titles for UI display. */
export function formatGalleryTitle(rawTitle?: string): string {
  if (!rawTitle) return '';
  let clean = rawTitle
    .replace(/_+\d+x\d+$/i, '')
    .replace(/\bStright\b/gi, 'Straight')
    .trim();

  if (clean.includes('-') && !clean.includes(' ')) {
    clean = clean
      .split('-')
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }
  return clean;
}

/** Infer matching Indian kitchen quality tier from card rate or finish specs. */
export function inferKitchenQualityTier(design: {
  quality_tier?: string;
  rate_per_unit?: string;
  cabinet_finish?: string;
  countertop_material?: string;
  layout_shape?: string;
}): KitchenTier {
  const validTiers: KitchenTier[] = ['Economy', 'Standard', 'Premium', 'Ultra Luxury'];
  if (design.quality_tier && validTiers.includes(design.quality_tier as KitchenTier)) {
    return design.quality_tier as KitchenTier;
  }

  const rateNum = Number((design.rate_per_unit || '').replace(/[^0-9]/g, '')) || 0;
  const specsText = `${design.cabinet_finish || ''} ${design.countertop_material || ''}`.toLowerCase();

  if (rateNum >= 4800 || specsText.includes('nano white') || specsText.includes('pu') || specsText.includes('lacquer') || specsText.includes('calacatta')) {
    return 'Ultra Luxury';
  }
  if (rateNum >= 3300 || specsText.includes('acrylic') || specsText.includes('quartz') || design.layout_shape === 'Island') {
    return 'Premium';
  }
  if (rateNum > 0 && rateNum < 2100 && specsText.includes('mdf')) {
    return 'Economy';
  }
  return 'Standard';
}

/** Infer matching Indian bathroom quality tier from card rate or fitting brands. */
export function inferBathroomQualityTier(design: {
  quality_tier?: string;
  rate_per_unit?: string;
  fittings_brand?: string;
  tile_concept?: string;
  layout_type?: string;
}): BathroomTier {
  const validTiers: BathroomTier[] = ['Standard', 'Premium', 'Luxury'];
  if (design.quality_tier && validTiers.includes(design.quality_tier as BathroomTier)) {
    return design.quality_tier as BathroomTier;
  }

  const rateNum = Number((design.rate_per_unit || '').replace(/[^0-9]/g, '')) || 0;
  const specsText = `${design.fittings_brand || ''} ${design.tile_concept || ''}`.toLowerCase();

  if (rateNum >= 4800 || specsText.includes('grohe') || specsText.includes('hansgrohe') || specsText.includes('statuario') || specsText.includes('calacatta') || design.layout_type === 'Luxury Suite') {
    return 'Luxury';
  }
  if (rateNum >= 3100 || specsText.includes('kohler') || specsText.includes('artize') || specsText.includes('porcelain') || design.layout_type === 'Master Bathroom') {
    return 'Premium';
  }
  return 'Standard';
}

/**
 * Estimate Modular Kitchen Cost in India based on Indian standard methods, IS:710 materials, and layouts.
 * Calibrated to 2026 Tier-1/2 turnkey rates including fixed hardware/sink/chimney/hob allowances.
 */
export function estimateIndiaKitchenCost(input: KitchenEstimateInput): CostEstimateResult {
  const length = input.lengthFt || 0;
  const width = input.widthFt || 0;
  const totalSqFt =
    input.areaSqFt && input.areaSqFt > 0
      ? input.areaSqFt
      : length > 0 && width > 0
      ? length * width
      : 80;

  // Shape multipliers based on running feet (Rft) counter requirements in India
  const shapeMultiplier: Record<KitchenLayoutShape, number> = {
    'Straight': 0.85,
    'Parallel': 1.0,
    'L-Shape': 1.15,
    'U-Shape': 1.35,
    'Island': 1.55,
  };

  // Variable carcass/shutter/countertop rates + fixed sink, baskets, chimney/hob & installation baseline
  const tierRates: Record<KitchenTier, { minRate: number; maxRate: number; fixedCore: number }> = {
    'Economy': { minRate: 1950, maxRate: 2550, fixedCore: 30000 },       // MR Ply / HDHMR, 1mm Laminate, Black Granite
    'Standard': { minRate: 2550, maxRate: 3450, fixedCore: 40000 },      // IS:710 BWP Marine Ply, Soft-Close Tandems, Granite + Chimney/Hob
    'Premium': { minRate: 3400, maxRate: 4800, fixedCore: 55000 },       // BWP 710, High-Gloss Acrylic, Engineered Quartz, Blum/Hettich
    'Ultra Luxury': { minRate: 4800, maxRate: 7000, fixedCore: 75000 },  // PU Lacquer, Nano White / Calacatta, Tall Pantry & Built-in Appliances
  };

  const selectedTier = tierRates[input.qualityTier] || tierRates['Standard'];
  const shapeMult = shapeMultiplier[input.layoutShape] || 1.15;

  const minRaw = totalSqFt * selectedTier.minRate * shapeMult + selectedTier.fixedCore;
  const maxRaw = totalSqFt * selectedTier.maxRate * shapeMult + selectedTier.fixedCore;

  // Round to nearest ₹5,000 for clean turnkey estimates
  const minCost = Math.round(minRaw / 5000) * 5000;
  const maxCost = Math.round(maxRaw / 5000) * 5000;
  const avgCost = Math.round((minCost + maxCost) / 2);

  const avgRate = Math.round(avgCost / Math.max(1, totalSqFt));
  const ratePerUnit = `₹${avgRate.toLocaleString('en-IN')} / sq ft`;
  const formattedBudget = formatIndianBudget(minCost, maxCost);

  const dimensionsStr =
    length > 0 && width > 0
      ? `${length} ft × ${width} ft (${totalSqFt} sq ft)`
      : `${totalSqFt} sq ft`;

  const kitchenBOQ: IndianKitchenBOQ = {
    baseCabinets: Math.round(avgCost * 0.31),     // 34" ht BWP 710 carcass + shutters + skirting
    wallCabinets: Math.round(avgCost * 0.17),     // Overhead wall units with soft-close hinges
    loftCabinets: Math.round(avgCost * 0.10),     // Ceiling-height seasonal storage lofts
    countertop: Math.round(avgCost * 0.12),       // Granite / Quartz with bullnose edge & sink cutout
    hardwareBaskets: Math.round(avgCost * 0.12),  // SS 304 baskets, bottle pullout, Tandem drawers
    dadoTiles: Math.round(avgCost * 0.05),        // 2 ft height vitrified backsplash & epoxy grout
    chimneyHob: Math.round(avgCost * 0.08),       // Baffle auto-clean chimney + 3/4 burner glass hob
    labor: Math.round(avgCost * 0.05),            // Factory fabrication, transport & carpentry install
    totalCost: avgCost,
  };

  return {
    minCost,
    maxCost,
    ratePerUnit,
    formattedBudget,
    dimensionsStr,
    totalSqFt,
    kitchenBOQ,
  };
}

/**
 * Estimate Modern Bathroom Renovation Cost in India based on plumbing, waterproofing & fitting standards.
 * Combines fixed sanitaryware/diverter/plumbing fixture allowance with area-based tiling & waterproofing.
 */
export function estimateIndiaBathroomCost(input: BathroomEstimateInput): CostEstimateResult {
  const length = input.lengthFt || 0;
  const width = input.widthFt || 0;
  const totalSqFt =
    input.areaSqFt && input.areaSqFt > 0
      ? input.areaSqFt
      : length > 0 && width > 0
      ? length * width
      : 48;

  const layoutMultiplier: Record<BathroomLayoutType, number> = {
    'Compact 3-Fixture': 0.9,
    'Powder Room': 1.1,
    'Wet & Dry Partition': 1.25,
    'Master Bathroom': 1.45,
    'Luxury Suite': 1.9,
  };

  const tierRates: Record<BathroomTier, { minRate: number; maxRate: number; fixedFixtures: number }> = {
    'Standard': { minRate: 1850, maxRate: 2550, fixedFixtures: 42000 },   // Jaquar/Hindware, Ceramic/Vitrified, Concealed Piping
    'Premium': { minRate: 2650, maxRate: 3900, fixedFixtures: 68000 },    // Kohler/Jaquar Artize, 2x4 Vitrified, 10mm Glass Partition, Slim Cistern
    'Luxury': { minRate: 4100, maxRate: 6200, fixedFixtures: 115000 },    // Grohe/Hansgrohe Thermostat, Porcelain Slabs, Designer Vanity/Tub
  };

  const selectedTier = tierRates[input.qualityTier] || tierRates['Premium'];
  const layoutMult = layoutMultiplier[input.layoutType] || 1.25;

  const minRaw = totalSqFt * selectedTier.minRate * layoutMult + selectedTier.fixedFixtures;
  const maxRaw = totalSqFt * selectedTier.maxRate * layoutMult + selectedTier.fixedFixtures;

  const minCost = Math.round(minRaw / 5000) * 5000;
  const maxCost = Math.round(maxRaw / 5000) * 5000;
  const avgCost = Math.round((minCost + maxCost) / 2);

  const avgRate = Math.round(avgCost / Math.max(1, totalSqFt));
  const ratePerUnit = `₹${avgRate.toLocaleString('en-IN')} / sq ft`;
  const formattedBudget = formatIndianBudget(minCost, maxCost);

  const dimensionsStr =
    length > 0 && width > 0
      ? `${length} ft × ${width} ft (${totalSqFt} sq ft)`
      : `${totalSqFt} sq ft`;

  const bathroomBOQ: IndianBathroomBOQ = {
    waterproofing: Math.round(avgCost * 0.10),
    tiling: Math.round(avgCost * 0.23),
    plumbingPiping: Math.round(avgCost * 0.12),
    sanitaryware: Math.round(avgCost * 0.16),
    cpFittings: Math.round(avgCost * 0.16),
    glassPartition: Math.round(avgCost * 0.08),
    vanityCounter: Math.round(avgCost * 0.06),
    electricalMirror: Math.round(avgCost * 0.04),
    labor: Math.round(avgCost * 0.05),
    totalCost: avgCost,
  };

  return {
    minCost,
    maxCost,
    ratePerUnit,
    formattedBudget,
    dimensionsStr,
    totalSqFt,
    bathroomBOQ,
  };
}

/** Resolve realistic 2026 card pricing for Kitchen designs (never drops below standard market floor). */
export function resolveKitchenCardPricing(design: {
  dimensions?: string;
  layout_shape?: KitchenLayoutShape | string;
  quality_tier?: string;
  min_cost?: number | null;
  max_cost?: number | null;
  rate_per_unit?: string;
  cabinet_finish?: string;
  countertop_material?: string;
}) {
  const { lengthFt, widthFt, areaSqFt } = parseRoomDimensions(design.dimensions, { l: 12, w: 10 });
  const tier = inferKitchenQualityTier(design);
  const est = estimateIndiaKitchenCost({
    lengthFt,
    widthFt,
    areaSqFt,
    layoutShape: (design.layout_shape as KitchenLayoutShape) || 'L-Shape',
    qualityTier: tier,
  });

  const minCost = Math.max(Number(design.min_cost) || 0, est.minCost);
  const maxCost = Math.max(Number(design.max_cost) || 0, est.maxCost);
  const avgSqftRate = Math.round(((minCost + maxCost) / 2) / Math.max(1, areaSqFt));

  return {
    tier,
    lengthFt,
    widthFt,
    areaSqFt,
    minCost,
    maxCost,
    formattedBudget: formatIndianBudget(minCost, maxCost),
    ratePerUnit: `₹${avgSqftRate.toLocaleString('en-IN')} / sq ft`,
  };
}

/** Resolve realistic 2026 card pricing for Bathroom designs (never drops below standard market floor). */
export function resolveBathroomCardPricing(design: {
  dimensions?: string;
  layout_type?: BathroomLayoutType | string;
  quality_tier?: string;
  min_cost?: number | null;
  max_cost?: number | null;
  rate_per_unit?: string;
  fittings_brand?: string;
  tile_concept?: string;
}) {
  const { lengthFt, widthFt, areaSqFt } = parseRoomDimensions(design.dimensions, { l: 8, w: 7 });
  const tier = inferBathroomQualityTier(design);
  const est = estimateIndiaBathroomCost({
    lengthFt,
    widthFt,
    areaSqFt,
    layoutType: (design.layout_type as BathroomLayoutType) || 'Wet & Dry Partition',
    qualityTier: tier,
  });

  const minCost = Math.max(Number(design.min_cost) || 0, est.minCost);
  const maxCost = Math.max(Number(design.max_cost) || 0, est.maxCost);
  const avgSqftRate = Math.round(((minCost + maxCost) / 2) / Math.max(1, areaSqFt));

  return {
    tier,
    lengthFt,
    widthFt,
    areaSqFt,
    minCost,
    maxCost,
    formattedBudget: formatIndianBudget(minCost, maxCost),
    ratePerUnit: `₹${avgSqftRate.toLocaleString('en-IN')} / sq ft`,
  };
}
