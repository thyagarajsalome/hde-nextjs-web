import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import {
  formatAmountInWords,
  parseAmountForWords,
  resolvePdfCurrency,
  resolvePdfDomain,
  sanitizePdfText,
} from '../src/utils/pdfFormat';

describe('Print & PDF Output Fixes', () => {
  it('parses decimal currency strings accurately without 100x inflation', () => {
    expect(parseAmountForWords('$1,234.50')).toBe(1235);
    expect(parseAmountForWords('Rs. 1,50,000.25')).toBe(150000);
    expect(parseAmountForWords('AED 1,620,000')).toBe(1620000);
    expect(parseAmountForWords('₹12,50,000')).toBe(1250000);
    expect(parseAmountForWords(0)).toBe(0);
    expect(parseAmountForWords('invalid')).toBe(0);
  });

  it('detects actual currency from formatted amount even on multi-currency Dubai calculators', () => {
    expect(resolvePdfCurrency('₹3,42,75,000', 'dubai-property')).toBe('INR');
    expect(resolvePdfCurrency('$408,000', 'dubai-property')).toBe('USD');
    expect(resolvePdfCurrency('AED 1,500,000', 'dubai-property')).toBe('AED');
    expect(resolvePdfCurrency(1500000, 'dubai-property')).toBe('AED');
    expect(resolvePdfCurrency(250000, 'usa-kitchen-remodel')).toBe('USD');
    expect(resolvePdfCurrency(2500000, 'construction')).toBe('INR');
  });

  it('formats amount in words with matching currency name and numbering system', () => {
    expect(formatAmountInWords('$1,234.50', 'usa-flooring')).toBe(
      'Dollars One Thousand Two Hundred and Thirty Five Only'
    );
    expect(formatAmountInWords('₹12,50,000', 'dubai-property')).toBe(
      'Rupees Twelve Lakh Fifty Thousand Only'
    );
    expect(formatAmountInWords('AED 2,000,000', 'dubai-property')).toBe(
      'Dirhams Two Million Only'
    );
    expect(formatAmountInWords('$500,000', 'dubai-property')).toBe(
      'Dollars Five Hundred Thousand Only'
    );
  });

  it('resolves regional PDF domains and sanitizes non-ASCII glyphs', () => {
    expect(resolvePdfDomain('usa-roofing')).toBe('us.homedesignenglish.com');
    expect(resolvePdfDomain('dubai-property')).toBe('dubai.homedesignenglish.com');
    expect(resolvePdfDomain('construction')).toBe('www.homedesignenglish.com');
    expect(sanitizePdfText('₹ 12,000 – Tax • Info\u00a0here')).toBe('Rs. 12,000 - Tax | Info here');
  });

  it('hides global chrome during printing and includes clean @media print CSS', () => {
    const headerSrc = fs.readFileSync(path.resolve(__dirname, '../src/components/layout/Header.tsx'), 'utf-8');
    const footerSrc = fs.readFileSync(path.resolve(__dirname, '../src/components/layout/Footer.tsx'), 'utf-8');
    const bannerSrc = fs.readFileSync(path.resolve(__dirname, '../src/components/layout/AndroidInstallBanner.tsx'), 'utf-8');
    const cssSrc = fs.readFileSync(path.resolve(__dirname, '../src/styles/global.css'), 'utf-8');
    const bankPdfSrc = fs.readFileSync(path.resolve(__dirname, '../src/services/bankEstimatePdfService.ts'), 'utf-8');
    const dubaiCalcSrc = fs.readFileSync(path.resolve(__dirname, '../src/components/dubai/DubaiPropertyCalculatorClient.tsx'), 'utf-8');
    const actionsSrc = fs.readFileSync(path.resolve(__dirname, '../src/hooks/useProjectActions.ts'), 'utf-8');

    expect(headerSrc).toContain('print:hidden');
    expect(footerSrc).toContain('print:hidden');
    expect(bannerSrc).toContain('print:hidden');
    expect(cssSrc).toContain('@media print');
    expect(cssSrc).toContain('min-width: 0 !important');
    expect(bankPdfSrc).not.toContain('flush flush');
    expect(bankPdfSrc).toContain('isDefaultClientName');
    const constructionSrc = fs.readFileSync(path.resolve(__dirname, '../src/features/construction/ConstructionCalculator.tsx'), 'utf-8');
    expect(constructionSrc).toContain('clientName: borrowerName.trim() || undefined');
    expect(dubaiCalcSrc).not.toContain('2% Agency Commission + 5% VAT');
    expect(actionsSrc).toContain('format: isUSProject ? "letter" : "a4"');
    expect(actionsSrc).toContain('splitTextToSize');
  });

  it('wires spreadsheet PDF export across all construction calculators with zero legacy screenshot PDF calls', () => {
    const calcDir = path.resolve(__dirname, '../src/features/construction');
    const calcFiles = fs.readdirSync(calcDir).filter((f) => f.endsWith('Calculator.tsx'));
    expect(calcFiles.length).toBeGreaterThanOrEqual(30);

    calcFiles.forEach((file) => {
      const content = fs.readFileSync(path.join(calcDir, file), 'utf-8');
      expect(content, `${file} should support downloadSpreadsheetPDF`).toContain('downloadSpreadsheetPDF');
      expect(content, `${file} should not use legacy html2canvas downloadPDF`).not.toMatch(/\bdownloadPDF\(/);
    });
  });
});
