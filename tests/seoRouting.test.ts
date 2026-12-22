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
    const usaFaqDataSrc = fs.readFileSync(path.resolve(__dirname, '../src/data/usaHomeFaqs.ts'), 'utf-8');
    expect(pageSrc).toContain('@/data/dubaiHomeFaqs');
    expect(pageSrc).toContain('@/data/usaHomeFaqs');
    expect(pageSrc).not.toMatch(/import\s+FAQ,\s*\{\s*DUBAI_HOME_FAQS\s*\}/);
    expect(faqDataSrc).not.toContain('"use client"');
    expect(usaFaqDataSrc).not.toContain('"use client"');
  });

  it('keeps all USA calculators unlocked free and uses us.homedesignenglish.com in real-estate JSON-LD', () => {
    const tiersSrc = fs.readFileSync(path.resolve(__dirname, '../src/config/calculatorTiers.ts'), 'utf-8');
    const tabsSrc = fs.readFileSync(path.resolve(__dirname, '../src/features/construction/CalculatorTabs.tsx'), 'utf-8');
    expect(tiersSrc).not.toMatch(/'usa-[a-z-]+',\s*$/m);
    expect(tabsSrc).toContain('initialRegion?: "IN" | "US" | "AE"');
    expect(tabsSrc).toContain('const effectiveRegion = region || initialRegion || "IN"');

    const hubFiles = [
      '../src/app/real-estate/page.tsx',
      '../src/app/real-estate/texas/page.tsx',
      '../src/app/real-estate/florida/page.tsx',
      '../src/app/real-estate/california/page.tsx',
    ];
    hubFiles.forEach((rel) => {
      const content = fs.readFileSync(path.resolve(__dirname, rel), 'utf-8');
      expect(content, `${rel} should not leak www domain in US real-estate schema`).not.toContain('www.homedesignenglish.com');
    });
  });

  it('wires the optional Buy a Coffee link strictly to USA surfaces with PostHog tracking', () => {
    const supportSrc = fs.readFileSync(path.resolve(__dirname, '../src/config/support.ts'), 'utf-8');
    const footerSrc = fs.readFileSync(path.resolve(__dirname, '../src/components/layout/Footer.tsx'), 'utf-8');
    const featureSrc = fs.readFileSync(path.resolve(__dirname, '../src/components/layout/CalculatorFeature.tsx'), 'utf-8');

    expect(supportSrc).toContain('https://rzp.io/rzp/eAbWy9tD');
    expect(footerSrc).toContain('showUsaSupportLink');
    expect(footerSrc).toContain('buy_coffee_clicked');
    expect(featureSrc).toContain('effectiveRegion === "US" && (');
    expect(featureSrc).toContain('buy_coffee_clicked');
  });

  it('includes IN, US, and AE blog posts plus /bangalore/faq in sitemap.ts', () => {
    const sitemapSrc = fs.readFileSync(path.resolve(__dirname, '../src/app/sitemap.ts'), 'utf-8');
    expect(sitemapSrc).toContain("r === 'IN' || r === 'INDIA' || r === 'GLOBAL' || !r");
    expect(sitemapSrc).toContain("r === 'US' || r === 'USA' || r === 'GLOBAL'");
    expect(sitemapSrc).toContain("r === 'AE' || r === 'UAE' || r === 'DUBAI' || r === 'GLOBAL'");
    expect(sitemapSrc).toContain('/bangalore/faq');
    expect(sitemapSrc).toContain('/flooring-visualizer');
    expect(sitemapSrc).toContain('/real-estate/flooring-cost-in-');
  });
});
