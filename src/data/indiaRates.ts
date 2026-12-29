export const INDIA_RATES_UPDATED = 'Q4 2026';
export const DEFAULT_INDIA_GST_RATE = 0.18;

export interface IndiaCityMultiplier {
  key: string;
  label: string;
  tier: 'Tier 1' | 'Tier 2' | 'Tier 3';
  materialFactor: number;
  laborFactor: number;
}

export const INDIA_CITY_MULTIPLIERS: IndiaCityMultiplier[] = [
  { key: 'national',  label: 'Tier-2 / National Baseline', tier: 'Tier 2', materialFactor: 1.0,  laborFactor: 1.0 },
  { key: 'mumbai',    label: 'Mumbai / MMR (MH)',          tier: 'Tier 1', materialFactor: 1.12, laborFactor: 1.32 },
  { key: 'bengaluru', label: 'Bengaluru (KA)',             tier: 'Tier 1', materialFactor: 1.06, laborFactor: 1.22 },
  { key: 'delhi-ncr', label: 'Delhi NCR (DL/HR/UP)',       tier: 'Tier 1', materialFactor: 1.05, laborFactor: 1.18 },
  { key: 'hyderabad', label: 'Hyderabad (TS)',             tier: 'Tier 1', materialFactor: 1.02, laborFactor: 1.12 },
  { key: 'chennai',   label: 'Chennai (TN)',               tier: 'Tier 1', materialFactor: 1.04, laborFactor: 1.14 },
  { key: 'pune',      label: 'Pune (MH)',                  tier: 'Tier 1', materialFactor: 1.03, laborFactor: 1.15 },
  { key: 'kolkata',   label: 'Kolkata (WB)',               tier: 'Tier 1', materialFactor: 0.99, laborFactor: 1.04 },
  { key: 'ahmedabad', label: 'Ahmedabad (GJ)',             tier: 'Tier 2', materialFactor: 0.98, laborFactor: 1.02 },
  { key: 'tier-3',    label: 'Tier-3 / Smaller Town',      tier: 'Tier 3', materialFactor: 0.96, laborFactor: 0.85 },
];

export interface IndiaStateStampDuty {
  key: string;
  state: string;
  stampDutyPct: number;
  registrationPct: number;
  note: string;
}

export const INDIA_STATE_STAMP_DUTY: IndiaStateStampDuty[] = [
  { key: 'KA', state: 'Karnataka',     stampDutyPct: 5.0, registrationPct: 1.0, note: 'Approx. slab for property > ₹45L' },
  { key: 'MH', state: 'Maharashtra',   stampDutyPct: 6.0, registrationPct: 1.0, note: 'Includes 1% metro cess (~5% for women in select cities)' },
  { key: 'TS', state: 'Telangana',     stampDutyPct: 5.5, registrationPct: 0.5, note: 'Combined transfer & stamp duty approx. 6%' },
  { key: 'TN', state: 'Tamil Nadu',    stampDutyPct: 7.0, registrationPct: 2.0, note: 'Indicative total ~9% (varies by deed type)' },
  { key: 'DL', state: 'Delhi NCR',     stampDutyPct: 6.0, registrationPct: 1.0, note: '4% for female buyers, 6% for male buyers' },
  { key: 'UP', state: 'Uttar Pradesh', stampDutyPct: 7.0, registrationPct: 1.0, note: 'Up to 1% rebate for female buyers (capped)' },
  { key: 'GJ', state: 'Gujarat',       stampDutyPct: 4.9, registrationPct: 1.0, note: 'Women buyers exempt from registration fee' },
  { key: 'WB', state: 'West Bengal',   stampDutyPct: 6.0, registrationPct: 1.0, note: 'Slab varies by urban/rural & property value' },
  { key: 'RJ', state: 'Rajasthan',     stampDutyPct: 6.0, registrationPct: 1.0, note: 'Lower stamp duty for female buyers' },
  { key: 'KL', state: 'Kerala',        stampDutyPct: 8.0, registrationPct: 2.0, note: 'Indicative residential conveyance rates' },
];

export function getIndiaCityMultiplier(cityKey?: string): IndiaCityMultiplier {
  if (!cityKey) return INDIA_CITY_MULTIPLIERS[0];
  const normalized = cityKey.trim().toLowerCase();
  return (
    INDIA_CITY_MULTIPLIERS.find((c) => c.key === normalized) ||
    INDIA_CITY_MULTIPLIERS[0]
  );
}

export interface IndiaCostAdjustmentInput {
  materialCost: number;
  laborCost: number;
  cityKey?: string;
  includeGst?: boolean;
  gstRate?: number;
}

export interface IndiaCostAdjustmentResult {
  city: IndiaCityMultiplier;
  materialAdjusted: number;
  laborAdjusted: number;
  subtotal: number;
  gstRate: number;
  gstAmount: number;
  total: number;
}

export function applyIndiaAdjustment(input: IndiaCostAdjustmentInput): IndiaCostAdjustmentResult {
  const city = getIndiaCityMultiplier(input.cityKey);
  const safeMat = Math.max(0, Number.isFinite(input.materialCost) ? input.materialCost : 0);
  const safeLab = Math.max(0, Number.isFinite(input.laborCost) ? input.laborCost : 0);
  const gstRate = input.gstRate ?? DEFAULT_INDIA_GST_RATE;

  const materialAdjusted = Math.round(safeMat * city.materialFactor);
  const laborAdjusted = Math.round(safeLab * city.laborFactor);
  const subtotal = materialAdjusted + laborAdjusted;
  const gstAmount = input.includeGst ? Math.round(subtotal * gstRate) : 0;
  const total = subtotal + gstAmount;

  return {
    city,
    materialAdjusted,
    laborAdjusted,
    subtotal,
    gstRate,
    gstAmount,
    total,
  };
}
