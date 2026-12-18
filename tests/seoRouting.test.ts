import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';

function parseUsaRealEstateSlug(slug: string) {
  if (!slug) return null;
  const match = slug.match(
    /^(rent-vs-buy|property-tax|salary-needed-to-buy|remodel-roi|kitchen-remodel|bathroom-remodel|home-addition|swimming-pool-cost|pickleball-court-cost|outdoor-kitchen-cost|barndominium-cost|flooring-cost)-in-(.+)$/
  );
  if (!match) return null;
  return {
    toolType: match[1],
    citySlug: match[2],
  };
}

function parseIndiaCostSlug(slug: string) {
  if (!slug) return null;
  const match = slug.match(
    /^(construction|interior-design|flooring|painting|home-loan-emi|building-material-cost|borewell-drilling-cost|solar-rooftop-subsidy)-in-(.+)$/
  );
  if (!match) return null;
  return {
    toolType: match[1],
    citySlug: match[2],
  };
}

function parseDubaiBuySlug(slug: string) {
  if (!slug) return null;
  const match = slug.match(/^(apartments|villas|townhouses|penthouses|off-plan-properties)-for-sale-in-(.+)$/);
  if (!match) return null;
  return {
    propertyType: match[1],
    areaSlug: match[2],
  };
}

describe('SEO Routing & Slug Parsers', () => {
  it('correctly parses all 12 USA Real Estate pSEO route patterns including flooring-cost', () => {
    const tools = [
      'rent-vs-buy',
      'property-tax',
      'salary-needed-to-buy',
      'remodel-roi',
      'kitchen-remodel',
      'bathroom-remodel',
      'home-addition',
      'swimming-pool-cost',
      'pickleball-court-cost',
      'outdoor-kitchen-cost',
      'barndominium-cost',
      'flooring-cost',
    ];

    tools.forEach((tool) => {
      const slug = `${tool}-in-austin-texas`;
      const parsed = parseUsaRealEstateSlug(slug);
      expect(parsed).not.toBeNull();
      expect(parsed?.toolType).toBe(tool);
      expect(parsed?.citySlug).toBe('austin-texas');
    });
  });

  it('correctly parses all 8 India Cost, Borewell & Solar pSEO route patterns', () => {
    const indiaTools = [
      'construction',
      'interior-design',
      'flooring',
      'painting',
      'home-loan-emi',
      'building-material-cost',
      'borewell-drilling-cost',
      'solar-rooftop-subsidy',
    ];

    indiaTools.forEach((tool) => {
      const slug = `${tool}-in-mumbai`;
      const parsed = parseIndiaCostSlug(slug);
      expect(parsed).not.toBeNull();
      expect(parsed?.toolType).toBe(tool);
      expect(parsed?.citySlug).toBe('mumbai');
    });
  });

  it('correctly parses all 5 Dubai Property buy route patterns', () => {
    const types = ['apartments', 'villas', 'townhouses', 'penthouses', 'off-plan-properties'];
    types.forEach((type) => {
      const slug = `${type}-for-sale-in-dubai-marina`;
      const parsed = parseDubaiBuySlug(slug);
      expect(parsed).not.toBeNull();
      expect(parsed?.propertyType).toBe(type);
      expect(parsed?.areaSlug).toBe('dubai-marina');
    });
  });

  it('returns null for invalid or malicious slug formats', () => {
    expect(parseUsaRealEstateSlug('invalid-slug')).toBeNull();
    expect(parseUsaRealEstateSlug('')).toBeNull();
    expect(parseIndiaCostSlug('unknown-in-mumbai')).toBeNull();
    expect(parseDubaiBuySlug('invalid-type-for-sale-in-dubai-marina')).toBeNull();
  });

  it('imports DUBAI_HOME_FAQS in homepage server component from shared server-safe data module', () => {
    const pageSrc = fs.readFileSync(path.resolve(__dirname, '../src/app/page.tsx'), 'utf-8');
    const faqDataSrc = fs.readFileSync(path.resolve(__dirname, '../src/data/dubaiHomeFaqs.ts'), 'utf-8');
    expect(pageSrc).toContain('@/data/dubaiHomeFaqs');
    expect(pageSrc).not.toMatch(/import\s+FAQ,\s*\{\s*DUBAI_HOME_FAQS\s*\}/);
    expect(faqDataSrc).not.toContain('"use client"');
  });
});
