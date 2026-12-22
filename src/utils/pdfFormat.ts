export type PdfCurrencyCode = 'INR' | 'USD' | 'AED';

export function resolvePdfDomain(projectType: string): string {
  if (projectType.startsWith('usa-')) return 'us.homedesignenglish.com';
  if (projectType.startsWith('dubai-')) return 'dubai.homedesignenglish.com';
  return 'www.homedesignenglish.com';
}

export function resolvePdfCurrency(amount: number | string, projectType: string): PdfCurrencyCode {
  if (typeof amount === 'string') {
    const raw = amount.toUpperCase();
    if (amount.includes('₹') || /\bINR\b|\bRS\.?/.test(raw)) return 'INR';
    if (/\bAED\b/.test(raw) || amount.includes('د.إ')) return 'AED';
    if (amount.includes('$') || /\bUSD\b/.test(raw)) return 'USD';
  }

  if (projectType.startsWith('dubai-')) return 'AED';
  if (projectType.startsWith('usa-')) return 'USD';
  return 'INR';
}

export function parseAmountForWords(amount: number | string): number {
  if (typeof amount === 'number') {
    return Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  }

  // Strip commas and extract the first valid numeric token (ignoring dots in prefixes like "Rs.")
  const withoutCommas = amount.replace(/,/g, '');
  const match = withoutCommas.match(/-?\d+(?:\.\d+)?/);
  if (!match) return 0;
  const parsed = Number.parseFloat(match[0]);
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, Math.round(parsed));
}

export function sanitizePdfText(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/₹\s?/g, 'Rs. ')
    .replace(/[\u00a0\u202f]/g, ' ')
    .replace(/[–—]/g, '-')
    .replace(/•/g, '|');
}

export function formatAmountInWords(amount: number | string, projectType: string): string {
  const num = parseAmountForWords(amount);
  const currency = resolvePdfCurrency(amount, projectType);
  const currencyWord =
    currency === 'AED' ? 'Dirhams' : currency === 'USD' ? 'Dollars' : 'Rupees';

  if (num === 0) return `${currencyWord} Zero Only`;

  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function numToWordsIndian(n: number): string {
    if (n < 20) return ones[n];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + ones[n % 10] : '');
    if (n < 1000) return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 !== 0 ? ' and ' + numToWordsIndian(n % 100) : '');
    if (n < 100000) {
      return numToWordsIndian(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 !== 0 ? ' ' + numToWordsIndian(n % 1000) : '');
    }
    if (n < 10000000) {
      return numToWordsIndian(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 !== 0 ? ' ' + numToWordsIndian(n % 100000) : '');
    }
    return numToWordsIndian(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 !== 0 ? ' ' + numToWordsIndian(n % 10000000) : '');
  }

  function numToWordsInternational(n: number): string {
    if (n < 20) return ones[n];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + ones[n % 10] : '');
    if (n < 1000) return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 !== 0 ? ' and ' + numToWordsInternational(n % 100) : '');
    if (n < 1000000) {
      return numToWordsInternational(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 !== 0 ? ' ' + numToWordsInternational(n % 1000) : '');
    }
    if (n < 1000000000) {
      return numToWordsInternational(Math.floor(n / 1000000)) + ' Million' + (n % 1000000 !== 0 ? ' ' + numToWordsInternational(n % 1000000) : '');
    }
    return numToWordsInternational(Math.floor(n / 1000000000)) + ' Billion' + (n % 1000000000 !== 0 ? ' ' + numToWordsInternational(n % 1000000000) : '');
  }

  const words = currency === 'INR' ? numToWordsIndian(num) : numToWordsInternational(num);
  return `${currencyWord} ${words} Only`;
}
