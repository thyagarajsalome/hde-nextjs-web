"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import Chart from "@/components/ui/Chart";
import { useProjectActions } from "@/hooks/useProjectActions";

interface YearSnapshot {
  year: number;
  cumulativeRent: number;
  buyOutflows: number;
  homeValue: number;
  remainingBalance: number;
  sellingCosts: number;
  netProceeds: number;
  buyNetCost: number;
}

export default function USARentVsBuyCalculator() {
  const { downloadSpreadsheetPDF, isDownloading } = useProjectActions("usa-rent-vs-buy");
  const [rent, setRent] = useState(2500);
  const [homePrice, setHomePrice] = useState(400000);
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [interestRate, setInterestRate] = useState(6.5);
  const [propertyTaxRate, setPropertyTaxRate] = useState(1.8);
  const [horizonYears, setHorizonYears] = useState(7);

  // Advanced real-world assumptions
  const [loanTerm, setLoanTerm] = useState(30);
  const [rentGrowthPct, setRentGrowthPct] = useState(3.0);
  const [appreciationPct, setAppreciationPct] = useState(3.5);
  const [maintenancePct, setMaintenancePct] = useState(1.0);
  const [monthlyInsurance, setMonthlyInsurance] = useState(140);
  const [monthlyHoa, setMonthlyHoa] = useState(0);
  const [buyingClosingPct, setBuyingClosingPct] = useState(3.0);
  const [sellingCostPct, setSellingCostPct] = useState(6.0);

  const simulation = useMemo(() => {
    const safePrice = Math.max(0, homePrice);
    const safeRent = Math.max(0, rent);
    const safeDownPct = Math.min(100, Math.max(0, downPaymentPct));
    const safeTermYears = Math.max(1, loanTerm);
    const totalPayments = safeTermYears * 12;

    const downPayment = safePrice * (safeDownPct / 100);
    const principal = Math.max(0, safePrice - downPayment);
    const buyingClosingCosts = safePrice * (Math.max(0, buyingClosingPct) / 100);

    const monthlyRate = Math.max(0, interestRate) / 100 / 12;
    const monthlyPI =
      principal <= 0
        ? 0
        : monthlyRate === 0
        ? principal / totalPayments
        : principal *
          ((monthlyRate * Math.pow(1 + monthlyRate, totalPayments)) /
            (Math.pow(1 + monthlyRate, totalPayments) - 1));

    const monthlyTaxBase = (safePrice * (Math.max(0, propertyTaxRate) / 100)) / 12;
    const monthlyPitiHoa = monthlyPI + monthlyTaxBase + Math.max(0, monthlyInsurance) + Math.max(0, monthlyHoa);

    const yearlySnapshots: YearSnapshot[] = [];
    let balance = principal;
    let cumulativeRent = 0;
    let cumulativeInterest = 0;
    let cumulativePrincipal = 0;
    let cumulativeTax = 0;
    let cumulativeInsuranceHoa = 0;
    let cumulativeMaintenance = 0;
    let buyOutflows = downPayment + buyingClosingCosts;
    let breakEvenYear: number | null = null;

    const maxYears = 30;
    for (let yr = 1; yr <= maxYears; yr++) {
      const annualRentMultiplier = Math.pow(1 + Math.max(0, rentGrowthPct) / 100, yr - 1);
      const currentMonthRent = safeRent * annualRentMultiplier;
      const homeValue = safePrice * Math.pow(1 + Math.max(-20, appreciationPct) / 100, yr);
      const yrTax = homeValue * (Math.max(0, propertyTaxRate) / 100);
      const yrMaint = homeValue * (Math.max(0, maintenancePct) / 100);
      const yrInsHoa = (Math.max(0, monthlyInsurance) + Math.max(0, monthlyHoa)) * 12;

      let yrPI = 0;
      let yrInterest = 0;
      let yrPrincipal = 0;

      for (let m = 0; m < 12; m++) {
        const monthIndex = (yr - 1) * 12 + m;
        if (monthIndex < totalPayments && balance > 0) {
          const interestM = balance * monthlyRate;
          const principalM = Math.min(balance, monthlyPI - interestM);
          yrInterest += interestM;
          yrPrincipal += principalM;
          yrPI += interestM + principalM;
          balance = Math.max(0, balance - principalM);
        }
      }

      cumulativeRent += currentMonthRent * 12;
      buyOutflows += yrPI + yrTax + yrMaint + yrInsHoa;

      if (yr <= horizonYears) {
        cumulativeInterest += yrInterest;
        cumulativePrincipal += yrPrincipal;
        cumulativeTax += yrTax;
        cumulativeInsuranceHoa += yrInsHoa;
        cumulativeMaintenance += yrMaint;
      }

      const sellingCosts = homeValue * (Math.max(0, sellingCostPct) / 100);
      const netProceeds = homeValue - balance - sellingCosts;
      const buyNetCost = buyOutflows - netProceeds;

      if (breakEvenYear === null && buyNetCost <= cumulativeRent) {
        breakEvenYear = yr;
      }

      yearlySnapshots.push({
        year: yr,
        cumulativeRent,
        buyOutflows,
        homeValue,
        remainingBalance: balance,
        sellingCosts,
        netProceeds,
        buyNetCost,
      });
    }

    const active = yearlySnapshots[Math.min(Math.max(1, horizonYears), maxYears) - 1];
    const netSavingsForBuying = active.cumulativeRent - active.buyNetCost;
    const equityAtHorizon = active.homeValue - active.remainingBalance;

    return {
      downPayment,
      buyingClosingCosts,
      monthlyPI,
      monthlyTaxBase,
      monthlyPitiHoa,
      active,
      equityAtHorizon,
      netSavingsForBuying,
      breakEvenYear,
      cumulativeInterest,
      cumulativePrincipal,
      cumulativeTax,
      cumulativeInsuranceHoa,
      cumulativeMaintenance,
    };
  }, [
    rent,
    homePrice,
    downPaymentPct,
    interestRate,
    propertyTaxRate,
    horizonYears,
    loanTerm,
    rentGrowthPct,
    appreciationPct,
    maintenancePct,
    monthlyInsurance,
    monthlyHoa,
    buyingClosingPct,
    sellingCostPct,
  ]);

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(val);

  const buyingWins = simulation.netSavingsForBuying >= 0;

  const handleDownloadPDF = () => {
    const rows: (string | number)[][] = [
      [`Total Rent Paid (${horizonYears} yrs)`, `Starts ${formatCurrency(rent)}/mo (+${rentGrowthPct}%/yr)`, formatCurrency(simulation.active.cumulativeRent)],
      ["True Net Cost of Buying", buyingWins ? `Saves ${formatCurrency(simulation.netSavingsForBuying)} vs. renting` : `Costs ${formatCurrency(Math.abs(simulation.netSavingsForBuying))} more than renting`, formatCurrency(simulation.active.buyNetCost)],
      ["Upfront Cash Required", `${downPaymentPct}% down + ${buyingClosingPct}% buyer closing`, formatCurrency(simulation.downPayment + simulation.buyingClosingCosts)],
      ["Initial Monthly PITI + HOA", "Principal, interest, tax, insurance & HOA", formatCurrency(simulation.monthlyPitiHoa)],
      ["Mortgage Interest Paid", `${loanTerm}-yr term @ ${interestRate}% APR`, formatCurrency(simulation.cumulativeInterest)],
      ["Tax, Ins/HOA & Maintenance", `Over ${horizonYears} years`, formatCurrency(simulation.cumulativeTax + simulation.cumulativeInsuranceHoa + simulation.cumulativeMaintenance)],
      ["Est. Home Value at Exit", `${appreciationPct}% annual appreciation`, formatCurrency(simulation.active.homeValue)],
      ["Net Sale Proceeds", `After ${sellingCostPct}% selling costs & payoff`, formatCurrency(simulation.active.netProceeds)],
      ["Estimated Break-Even Year", "Buy net cost <= cumulative rent", simulation.breakEvenYear !== null ? `Year ${simulation.breakEvenYear}` : "> 30 Years"],
    ];
    const specs = [
      `Home Price: ${formatCurrency(homePrice)} | Down: ${downPaymentPct}% | Rate: ${interestRate}% (${loanTerm} yrs)`,
      `Monthly Rent: ${formatCurrency(rent)} | Horizon: ${horizonYears} Years | Tax Rate: ${propertyTaxRate}%`,
    ];
    downloadSpreadsheetPDF(
      `Rent-vs-Buy-${horizonYears}yr`,
      ["Line Item", "Details", "Amount (USD)"],
      rows,
      buyingWins ? "NET SAVINGS (BUYING)" : "NET SAVINGS (RENTING)",
      formatCurrency(Math.abs(simulation.netSavingsForBuying)),
      specs
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Inputs Section */}
      <div className="lg:col-span-4 space-y-5">
        <Card title="Rent vs. Buy Inputs">
          <div className="space-y-4">
            <Input
              label="Current Monthly Rent ($)"
              type="number"
              value={rent}
              onChange={(e) => setRent(Number(e.target.value))}
              icon="fas fa-home"
            />
            <Input
              label="Target Home Price ($)"
              type="number"
              value={homePrice}
              onChange={(e) => setHomePrice(Number(e.target.value))}
              icon="fas fa-dollar-sign"
            />
            <Input
              label="Down Payment (%)"
              type="number"
              value={downPaymentPct}
              onChange={(e) => setDownPaymentPct(Number(e.target.value))}
              icon="fas fa-percent"
            />
            <Input
              label="Mortgage Interest Rate (%)"
              type="number"
              value={interestRate}
              onChange={(e) => setInterestRate(Number(e.target.value))}
              icon="fas fa-chart-line"
            />
            <Input
              label="Annual Property Tax Rate (%)"
              type="number"
              value={propertyTaxRate}
              onChange={(e) => setPropertyTaxRate(Number(e.target.value))}
              icon="fas fa-building"
            />

            <div className="relative mb-0 group">
              <select
                value={horizonYears}
                onChange={(e) => setHorizonYears(Number(e.target.value))}
                className="peer w-full py-3.5 px-4 border-2 border-gray-200 dark:border-zinc-700 rounded-xl outline-none text-gray-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all duration-200"
              >
                <option value={5}>5 Years</option>
                <option value={7}>7 Years (US Average Stay)</option>
                <option value={10}>10 Years</option>
                <option value={15}>15 Years</option>
              </select>
              <label className="absolute z-20 text-xs font-bold text-primary bg-white dark:bg-zinc-900 px-2 rounded-md -top-2.5 left-3">
                Planned Stay Horizon
              </label>
            </div>

            <details className="pt-2 border-t border-gray-100 dark:border-zinc-800 group">
              <summary className="text-xs font-bold text-[#0f2042] dark:text-[#c5a059] cursor-pointer list-none flex items-center justify-between py-1">
                <span>Advanced Assumptions (Appreciation, HOA &amp; Closing)</span>
                <i className="fas fa-chevron-down text-[10px] transition-transform group-open:rotate-180"></i>
              </summary>
              <div className="space-y-3 pt-3">
                <Input
                  label="Loan Term (years)"
                  type="number"
                  value={loanTerm}
                  onChange={(e) => setLoanTerm(Number(e.target.value))}
                  icon="fas fa-calendar-alt"
                />
                <Input
                  label="Annual Home Appreciation (%)"
                  type="number"
                  value={appreciationPct}
                  onChange={(e) => setAppreciationPct(Number(e.target.value))}
                  icon="fas fa-arrow-trend-up"
                />
                <Input
                  label="Annual Rent Growth (%)"
                  type="number"
                  value={rentGrowthPct}
                  onChange={(e) => setRentGrowthPct(Number(e.target.value))}
                  icon="fas fa-percent"
                />
                <Input
                  label="Annual Maintenance (% of value)"
                  type="number"
                  value={maintenancePct}
                  onChange={(e) => setMaintenancePct(Number(e.target.value))}
                  icon="fas fa-tools"
                />
                <Input
                  label="Monthly Insurance ($)"
                  type="number"
                  value={monthlyInsurance}
                  onChange={(e) => setMonthlyInsurance(Number(e.target.value))}
                  icon="fas fa-shield-alt"
                />
                <Input
                  label="Monthly HOA Dues ($)"
                  type="number"
                  value={monthlyHoa}
                  onChange={(e) => setMonthlyHoa(Number(e.target.value))}
                  icon="fas fa-city"
                />
                <Input
                  label="Buyer Closing Costs (%)"
                  type="number"
                  value={buyingClosingPct}
                  onChange={(e) => setBuyingClosingPct(Number(e.target.value))}
                  icon="fas fa-file-invoice-dollar"
                />
                <Input
                  label="Future Selling Costs (%)"
                  type="number"
                  value={sellingCostPct}
                  onChange={(e) => setSellingCostPct(Number(e.target.value))}
                  icon="fas fa-handshake"
                />
              </div>
            </details>
          </div>
        </Card>
      </div>

      {/* Results Section */}
      <div className="lg:col-span-8 space-y-6">
        {/* Clear Verdict Banner */}
        <div
          className={`rounded-2xl border-2 p-5 sm:p-6 shadow-xs ${
            buyingWins
              ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800"
              : "bg-amber-50 dark:bg-amber-950/25 border-amber-200 dark:border-amber-800"
          }`}
        >
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full mb-2 ${
              buyingWins
                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300"
                : "bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200"
            }`}
          >
            {buyingWins ? "Buying Wins" : "Renting Saves More"} Over {horizonYears} Years
          </span>
          <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-zinc-100">
            {buyingWins
              ? `Buying saves ${formatCurrency(simulation.netSavingsForBuying)} net vs. renting`
              : `Renting saves ${formatCurrency(Math.abs(simulation.netSavingsForBuying))} net vs. buying`}
          </h3>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-zinc-300 mt-1.5">
            {simulation.breakEvenYear !== null
              ? `Estimated break-even point: Year ${simulation.breakEvenYear} (after accounting for appreciation, closing costs, maintenance, and selling fees).`
              : "Buying does not break even within 30 years under these rent, tax, and appreciation assumptions."}
          </p>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <Card className="!p-4 bg-primary/5 border-primary/20">
            <h4 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Monthly PITI + HOA</h4>
            <div className="text-2xl font-black text-[#0f2042] dark:text-[#c5a059]">{formatCurrency(simulation.monthlyPitiHoa)}</div>
            <p className="text-[11px] text-gray-500 mt-1">Initial monthly payment</p>
          </Card>

          <Card className="!p-4 bg-blue-50 dark:bg-blue-950/30 border-blue-100 dark:border-blue-900">
            <h4 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Starting Rent</h4>
            <div className="text-2xl font-black text-blue-700 dark:text-blue-400">{formatCurrency(rent)}</div>
            <p className="text-[11px] text-gray-500 mt-1">Grows {rentGrowthPct}% / yr</p>
          </Card>

          <Card className="!p-4 bg-emerald-50 dark:bg-emerald-950/30 border-emerald-100 dark:border-emerald-900">
            <h4 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Year {horizonYears} Equity</h4>
            <div className="text-2xl font-black text-emerald-700 dark:text-emerald-400">{formatCurrency(simulation.equityAtHorizon)}</div>
            <p className="text-[11px] text-gray-500 mt-1">Est. value {formatCurrency(simulation.active.homeValue)}</p>
          </Card>

          <Card className="!p-4 bg-slate-50 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800">
            <h4 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Break-Even Year</h4>
            <div className="text-2xl font-black text-slate-900 dark:text-zinc-100">
              {simulation.breakEvenYear !== null ? `Year ${simulation.breakEvenYear}` : "> 30 Yrs"}
            </div>
            <p className="text-[11px] text-gray-500 mt-1">Cash needed: {formatCurrency(simulation.downPayment + simulation.buyingClosingCosts)}</p>
          </Card>
        </div>

        <Card title={`${horizonYears}-Year Net Cost Breakdown`}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div className="space-y-3 text-sm">
              <div className="flex justify-between items-center p-3 bg-blue-50/70 dark:bg-blue-950/20 rounded-lg border border-blue-100 dark:border-blue-900/40">
                <span className="font-semibold text-gray-700 dark:text-zinc-200">Total Rent Paid ({horizonYears} yrs)</span>
                <span className="font-black text-blue-700 dark:text-blue-400">{formatCurrency(simulation.active.cumulativeRent)}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-zinc-900 rounded-lg">
                <span className="font-semibold text-gray-700 dark:text-zinc-300">True Net Cost of Buying</span>
                <span className="font-black text-gray-900 dark:text-zinc-100">{formatCurrency(simulation.active.buyNetCost)}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-zinc-900 rounded-lg text-xs">
                <span className="text-gray-600 dark:text-zinc-400">Upfront Cash (Down + {buyingClosingPct}% Closing)</span>
                <span className="font-bold text-gray-800 dark:text-zinc-200">{formatCurrency(simulation.downPayment + simulation.buyingClosingCosts)}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-zinc-900 rounded-lg text-xs">
                <span className="text-gray-600 dark:text-zinc-400">Mortgage Interest Paid</span>
                <span className="font-bold text-gray-800 dark:text-zinc-200">{formatCurrency(simulation.cumulativeInterest)}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-zinc-900 rounded-lg text-xs">
                <span className="text-gray-600 dark:text-zinc-400">Property Tax + Ins/HOA + Maintenance</span>
                <span className="font-bold text-gray-800 dark:text-zinc-200">
                  {formatCurrency(simulation.cumulativeTax + simulation.cumulativeInsuranceHoa + simulation.cumulativeMaintenance)}
                </span>
              </div>
              <div className="flex justify-between items-center p-3 bg-emerald-50 dark:bg-emerald-950/30 rounded-lg border border-emerald-100 dark:border-emerald-900 text-xs">
                <span className="font-semibold text-emerald-800 dark:text-emerald-300">Net Sale Proceeds (After {sellingCostPct}% Costs)</span>
                <span className="font-black text-emerald-700 dark:text-emerald-400">{formatCurrency(simulation.active.netProceeds)}</span>
              </div>
            </div>

            <div className="h-64">
              <Chart
                data={{
                  "Total Rent": simulation.active.cumulativeRent,
                  "Mortgage Interest": simulation.cumulativeInterest,
                  "Taxes & Maintenance": simulation.cumulativeTax + simulation.cumulativeMaintenance,
                  "Insurance & HOA": simulation.cumulativeInsuranceHoa,
                  "Principal Paid": simulation.cumulativePrincipal,
                }}
                colors={["#ef4444", "#f97316", "#eab308", "#3b82f6", "#22c55e"]}
              />
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-gray-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-gray-500">
              Planning your next step? Check localized tax rates and required salary:
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadPDF}
                disabled={isDownloading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0f2042] hover:bg-[#1a3360] text-white font-semibold cursor-pointer disabled:opacity-50"
              >
                <i className={`fas ${isDownloading ? "fa-spinner fa-spin" : "fa-file-pdf"}`}></i>
                <span>{isDownloading ? "Generating..." : "Download PDF"}</span>
              </button>
              <Link
                href="/real-estate"
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold no-underline"
              >
                Explore City Calculators &rarr;
              </Link>
              <Link
                href="/blog/rent-vs-buy-a-house-in-2026"
                className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-semibold no-underline"
              >
                Read 2026 Rent vs. Buy Guide &rarr;
              </Link>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
