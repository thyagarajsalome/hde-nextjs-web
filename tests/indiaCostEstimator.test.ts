import { describe, it, expect } from "vitest";
import {
  estimateIndiaKitchenCost,
  estimateIndiaBathroomCost,
  formatGalleryTitle,
  inferKitchenQualityTier,
  inferBathroomQualityTier,
  resolveKitchenCardPricing,
  resolveBathroomCardPricing,
} from "../src/utils/indiaCostEstimator";

describe("2026 Indian Standard Kitchen & Bathroom Cost Calibration", () => {
  it("keeps compact straight kitchens at realistic turnkey minimums (>= ₹1.20L)", () => {
    const compactStraight = estimateIndiaKitchenCost({
      lengthFt: 9,
      widthFt: 6,
      areaSqFt: 54,
      layoutShape: "Straight",
      qualityTier: "Economy",
    });
    expect(compactStraight.minCost).toBeGreaterThanOrEqual(120000);
    expect(compactStraight.kitchenBOQ?.totalCost).toBeGreaterThanOrEqual(130000);
  });

  it("raises underpriced gallery kitchen cards to standard Indian turnkey floors", () => {
    const underpriced = resolveKitchenCardPricing({
      dimensions: "13 ft × 5 ft (65 sq ft)",
      layout_shape: "Straight",
      min_cost: 90000,
      max_cost: 135000,
      cabinet_finish: "High-Gloss Laminate",
      countertop_material: "Jet Black Granite",
    });
    expect(underpriced.minCost).toBeGreaterThanOrEqual(170000);
    expect(underpriced.maxCost).toBeGreaterThan(underpriced.minCost);
  });

  it("infers luxury kitchen tier when Nano White / PU / Island specs are used", () => {
    expect(
      inferKitchenQualityTier({
        rate_per_unit: "₹5,434 / sq ft",
        cabinet_finish: "PU Lacquer",
        countertop_material: "Nano White",
      })
    ).toBe("Ultra Luxury");

    expect(
      inferKitchenQualityTier({
        layout_shape: "Island",
        cabinet_finish: "High-Gloss Acrylic",
      })
    ).toBe("Premium");
  });

  it("keeps compact bathrooms & powder rooms at realistic turnkey plumbing/sanitaryware minimums", () => {
    const powder = estimateIndiaBathroomCost({
      lengthFt: 5,
      widthFt: 4,
      areaSqFt: 20,
      layoutType: "Powder Room",
      qualityTier: "Standard",
    });
    expect(powder.minCost).toBeGreaterThanOrEqual(80000);

    const underpricedCompact = resolveBathroomCardPricing({
      dimensions: "5 ft × 7 ft (35 sq ft)",
      layout_type: "Compact 3-Fixture",
      min_cost: 70000,
      max_cost: 100000,
      fittings_brand: "Jaquar Concealed Diverter",
    });
    expect(underpricedCompact.minCost).toBeGreaterThanOrEqual(100000);
  });

  it("infers Luxury/Premium bathroom tiers from brand & marble specifications", () => {
    expect(
      inferBathroomQualityTier({
        fittings_brand: "Hansgrohe Thermostatic Raindance",
        tile_concept: "Statuario Marble",
      })
    ).toBe("Luxury");
  });

  it("cleans uploaded gallery filenames and spelling typos for UI presentation", () => {
    expect(formatGalleryTitle("Warm Luxury Stright Kitchen at Sunset_720x1280")).toBe(
      "Warm Luxury Straight Kitchen at Sunset"
    );
    expect(formatGalleryTitle("eco-friendly-l-shape-wooden-kitchen-warm-lighting")).toBe(
      "Eco Friendly L Shape Wooden Kitchen Warm Lighting"
    );
  });
});
