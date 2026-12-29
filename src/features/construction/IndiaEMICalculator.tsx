"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import Chart from '@/components/ui/Chart';
import { formatCurrency } from '@/utils/currency';
import { useProjectActions } from '@/hooks/useProjectActions';
import WhatsAppShareButton from '@/components/ui/WhatsAppShareButton';
import { INDIA_RATES_UPDATED, INDIA_STATE_STAMP_DUTY } from '@/data/indiaRates';

function formatTenure(totalMonths: number): string {
  const safe = Math.max(0, Math.round(totalMonths));
  const years = Math.floor(safe / 12);
  const months = safe % 12;
  if (years === 0) return `${months} mo${months === 1 ? '' : 's'}`;
  if (months === 0) return `${years} yr${years === 1 ? '' : 's'}`;
  return `${years} yr${years === 1 ? '' : 's'} ${months} mo${months === 1 ? '' : 's'}`;
}

export default function IndiaEMICalculator() {
  const { isSaving, isDownloading, saveProject, downloadSpreadsheetPDF } = useProjectActions('india-emi');

  const [loanAmount, setLoanAmount] = useState<number>(3000000);
  const [interestRate, setInterestRate] = useState<number>(8.5);
  const [tenureYears, setTenureYears] = useState<number>(20);
  const [processingFeePercent, setProcessingFeePercent] = useState<number>(0.5);
  const [annualPrepayment, setAnnualPrepayment] = useState<number>(0);
  const [propertyValue, setPropertyValue] = useState<number>(4000000);
  const [stateKey, setStateKey] = useState<string>('KA');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const amt = params.get('amount') || params.get('loanAmount');
      if (amt && !isNaN(Number(amt)) && Number(amt) > 0) {
        setLoanAmount(Number(amt));
      }
    }
  }, []);

  const safeLoan = Math.max(0, loanAmount || 0);
  const safeRate = Math.max(0, interestRate || 0);
  const safeTenure = Math.max(1, tenureYears || 1);
  const safeFeePct = Math.max(0, processingFeePercent || 0);
  const safePrepay = Math.max(0, annualPrepayment || 0);
  const safePropertyValue = Math.max(0, propertyValue || 0);

  const originalMonths = safeTenure * 12;
  const monthlyRate = safeRate / 12 / 100;

  const emi = useMemo(() => {
    if (safeLoan <= 0) return 0;
    if (monthlyRate === 0) return safeLoan / originalMonths;
    return (safeLoan * monthlyRate * Math.pow(1 + monthlyRate, originalMonths)) / (Math.pow(1 + monthlyRate, originalMonths) - 1);
  }, [safeLoan, monthlyRate, originalMonths]);

  const totalAmountPayable = emi * originalMonths;
  const totalInterest = Math.max(0, totalAmountPayable - safeLoan);
  const processingFee = safeLoan * (safeFeePct / 100);
  const totalCost = totalAmountPayable + processingFee;

  // Month-by-month simulation with annual extra prepayment
  const prepayResult = useMemo(() => {
    if (safeLoan <= 0 || emi <= 0) {
      return { months: 0, totalInterest: 0, interestSaved: 0, monthsSaved: 0, amortization: [] as { year: number; principal: number; interest: number; prepayment: number; balance: number }[] };
    }
    let balance = safeLoan;
    let totalInt = 0;
    let months = 0;
    const maxMonths = originalMonths + 12;
    const amortization: { year: number; principal: number; interest: number; prepayment: number; balance: number }[] = [];

    let yearPrincipal = 0;
    let yearInterest = 0;
    let yearPrepay = 0;

    while (balance > 0.5 && months < maxMonths) {
      months += 1;
      const interestForMonth = balance * monthlyRate;
      let principalForMonth = emi - interestForMonth;
      if (principalForMonth > balance) {
        principalForMonth = balance;
      }
      balance -= principalForMonth;
      totalInt += interestForMonth;
      yearPrincipal += principalForMonth;
      yearInterest += interestForMonth;

      if (safePrepay > 0 && months % 12 === 0 && balance > 0) {
        const extra = Math.min(safePrepay, balance);
        balance -= extra;
        yearPrepay += extra;
      }

      if (months % 12 === 0 || balance <= 0.5) {
        const yearNum = Math.ceil(months / 12);
        if (yearNum <= 5) {
          amortization.push({
            year: yearNum,
            principal: yearPrincipal,
            interest: yearInterest,
            prepayment: yearPrepay,
            balance: Math.max(0, balance),
          });
        }
        yearPrincipal = 0;
        yearInterest = 0;
        yearPrepay = 0;
      }
    }

    return {
      months,
      totalInterest: totalInt,
      interestSaved: Math.max(0, totalInterest - totalInt),
      monthsSaved: Math.max(0, originalMonths - months),
      amortization,
    };
  }, [safeLoan, emi, monthlyRate, originalMonths, safePrepay, totalInterest]);

  const selectedState = useMemo(
    () => INDIA_STATE_STAMP_DUTY.find((s) => s.key === stateKey) || INDIA_STATE_STAMP_DUTY[0],
    [stateKey]
  );

  const stampDutyAmount = Math.round((safePropertyValue * selectedState.stampDutyPct) / 100);
  const registrationAmount = Math.round((safePropertyValue * selectedState.registrationPct) / 100);
  const totalGovtCharges = stampDutyAmount + registrationAmount;
  const downPaymentEstimate = Math.max(0, safePropertyValue - safeLoan);
  const totalClosingCash = downPaymentEstimate + processingFee + totalGovtCharges;

  const chartData = {
    'Principal Amount': safeLoan,
    'Total Interest': safePrepay > 0 ? prepayResult.totalInterest : totalInterest,
  };

  const amortizationTable = prepayResult.amortization;

  const handleDownloadPDF = () => {
    const rows: (string | number)[][] = [
      ["Loan Principal", "Sanctioned loan amount", formatCurrency(safeLoan, 'IN')],
      ["Monthly EMI", `${safeRate}% p.a. for ${safeTenure} years`, formatCurrency(emi, 'IN')],
      ["Total Interest (No Prepay)", `Over ${originalMonths} monthly installments`, formatCurrency(totalInterest, 'IN')],
    ];
    if (safePrepay > 0) {
      rows.push(["Annual Extra Prepayment", `${formatCurrency(safePrepay, 'IN')} paid yearly`, formatCurrency(prepayResult.interestSaved, 'IN') + " saved"]);
      rows.push(["Revised Payoff Tenure", `Saves ${formatTenure(prepayResult.monthsSaved)}`, formatTenure(prepayResult.months)]);
    }
    rows.push(["Processing Fee", `${safeFeePct}% of loan principal`, formatCurrency(processingFee, 'IN')]);
    rows.push([`Stamp Duty (${selectedState.state})`, `${selectedState.stampDutyPct}% of ${formatCurrency(safePropertyValue, 'IN')}`, formatCurrency(stampDutyAmount, 'IN')]);
    rows.push([`Registration Fee (${selectedState.state})`, `${selectedState.registrationPct}% of ${formatCurrency(safePropertyValue, 'IN')}`, formatCurrency(registrationAmount, 'IN')]);
    rows.push(["Est. Upfront Cash Needed", "Down payment + fee + govt. charges", formatCurrency(totalClosingCash, 'IN')]);
    rows.push(
      ...amortizationTable.map((row) => [
        `Year ${row.year} Amortization`,
        `Prin: ${formatCurrency(row.principal, 'IN')} | Int: ${formatCurrency(row.interest, 'IN')}${row.prepayment > 0 ? ` | Prepay: ${formatCurrency(row.prepayment, 'IN')}` : ''}`,
        `Bal: ${formatCurrency(row.balance, 'IN')}`,
      ])
    );
    const specs = [
      `Loan Amount: ${formatCurrency(safeLoan, 'IN')} | Interest Rate: ${safeRate}% p.a. | Tenure: ${safeTenure} Years`,
      `Processing Fee: ${safeFeePct}% | Annual Prepayment: ${safePrepay > 0 ? formatCurrency(safePrepay, 'IN') : 'None'}`,
      `Property Value: ${formatCurrency(safePropertyValue, 'IN')} | State: ${selectedState.state} (${INDIA_RATES_UPDATED})`,
    ];
    downloadSpreadsheetPDF(
      `Home-Loan-EMI-${safeTenure}yr`,
      ["Item", "Details", "Amount (INR)"],
      rows,
      safePrepay > 0 ? "TOTAL LOAN OUTFLOW (WITH PREPAY)" : "TOTAL PAYMENT (INC. FEE)",
      formatCurrency(safePrepay > 0 ? safeLoan + prepayResult.totalInterest + processingFee : totalCost, 'IN'),
      specs
    );
  };

  return (
    <div className="space-y-6 text-gray-800 dark:text-gray-200">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-secondary dark:text-white mb-2">
            Home Loan EMI Calculator
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Calculate your monthly EMI, total interest, and amortization schedule for Indian home loans.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <WhatsAppShareButton
            title="Home Loan EMI Calculation"
            total={`${formatCurrency(emi, 'IN')} / month`}
            details={[
              { label: "Loan Principal", value: formatCurrency(safeLoan, 'IN') },
              { label: "Interest Rate", value: `${safeRate}% p.a.` },
              { label: "Tenure", value: `${safeTenure} Years` },
              { label: "Total Interest", value: formatCurrency(safePrepay > 0 ? prepayResult.totalInterest : totalInterest, 'IN') },
              ...(safePrepay > 0 ? [
                { label: "Annual Prepayment", value: formatCurrency(safePrepay, 'IN') },
                { label: "Interest Saved", value: formatCurrency(prepayResult.interestSaved, 'IN') },
                { label: "Time Saved", value: formatTenure(prepayResult.monthsSaved) },
              ] : []),
              { label: `${selectedState.state} Stamp + Reg`, value: formatCurrency(totalGovtCharges, 'IN') },
              { label: "Total Payment", value: formatCurrency(safePrepay > 0 ? safeLoan + prepayResult.totalInterest + processingFee : totalCost, 'IN') },
            ]}
            variant="compact"
            buttonText="Share on WhatsApp"
          />
          <button
            type="button"
            onClick={handleDownloadPDF}
            disabled={isDownloading}
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-zinc-900 border border-secondary dark:border-zinc-700 text-secondary dark:text-zinc-100 rounded-lg hover:bg-secondary hover:text-white transition-colors disabled:opacity-50 cursor-pointer text-xs sm:text-sm font-semibold"
          >
            <i className={`fas ${isDownloading ? 'fa-spinner fa-spin' : 'fa-file-pdf'}`}></i>
            {isDownloading ? 'Generating...' : 'PDF'}
          </button>
          <button
            onClick={() =>
              saveProject({
                loanAmount: safeLoan,
                interestRate: safeRate,
                tenureYears: safeTenure,
                processingFeePercent: safeFeePct,
                annualPrepayment: safePrepay,
                propertyValue: safePropertyValue,
                stateKey,
                stampDutyAmount,
                registrationAmount,
                emi,
                totalInterest,
                interestSaved: prepayResult.interestSaved,
                monthsSaved: prepayResult.monthsSaved,
              }, 0)
            }
            disabled={isSaving}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 cursor-pointer text-xs sm:text-sm font-semibold"
          >
            <i className={`fas ${isSaving ? 'fa-spinner fa-spin' : 'fa-save'}`}></i>
            {isSaving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Input Form */}
        <div className="lg:col-span-1 space-y-4">
          <Card className="p-5">
            <h3 className="text-lg font-bold mb-4 text-secondary dark:text-white">Loan Details</h3>
            
            <div className="space-y-4">
              <div>
                <Input
                  label="Loan Amount (₹)"
                  type="number"
                  value={loanAmount || ''}
                  onChange={(e) => setLoanAmount(Number(e.target.value))}
                  min={100000}
                />
              </div>

              <div>
                <Input
                  label="Interest Rate (%)"
                  type="number"
                  value={interestRate || ''}
                  onChange={(e) => setInterestRate(Number(e.target.value))}
                  min={6}
                  max={15}
                  step={0.1}
                />
                <input
                  type="range"
                  min="6"
                  max="15"
                  step="0.1"
                  value={interestRate}
                  onChange={(e) => setInterestRate(Number(e.target.value))}
                  className="w-full mt-2 accent-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Loan Tenure (Years)</label>
                <select
                  value={tenureYears}
                  onChange={(e) => setTenureYears(Number(e.target.value))}
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  {[5, 10, 15, 20, 25, 30].map(y => (
                    <option key={y} value={y}>{y} Years</option>
                  ))}
                </select>
              </div>

              <div>
                <Input
                  label="Processing Fee (%)"
                  type="number"
                  value={processingFeePercent || ''}
                  onChange={(e) => setProcessingFeePercent(Number(e.target.value))}
                  min={0}
                  max={2}
                  step={0.1}
                />
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-zinc-800 space-y-2">
                <Input
                  label="Annual Extra Prepayment (₹/yr)"
                  type="number"
                  value={annualPrepayment || ''}
                  onChange={(e) => setAnnualPrepayment(Number(e.target.value))}
                  min={0}
                  step={10000}
                />
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAnnualPrepayment(0)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${safePrepay === 0 ? 'bg-secondary text-white border-secondary' : 'bg-gray-50 dark:bg-zinc-800 border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-zinc-300'}`}
                  >
                    None
                  </button>
                  <button
                    type="button"
                    onClick={() => setAnnualPrepayment(Math.round(emi))}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold border border-amber-300/80 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-300 cursor-pointer hover:bg-amber-100"
                  >
                    1 Extra EMI
                  </button>
                  <button
                    type="button"
                    onClick={() => setAnnualPrepayment(100000)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${safePrepay === 100000 ? 'bg-secondary text-white border-secondary' : 'bg-gray-50 dark:bg-zinc-800 border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-zinc-300'}`}
                  >
                    ₹1L / yr
                  </button>
                </div>
                <p className="text-[11px] text-gray-500">
                  Paying 1 extra EMI/year cuts a 20-year loan by ~3 years with zero floating-rate penalty.
                </p>
              </div>
            </div>
          </Card>

          {/* State-wise Stamp Duty & Registration */}
          <Card className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-secondary dark:text-white">Stamp Duty &amp; Registration</h3>
              <span className="text-[10px] font-semibold text-gray-500">{INDIA_RATES_UPDATED}</span>
            </div>
            <div className="space-y-3">
              <Input
                label="Property Agreement Value (₹)"
                type="number"
                value={propertyValue || ''}
                onChange={(e) => setPropertyValue(Number(e.target.value))}
                min={0}
                step={100000}
              />
              <div>
                <label className="block text-sm font-medium mb-1">State</label>
                <select
                  value={stateKey}
                  onChange={(e) => setStateKey(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm"
                >
                  {INDIA_STATE_STAMP_DUTY.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.state} ({s.stampDutyPct}% + {s.registrationPct}%)
                    </option>
                  ))}
                </select>
              </div>
              <div className="p-3 rounded-xl bg-gray-50 dark:bg-zinc-800/70 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-zinc-400">Stamp Duty ({selectedState.stampDutyPct}%)</span>
                  <span className="font-bold">{formatCurrency(stampDutyAmount, 'IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-zinc-400">Registration Fee ({selectedState.registrationPct}%)</span>
                  <span className="font-bold">{formatCurrency(registrationAmount, 'IN')}</span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-gray-200 dark:border-zinc-700 text-sm">
                  <span className="font-bold text-secondary dark:text-white">Govt. Charges Total</span>
                  <span className="font-extrabold text-primary">{formatCurrency(totalGovtCharges, 'IN')}</span>
                </div>
              </div>
              <p className="text-[11px] text-gray-500 leading-relaxed">
                {selectedState.note}. Indicative residential conveyance rates — verify with local sub-registrar.
              </p>
            </div>
          </Card>
        </div>

        {/* Results & Chart */}
        <div className="lg:col-span-2 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="p-4 bg-primary/5 border-primary/20">
              <p className="text-sm text-gray-600 dark:text-gray-400">Monthly EMI</p>
              <p className="text-2xl font-bold text-primary">{formatCurrency(emi, 'IN')}</p>
            </Card>
            <Card className="p-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {safePrepay > 0 ? 'Interest (With Prepay)' : 'Total Interest'}
              </p>
              <p className="text-2xl font-bold text-secondary dark:text-white">
                {formatCurrency(safePrepay > 0 ? prepayResult.totalInterest : totalInterest, 'IN')}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Payment (inc. fee)</p>
              <p className="text-2xl font-bold text-secondary dark:text-white">
                {formatCurrency(safePrepay > 0 ? safeLoan + prepayResult.totalInterest + processingFee : totalCost, 'IN')}
              </p>
            </Card>
          </div>

          {safePrepay > 0 && (
            <Card className="p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center sm:text-left">
                <div>
                  <p className="text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-400">Interest Saved</p>
                  <p className="text-xl font-extrabold text-emerald-800 dark:text-emerald-300">
                    {formatCurrency(prepayResult.interestSaved, 'IN')}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-400">Tenure Reduced By</p>
                  <p className="text-xl font-extrabold text-emerald-800 dark:text-emerald-300">
                    {formatTenure(prepayResult.monthsSaved)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-400">New Payoff Tenure</p>
                  <p className="text-xl font-extrabold text-emerald-800 dark:text-emerald-300">
                    {formatTenure(prepayResult.months)}
                  </p>
                </div>
              </div>
            </Card>
          )}

          {/* Upfront Closing Cash Summary */}
          <Card className="p-4 bg-amber-50/60 dark:bg-zinc-900 border border-amber-200/80 dark:border-zinc-700">
            <p className="text-xs font-bold uppercase tracking-wider text-secondary dark:text-[#c5a059] mb-2">
              Estimated Upfront Cash at Closing ({selectedState.state})
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-gray-500 block">Down Payment</span>
                <span className="font-bold text-sm">{formatCurrency(downPaymentEstimate, 'IN')}</span>
              </div>
              <div>
                <span className="text-gray-500 block">Processing Fee</span>
                <span className="font-bold text-sm">{formatCurrency(processingFee, 'IN')}</span>
              </div>
              <div>
                <span className="text-gray-500 block">Stamp + Reg.</span>
                <span className="font-bold text-sm">{formatCurrency(totalGovtCharges, 'IN')}</span>
              </div>
              <div>
                <span className="text-gray-500 block">Total Cash Needed</span>
                <span className="font-extrabold text-sm text-primary">{formatCurrency(totalClosingCash, 'IN')}</span>
              </div>
            </div>
          </Card>

          <Card className="p-5 flex flex-col items-center">
            <h3 className="text-lg font-bold mb-4 self-start text-secondary dark:text-white">Breakdown</h3>
            <div className="w-64 h-64">
              <Chart data={chartData} colors={['#1e3a8a', '#d4af37']} />
            </div>
          </Card>
        </div>
      </div>

      {/* Amortization Table */}
      <Card className="p-5 overflow-hidden">
        <h3 className="text-lg font-bold mb-4 text-secondary dark:text-white">
          Amortization Schedule (First 5 Years{safePrepay > 0 ? ', Incl. Prepayment' : ''})
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 dark:bg-zinc-800 border-b border-gray-200 dark:border-zinc-700">
                <th className="p-3 text-sm font-semibold">Year</th>
                <th className="p-3 text-sm font-semibold">Principal Paid</th>
                <th className="p-3 text-sm font-semibold">Interest Paid</th>
                {safePrepay > 0 && <th className="p-3 text-sm font-semibold">Extra Prepay</th>}
                <th className="p-3 text-sm font-semibold">Outstanding Balance</th>
              </tr>
            </thead>
            <tbody>
              {amortizationTable.map((row) => (
                <tr key={row.year} className="border-b border-gray-100 dark:border-zinc-800/50 hover:bg-gray-50/50 dark:hover:bg-zinc-800/50">
                  <td className="p-3 text-sm">{row.year}</td>
                  <td className="p-3 text-sm">{formatCurrency(row.principal, 'IN')}</td>
                  <td className="p-3 text-sm text-yellow-600 dark:text-yellow-500">{formatCurrency(row.interest, 'IN')}</td>
                  {safePrepay > 0 && <td className="p-3 text-sm text-emerald-700 dark:text-emerald-400 font-semibold">{formatCurrency(row.prepayment, 'IN')}</td>}
                  <td className="p-3 text-sm font-medium">{formatCurrency(row.balance, 'IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Bank Rates Comparison */}
      <Card className="p-5">
        <h3 className="text-lg font-bold mb-4 text-secondary dark:text-white">
          Indicative Home Loan Interest Rates ({INDIA_RATES_UPDATED})
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-center">
          <div className="p-3 bg-gray-50 dark:bg-zinc-800 rounded-lg">
            <p className="font-semibold mb-1">SBI</p>
            <p className="text-primary font-bold">8.40%</p>
          </div>
          <div className="p-3 bg-gray-50 dark:bg-zinc-800 rounded-lg">
            <p className="font-semibold mb-1">HDFC</p>
            <p className="text-primary font-bold">8.70%</p>
          </div>
          <div className="p-3 bg-gray-50 dark:bg-zinc-800 rounded-lg">
            <p className="font-semibold mb-1">ICICI</p>
            <p className="text-primary font-bold">8.75%</p>
          </div>
          <div className="p-3 bg-gray-50 dark:bg-zinc-800 rounded-lg">
            <p className="font-semibold mb-1">Axis Bank</p>
            <p className="text-primary font-bold">8.90%</p>
          </div>
          <div className="p-3 bg-gray-50 dark:bg-zinc-800 rounded-lg">
            <p className="font-semibold mb-1">PNB</p>
            <p className="text-primary font-bold">8.45%</p>
          </div>
        </div>
        <p className="text-xs text-gray-500 mt-4 text-center">
          *Rates are subject to change and depend on credit score and loan amount.
        </p>
      </Card>
    </div>
  );
}
