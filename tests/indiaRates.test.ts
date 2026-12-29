import { describe, it, expect } from 'vitest';
import {
  applyIndiaAdjustment,
  getIndiaCityMultiplier,
  INDIA_CITY_MULTIPLIERS,
  INDIA_STATE_STAMP_DUTY,
} from '../src/data/indiaRates';

describe('Centralized India Market Rates & GST Engine', () => {
  it('returns National baseline for unknown or omitted city keys', () => {
    expect(getIndiaCityMultiplier(undefined).key).toBe('national');
    expect(getIndiaCityMultiplier('unknown-city').key).toBe('national');
    expect(getIndiaCityMultiplier('mumbai').laborFactor).toBeGreaterThan(1.2);
    expect(INDIA_CITY_MULTIPLIERS.length).toBeGreaterThanOrEqual(8);
  });

  it('applies separate material and labor multipliers plus optional 18% GST', () => {
    const excl = applyIndiaAdjustment({
      materialCost: 100000,
      laborCost: 50000,
      cityKey: 'bengaluru',
      includeGst: false,
    });
    expect(excl.materialAdjusted).toBe(106000);
    expect(excl.laborAdjusted).toBe(61000);
    expect(excl.subtotal).toBe(167000);
    expect(excl.gstAmount).toBe(0);
    expect(excl.total).toBe(167000);

    const incl = applyIndiaAdjustment({
      materialCost: 100000,
      laborCost: 50000,
      cityKey: 'bengaluru',
      includeGst: true,
    });
    expect(incl.gstAmount).toBe(Math.round(167000 * 0.18));
    expect(incl.total).toBe(167000 + incl.gstAmount);
  });

  it('exposes state-wise stamp duty & registration tables for EMI calculator upgrades', () => {
    const ka = INDIA_STATE_STAMP_DUTY.find((s) => s.key === 'KA');
    const mh = INDIA_STATE_STAMP_DUTY.find((s) => s.key === 'MH');
    expect(ka).toBeDefined();
    expect(mh).toBeDefined();
    expect(ka!.stampDutyPct).toBeGreaterThan(0);
    expect(mh!.registrationPct).toBeGreaterThan(0);
  });
});
