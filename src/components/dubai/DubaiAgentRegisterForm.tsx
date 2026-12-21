"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { supabase } from "@/config/supabaseClient";
import { DUBAI_AREAS } from "@/data/dubaiAreas";

const SPECIALTY_OPTIONS = [
  "Off-Plan & New Developer Launches",
  "Ready Residential Apartments",
  "Luxury Villas & Mansions",
  "Waterfront & Island Penthouses",
  "Commercial Real Estate & Offices",
  "High-Net-Worth Portfolio Advisory",
];

// Block disposable/temporary throwaway email providers used by spammers
const DISPOSABLE_EMAIL_DOMAINS = new Set([
  "tempmail.com", "mailinator.com", "10minutemail.com", "guerrillamail.com",
  "throwawaymail.com", "yopmail.com", "trashmail.com", "sharklasers.com",
  "dispostable.com", "fakemailgenerator.com", "generator.email", "inboxbear.com",
  "getnada.com", "temp-mail.org", "fakeinbox.com", "mohmal.com", "trashmail.net",
  "maildrop.cc", "crazymailing.com", "nada.ltd"
]);

// Detect obvious repetitive or sequential dummy numbers (e.g. 0000, 1111, 1234, 12345, 99999)
function isFakeNumberSequence(val: string): boolean {
  if (/^(\d)\1+$/.test(val)) return true;
  const sequential = ["1234", "12345", "123456", "23456", "34567", "45678", "54321", "654321", "98765", "987654", "012345"];
  return sequential.includes(val);
}

// Validate RERA Broker Registration Number (BRN)
// Dubai Land Department issues 4 to 6 digit BRNs to licensed real estate brokers
export function validateReraBRN(raw: string): { isValid: boolean; cleaned: string; message: string } {
  const cleaned = raw.replace(/[^0-9]/g, "");
  if (!cleaned) {
    return { isValid: false, cleaned: "", message: "BRN is required." };
  }
  if (cleaned.length < 4 || cleaned.length > 6) {
    return { isValid: false, cleaned, message: "BRN must be a 4 to 6-digit number from your DLD Broker Card." };
  }
  if (isFakeNumberSequence(cleaned)) {
    return { isValid: false, cleaned, message: "Please enter an authentic, non-dummy Broker Registration Number." };
  }
  return { isValid: true, cleaned, message: "Valid 4–6 digit BRN format." };
}

// Validate RERA Office Registration Number (ORN)
// Dubai Land Department issues 3 to 6 digit ORNs to licensed brokerage agencies
export function validateReraORN(raw: string): { isValid: boolean; cleaned: string; message: string } {
  const cleaned = raw.replace(/[^0-9]/g, "");
  if (!cleaned) {
    return { isValid: false, cleaned: "", message: "ORN is required." };
  }
  if (cleaned.length < 3 || cleaned.length > 6) {
    return { isValid: false, cleaned, message: "ORN must be a 3 to 6-digit company license number from DLD." };
  }
  if (isFakeNumberSequence(cleaned)) {
    return { isValid: false, cleaned, message: "Please enter an authentic, non-dummy Agency Registration Number." };
  }
  return { isValid: true, cleaned, message: "Valid 3–6 digit ORN format." };
}

export interface DubaiAgentRegisterFormProps {
  defaultFocusArea?: string;
  source?: string;
}

export default function DubaiAgentRegisterForm({
  defaultFocusArea,
  source,
}: DubaiAgentRegisterFormProps = {}) {
  const [formData, setFormData] = useState({
    fullName: "",
    agencyName: "",
    reraBrn: "",
    reraOrn: "",
    dldPermitOrUrl: "",
    email: "",
    phone: "",
    whatsapp: "",
    experienceYears: "3-5 years",
    specialties: ["Off-Plan & New Developer Launches", "Ready Residential Apartments"] as string[],
    focusAreas: defaultFocusArea ? [defaultFocusArea] : (["Dubai Marina", "Downtown Dubai", "Business Bay"] as string[]),
    agreedCommission: 25,
    termsAgreed: false,
    honeypot: "", // Bot trap: hidden from real users
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [submittedSummary, setSubmittedSummary] = useState<{
    name: string;
    brn: string;
    focusCount: number;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [showTermsModal, setShowTermsModal] = useState(false);

  // Live real-time validation states
  const brnValidation = useMemo(() => {
    if (!formData.reraBrn) return null;
    return validateReraBRN(formData.reraBrn);
  }, [formData.reraBrn]);

  const ornValidation = useMemo(() => {
    if (!formData.reraOrn) return null;
    return validateReraORN(formData.reraOrn);
  }, [formData.reraOrn]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const toggleSpecialty = (spec: string) => {
    setFormData(prev => {
      const exists = prev.specialties.includes(spec);
      return {
        ...prev,
        specialties: exists ? prev.specialties.filter(s => s !== spec) : [...prev.specialties, spec]
      };
    });
  };

  const toggleFocusArea = (areaName: string) => {
    setFormData(prev => {
      const exists = prev.focusAreas.includes(areaName);
      return {
        ...prev,
        focusAreas: exists ? prev.focusAreas.filter(a => a !== areaName) : [...prev.focusAreas, areaName]
      };
    });
  };

  const handleSelectAllAreas = () => {
    setFormData(prev => ({
      ...prev,
      focusAreas: DUBAI_AREAS.map(a => a.name)
    }));
  };

  const handleClearAreas = () => {
    setFormData(prev => ({
      ...prev,
      focusAreas: []
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 1. Anti-Bot Honeypot Trap
    if (formData.honeypot) {
      console.warn("Spam bot detected via honeypot field.");
      setErrorMsg("Submission rejected. Please refresh and try again.");
      return;
    }

    // 2. Anti-Spam Submission Rate-Limiter (60s session cooldown)
    if (typeof window !== "undefined") {
      const lastSubmit = sessionStorage.getItem("hde_agent_submit_cooldown");
      if (lastSubmit && Date.now() - parseInt(lastSubmit, 10) < 60000) {
        setErrorMsg("A broker application was recently submitted from your browser. Please wait 60 seconds before submitting another.");
        return;
      }
    }

    // 3. Name & Agency Spam Checks
    const trimmedName = formData.fullName.trim();
    if (trimmedName.length < 3) {
      setErrorMsg("Please enter your complete, authentic full name.");
      return;
    }
    const spamKeywords = ["test", "dummy", "fake", "asdf", "qwerty", "spam", "none", "null", "admin"];
    if (spamKeywords.includes(trimmedName.toLowerCase())) {
      setErrorMsg("Please provide your authentic full name as registered on your DLD broker card.");
      return;
    }

    const trimmedAgency = formData.agencyName.trim();
    if (trimmedAgency.length < 3 || spamKeywords.includes(trimmedAgency.toLowerCase())) {
      setErrorMsg("Please provide your registered agency name as per the DLD commercial license.");
      return;
    }

    // 4. Dubai Land Department (RERA) Credential Validation
    const brnCheck = validateReraBRN(formData.reraBrn);
    if (!brnCheck.isValid) {
      setErrorMsg(`Invalid RERA BRN: ${brnCheck.message}`);
      return;
    }

    const ornCheck = validateReraORN(formData.reraOrn);
    if (!ornCheck.isValid) {
      setErrorMsg(`Invalid RERA ORN: ${ornCheck.message}`);
      return;
    }

    // 5. Business Email Validation & Disposable Domain Blocker
    const emailLower = formData.email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailLower)) {
      setErrorMsg("Please enter a valid business email address.");
      return;
    }
    const emailDomain = emailLower.split("@")[1];
    if (DISPOSABLE_EMAIL_DOMAINS.has(emailDomain)) {
      setErrorMsg("Temporary or disposable email addresses are blocked. Please use an authentic brokerage or business email.");
      return;
    }

    // 6. Phone Number Sanity Check
    const phoneDigits = formData.phone.replace(/[^0-9]/g, "");
    if (phoneDigits.length < 8 || phoneDigits.length > 15) {
      setErrorMsg("Please enter a valid phone number with country code (e.g. +971 50 123 4567).");
      return;
    }
    if (/^(\d)\1{6,}$/.test(phoneDigits) || phoneDigits.startsWith("000000")) {
      setErrorMsg("Please enter a genuine phone number.");
      return;
    }

    // 7. Referral Agreement & Focus Communities
    if (!formData.termsAgreed) {
      setErrorMsg("Please accept the RERA Referral Partner Terms to submit your registration.");
      return;
    }

    if (formData.focusAreas.length === 0) {
      setErrorMsg("Please select at least one Dubai focus community.");
      return;
    }

    const verifiedData = {
      name: trimmedName,
      agency: trimmedAgency,
      brn: brnCheck.cleaned,
      orn: ornCheck.cleaned,
      email: emailLower,
      phone: formData.phone.trim(),
      whatsapp: formData.whatsapp.trim() || formData.phone.trim(),
      permitNote: formData.dldPermitOrUrl.trim(),
    };

    setIsSubmitting(true);
    setErrorMsg("");

    try {
      const adminNoteItems = [
        source ? `Source: ${source}` : null,
        verifiedData.permitNote ? `DLD Permit/URL: ${verifiedData.permitNote}` : null,
        "Plan: Founding Partner (Free)",
      ].filter(Boolean);

      const fullPayload: Record<string, unknown> = {
        full_name: verifiedData.name,
        agency_name: verifiedData.agency,
        rera_brn: verifiedData.brn,
        rera_orn: verifiedData.orn,
        email: verifiedData.email,
        phone: verifiedData.phone,
        whatsapp: verifiedData.whatsapp,
        experience_years: formData.experienceYears,
        specialties: formData.specialties,
        focus_areas: formData.focusAreas,
        agreed_commission_rate: formData.agreedCommission,
        terms_agreed: true,
        status: "pending_verification",
        plan: "standard",
        is_vip: false,
        amount_paid_aed: 0,
        razorpay_payment_id: null,
        admin_notes: adminNoteItems.join(" | "),
      };

      const { error } = await supabase.from("dubai_agents").insert([fullPayload]);

      // Retry with base columns if optional plan columns are pending in Supabase schema
      if (error && (error.message?.includes("column") || error.code === "PGRST204" || error.code === "42703")) {
        const basePayload = {
          full_name: verifiedData.name,
          agency_name: verifiedData.agency,
          rera_brn: verifiedData.brn,
          rera_orn: verifiedData.orn,
          email: verifiedData.email,
          phone: verifiedData.phone,
          whatsapp: verifiedData.whatsapp,
          experience_years: formData.experienceYears,
          specialties: formData.specialties,
          focus_areas: formData.focusAreas,
          agreed_commission_rate: formData.agreedCommission,
          terms_agreed: true,
          status: "pending_verification",
          admin_notes: fullPayload.admin_notes,
        };
        const retryResult = await supabase.from("dubai_agents").insert([basePayload]);
        if (retryResult.error) {
          throw new Error(retryResult.error.message);
        }
      } else if (error) {
        throw new Error(error.message);
      }

      if (typeof window !== "undefined") {
        sessionStorage.setItem("hde_agent_submit_cooldown", Date.now().toString());
      }

      setSubmittedSummary({
        name: verifiedData.name,
        brn: verifiedData.brn,
        focusCount: formData.focusAreas.length,
      });
      setIsSuccess(true);
    } catch (err: any) {
      setErrorMsg(
        err?.message || "Unable to complete submission right now. Please try again or contact hdeadmin@gmail.com."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess && submittedSummary) {
    return (
      <div className="bg-white dark:bg-zinc-900 border border-[#c5a059]/40 dark:border-zinc-800 rounded-2xl p-8 sm:p-10 text-center shadow-md max-w-xl mx-auto relative overflow-clip">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#0f2042] via-[#c5a059] to-[#0f2042]"></div>

        <div className="flex items-center justify-center gap-3 mb-4">
          <img src="/bg-logo.png" alt="HDE Logo" className="w-12 h-12 object-contain" />
          <div className="w-11 h-11 rounded-full flex items-center justify-center text-lg border bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/40">
            <i className="fas fa-check"></i>
          </div>
        </div>

        <h3 className="text-xl font-extrabold text-[#0f2042] dark:text-zinc-100 mb-2">
          Founding Partner Application Received
        </h3>
        <p className="text-slate-600 dark:text-zinc-400 text-xs sm:text-sm leading-relaxed max-w-md mx-auto">
          Thank you, <strong>{submittedSummary.name}</strong>. Our HDE review team manually checks submitted broker numbers (BRN <strong>{submittedSummary.brn}</strong>) against publicly available DLD registry data within 24–48 business hours before activating your referral profile.
        </p>

        <div className="bg-slate-50 dark:bg-zinc-800/50 p-4 rounded-xl border border-slate-200/80 dark:border-zinc-700/60 mt-5 text-left max-w-sm mx-auto space-y-2 text-xs text-slate-600 dark:text-zinc-400">
          <p className="flex items-center gap-2">
            <i className="fas fa-id-badge text-[#0f2042] dark:text-[#c5a059] text-xs"></i>
            <span><strong>Status:</strong> Manual public DLD verification (24–48h)</span>
          </p>
          <p className="flex items-center gap-2">
            <i className="fas fa-map-marked-alt text-[#c5a059] text-xs"></i>
            <span><strong>Coverage:</strong> {submittedSummary.focusCount} Selected Communities</span>
          </p>
          <p className="flex items-center gap-2">
            <i className="fab fa-whatsapp text-emerald-600 text-xs"></i>
            <span><strong>Lead Delivery:</strong> Manual WhatsApp &amp; Email referral matching</span>
          </p>
          <p className="flex items-center gap-2">
            <i className="fas fa-handshake text-[#0f2042] dark:text-[#c5a059] text-xs"></i>
            <span><strong>Membership &amp; Terms:</strong> AED 0 Upfront &bull; 25% upon deal closing</span>
          </p>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/dubai-property/partners/agreement?print=true"
            target="_blank"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0f2042] hover:bg-[#1a3360] text-white text-xs font-bold shadow-xs border border-[#c5a059]/40 hover:scale-[1.02] transition cursor-pointer no-underline"
          >
            <i className="fas fa-print text-[#c5a059]"></i>
            <span>Print / Save Referral Agreement (PDF)</span>
          </Link>

          <button
            type="button"
            onClick={() => setIsSuccess(false)}
            className="text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-200 font-semibold text-xs tracking-wide hover:underline inline-flex items-center gap-1.5 cursor-pointer py-2 px-3"
          >
            <i className="fas fa-redo text-[10px]"></i>
            <span>Submit another broker</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div id="partner-application-form" className="partner-form-container bg-white dark:bg-zinc-900 rounded-2xl shadow-lg border border-slate-200/80 dark:border-zinc-800 p-5 sm:p-8 max-w-4xl mx-auto relative overflow-clip">
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#0f2042] via-[#c5a059] to-[#0f2042]"></div>

      {/* Form Header */}
      <div className="partner-header-row pt-2 mb-5 pb-4 border-b border-slate-100 dark:border-zinc-800">
        <div className="flex items-center gap-3 min-w-0">
          <img src="/bg-logo.png" alt="HDE" className="w-10 h-10 object-contain shrink-0" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#916d28] dark:text-[#d4af37] block">
                HDE Founding RERA Partner Network
              </span>
              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800/40">
                100% Free &bull; AED 0 Upfront
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0f2042] dark:text-zinc-100 mt-0.5">
              RERA Partner Registration
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              All 15+ Dubai communities included free. Pay 25% co-brokerage only upon successful closing.
            </p>
          </div>
        </div>
      </div>

      {/* Honest Founding Partner Benefits Summary Bar */}
      <div className="mb-6 bg-slate-50/90 dark:bg-zinc-800/50 p-4 rounded-xl border border-[#c5a059]/30 partner-trust-grid text-xs text-slate-700 dark:text-zinc-300">
        <div className="flex items-center gap-2">
          <i className="fas fa-check-circle text-emerald-600 shrink-0"></i>
          <span><strong>AED 0</strong> upfront or monthly fees</span>
        </div>
        <div className="flex items-center gap-2">
          <i className="fas fa-map-marked-alt text-[#c5a059] shrink-0"></i>
          <span>All <strong>15+ Dubai areas</strong> unlocked</span>
        </div>
        <div className="flex items-center gap-2">
          <i className="fab fa-whatsapp text-emerald-600 shrink-0"></i>
          <span>Manual WhatsApp/Email referrals</span>
        </div>
        <div className="flex items-center gap-2">
          <i className="fas fa-handshake text-[#0f2042] dark:text-[#c5a059] shrink-0"></i>
          <span><strong>25%</strong> share only on closed deals</span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Row 1: Broker Name & Agency */}
        <div className="partner-two-col-grid">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300 mb-1.5">
              Broker Full Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="fullName"
              required
              value={formData.fullName}
              onChange={handleChange}
              placeholder="e.g. Tariq Mansoor"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-100 placeholder-slate-400 focus:border-[#0f2042] dark:focus:border-amber-400 focus:ring-1 focus:ring-[#0f2042] dark:focus:ring-amber-400 outline-none transition text-sm font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300 mb-1.5">
              Agency / Brokerage Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="agencyName"
              required
              value={formData.agencyName}
              onChange={handleChange}
              placeholder="e.g. Prestige Properties Dubai"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-100 placeholder-slate-400 focus:border-[#0f2042] dark:focus:border-amber-400 focus:ring-1 focus:ring-[#0f2042] dark:focus:ring-amber-400 outline-none transition text-sm font-medium"
            />
          </div>
        </div>

        {/* Anti-Bot Honeypot Field */}
        <div aria-hidden="true" className="opacity-0 absolute -z-50 pointer-events-none h-0 w-0 overflow-hidden">
          <label htmlFor="company_website_verify">Leave this field blank</label>
          <input
            id="company_website_verify"
            type="text"
            name="honeypot"
            value={formData.honeypot}
            onChange={handleChange}
            tabIndex={-1}
            autoComplete="off"
          />
        </div>

        {/* Row 2: Official Dubai Land Department (RERA) Credentials */}
        <div className="bg-slate-50/80 dark:bg-zinc-800/40 p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-zinc-700/80 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200/70 dark:border-zinc-700/60">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-md bg-[#0f2042] dark:bg-[#c5a059] text-white dark:text-[#0f2042] flex items-center justify-center text-xs shrink-0">
                <i className="fas fa-shield-alt"></i>
              </span>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-zinc-100">
                  Dubai Land Department (RERA) Credentials
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                  Required for manual license verification against public records
                </p>
              </div>
            </div>
            <a
              href="https://dubailand.gov.ae/en/eservices/licensed-real-estate-brokers/licensed-real-estate-brokers-list/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-primary hover:text-primary-hover hover:underline self-start sm:self-auto"
            >
              <span>Official DLD Broker Registry</span>
              <i className="fas fa-external-link-alt text-[9px]"></i>
            </a>
          </div>

          <div className="partner-two-col-grid">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                  RERA Broker Reg. Number (BRN) <span className="text-red-500">*</span>
                </label>
                {brnValidation && (
                  <span className={`text-[10px] font-bold ${brnValidation.isValid ? 'text-emerald-600 dark:text-emerald-400' : 'text-[#c5a059]'}`}>
                    {brnValidation.isValid ? '✓ Valid format' : '⚠️ 4–6 digits'}
                  </span>
                )}
              </div>
              <input
                type="text"
                name="reraBrn"
                required
                value={formData.reraBrn}
                onChange={handleChange}
                placeholder="e.g. 54321"
                maxLength={10}
                className={`w-full px-3.5 py-2.5 rounded-xl border bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-100 placeholder-slate-400 outline-none transition text-sm font-semibold ${
                  brnValidation
                    ? brnValidation.isValid
                      ? 'border-emerald-500 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-500'
                      : 'border-[#c5a059]/60 focus:border-[#c5a059] focus:ring-1 focus:ring-[#c5a059]'
                    : 'border-slate-200 dark:border-zinc-700 focus:border-[#0f2042] focus:ring-1 focus:ring-[#0f2042]'
                }`}
              />
              <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1">
                Personal broker card # issued by DLD (4 to 6 digits).
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                  Agency Office Reg. Number (ORN) <span className="text-red-500">*</span>
                </label>
                {ornValidation && (
                  <span className={`text-[10px] font-bold ${ornValidation.isValid ? 'text-emerald-600 dark:text-emerald-400' : 'text-[#c5a059]'}`}>
                    {ornValidation.isValid ? '✓ Valid format' : '⚠️ 3–6 digits'}
                  </span>
                )}
              </div>
              <input
                type="text"
                name="reraOrn"
                required
                value={formData.reraOrn}
                onChange={handleChange}
                placeholder="e.g. 1928"
                maxLength={10}
                className={`w-full px-3.5 py-2.5 rounded-xl border bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-100 placeholder-slate-400 outline-none transition text-sm font-semibold ${
                  ornValidation
                    ? ornValidation.isValid
                      ? 'border-emerald-500 focus:border-emerald-600 focus:ring-1 focus:ring-emerald-500'
                      : 'border-[#c5a059]/60 focus:border-[#c5a059] focus:ring-1 focus:ring-[#c5a059]'
                    : 'border-slate-200 dark:border-zinc-700 focus:border-[#0f2042] focus:ring-1 focus:ring-[#0f2042]'
                }`}
              />
              <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1">
                Brokerage agency commercial license # (3 to 6 digits).
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              DLD Electronic Card Number or Dubai REST Profile URL <span className="text-slate-400 text-[11px] font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              name="dldPermitOrUrl"
              value={formData.dldPermitOrUrl}
              onChange={handleChange}
              placeholder="e.g. 2026/89421 or https://dubailand.gov.ae/..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-100 placeholder-slate-400 focus:border-[#0f2042] focus:ring-1 focus:ring-[#0f2042] outline-none transition text-xs font-medium"
            />
          </div>

          <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-slate-100/90 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 text-[11px] text-slate-700 dark:text-zinc-300 leading-relaxed">
            <i className="fas fa-shield-halved text-[#0f2042] dark:text-[#c5a059] shrink-0 mt-0.5 text-xs"></i>
            <div className="space-y-1">
              <p>
                <strong>Verification &amp; Non-Affiliation Policy:</strong> Home Design English (HDE) is <strong>not partnered with, endorsed by, or affiliated with the UAE Government, Dubai Land Department (DLD), or RERA in any manner whatsoever</strong>.
              </p>
              <p className="text-slate-500 dark:text-zinc-400">
                Our team manually checks submitted BRN and ORN numbers against publicly available DLD directories within 24–48 business hours. Unverified, expired, or dummy entries are rejected.
              </p>
            </div>
          </div>
        </div>

        {/* Row 3: Contact Channels */}
        <div className="partner-three-col-grid">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300 mb-1.5">
              Business Email <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              name="email"
              required
              value={formData.email}
              onChange={handleChange}
              placeholder="broker@agency.ae"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-100 placeholder-slate-400 focus:border-[#0f2042] focus:ring-1 focus:ring-[#0f2042] outline-none transition text-sm font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300 mb-1.5">
              Mobile Number <span className="text-red-500">*</span>
            </label>
            <input
              type="tel"
              name="phone"
              required
              value={formData.phone}
              onChange={handleChange}
              placeholder="+971 50 123 4567"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-100 placeholder-slate-400 focus:border-[#0f2042] focus:ring-1 focus:ring-[#0f2042] outline-none transition text-sm font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300 mb-1.5">
              WhatsApp for Leads
            </label>
            <input
              type="tel"
              name="whatsapp"
              value={formData.whatsapp}
              onChange={handleChange}
              placeholder="Same or +971 50..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-100 placeholder-slate-400 focus:border-[#0f2042] focus:ring-1 focus:ring-[#0f2042] outline-none transition text-sm font-medium"
            />
          </div>
        </div>

        {/* Row 4: Experience */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300 mb-1.5">
            Experience in Dubai Market
          </label>
          <select
            name="experienceYears"
            value={formData.experienceYears}
            onChange={handleChange}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-100 focus:border-[#0f2042] focus:ring-1 focus:ring-[#0f2042] outline-none transition text-sm font-medium cursor-pointer"
          >
            <option value="1-2 years">1 - 2 Years</option>
            <option value="3-5 years">3 - 5 Years</option>
            <option value="5-10 years">5 - 10 Years</option>
            <option value="10+ years">10+ Years (Senior Specialist)</option>
          </select>
        </div>

        {/* Row 5: Specialties */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300 mb-2">
            Property Specialties (Select all that apply)
          </label>
          <div className="partner-two-col-grid !gap-2">
            {SPECIALTY_OPTIONS.map(spec => {
              const selected = formData.specialties.includes(spec);
              return (
                <button
                  key={spec}
                  type="button"
                  onClick={() => toggleSpecialty(spec)}
                  className={`p-3 rounded-xl border text-left text-xs font-medium flex items-center justify-between transition ${
                    selected
                      ? "bg-slate-100 dark:bg-zinc-800 border-[#0f2042] dark:border-[#c5a059] text-[#0f2042] dark:text-zinc-100 font-semibold"
                      : "bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400 hover:border-slate-300"
                  }`}
                >
                  <span>{spec}</span>
                  <i className={`fas ${selected ? "fa-check-circle text-[#0f2042] dark:text-[#c5a059]" : "fa-circle text-slate-200 dark:text-zinc-700"}`}></i>
                </button>
              );
            })}
          </div>
        </div>

        {/* Row 6: Focus Areas (All 15+ Free) */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300">
                Dubai Focus Communities ({formData.focusAreas.length} selected)
              </label>
              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800/40">
                All 15+ Free
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={handleSelectAllAreas}
                className="text-[#916d28] dark:text-[#d4af37] hover:underline font-bold text-xs cursor-pointer"
              >
                Select All 15 Communities
              </button>
              <span className="text-slate-300 dark:text-zinc-700">&bull;</span>
              <button
                type="button"
                onClick={handleClearAreas}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-300 cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="partner-areas-grid">
            {DUBAI_AREAS.map(area => {
              const selected = formData.focusAreas.includes(area.name);
              return (
                <button
                  key={area.slug}
                  type="button"
                  onClick={() => toggleFocusArea(area.name)}
                  className={`px-2.5 py-2 rounded-lg border text-xs transition text-center truncate cursor-pointer ${
                    selected
                      ? "bg-[#0f2042] text-[#c5a059] border-[#0f2042] font-bold shadow-xs"
                      : "bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-800 hover:border-[#c5a059]/50"
                  }`}
                  title={area.name}
                >
                  {selected && <i className="fas fa-check text-[9px] mr-1 text-[#c5a059]"></i>}
                  {area.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Referral Agreement Box */}
        <div className="bg-slate-50 dark:bg-zinc-800/40 p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-zinc-700/80 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-zinc-200 flex items-center gap-2">
              <span className="w-5 h-5 rounded-md bg-[#0f2042] text-[#c5a059] flex items-center justify-center text-[10px]">
                <i className="fas fa-handshake"></i>
              </span>
              <span>Referral &amp; Co-Brokerage Terms (Standard 25% Share)</span>
            </h4>
            <button
              type="button"
              onClick={() => setShowTermsModal(true)}
              className="text-xs font-bold text-primary hover:text-primary-hover hover:underline inline-flex items-center gap-1 self-start sm:self-auto cursor-pointer"
            >
              <i className="fas fa-file-contract text-xs"></i>
              <span>Read Full Agreement</span>
            </button>
          </div>

          <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
            HDE introduces buyer inquiries on a pure performance basis. There are zero upfront, listing, or monthly charges. When an introduced client completes a purchase, your brokerage disburses a 25% introductory referral fee from the earned brokerage commission within 14 business days of fee realization.
          </p>

          <label className="flex items-start gap-3 p-3 bg-white dark:bg-zinc-900 rounded-lg border border-slate-200 dark:border-zinc-700 cursor-pointer hover:border-[#c5a059]/50 transition">
            <input
              type="checkbox"
              required
              checked={formData.termsAgreed}
              onChange={e => setFormData(prev => ({ ...prev, termsAgreed: e.target.checked }))}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0f2042] focus:ring-[#0f2042] cursor-pointer accent-[#0f2042] shrink-0"
            />
            <span className="text-xs text-slate-700 dark:text-zinc-300 leading-relaxed select-none">
              <strong className="text-slate-900 dark:text-zinc-100 font-semibold block mb-0.5">
                I accept the{" "}
                <Link
                  href="/dubai-property/partners/agreement"
                  target="_blank"
                  className="text-primary hover:underline font-bold"
                  onClick={e => e.stopPropagation()}
                >
                  HDE Partner Referral Agreement ↗
                </Link>
              </strong>
              I confirm that I am an actively licensed broker registered with RERA / Dubai Land Department and agree to the 25% co-brokerage referral terms for any transaction closed with an HDE-introduced client.
            </span>
          </label>

          <div className="partner-trust-grid pt-2 border-t border-slate-200/60 dark:border-zinc-700/60 text-[11px] text-slate-500 dark:text-zinc-400">
            <span className="flex items-center gap-1.5">
              <i className="fas fa-lock text-emerald-600"></i>
              <span>256-Bit SSL Encrypted</span>
            </span>
            <span className="flex items-center gap-1.5">
              <i className="fas fa-database text-[#0f2042] dark:text-[#c5a059]"></i>
              <span>Encrypted Database (RLS)</span>
            </span>
            <span className="flex items-center gap-1.5">
              <i className="fas fa-cloud text-blue-500"></i>
              <span>Enterprise Cloud Safe</span>
            </span>
            <span className="flex items-center gap-1.5">
              <i className="fas fa-shield-check text-[#c5a059]"></i>
              <span>Zero Upfront Financial Risk</span>
            </span>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-xs font-medium flex items-center gap-2">
            <i className="fas fa-exclamation-circle shrink-0"></i>
            <span>{errorMsg}</span>
          </div>
        )}

        <div>
          <button
            type="submit"
            disabled={isSubmitting || !formData.termsAgreed}
            className="w-full bg-[#0f2042] hover:bg-[#1a3360] text-white font-bold py-4 px-6 rounded-xl transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm border border-[#c5a059]/40 cursor-pointer"
          >
            {isSubmitting ? (
              <><i className="fas fa-spinner fa-spin text-[#c5a059]"></i> Submitting Application...</>
            ) : (
              <><i className="fas fa-check-circle text-[#c5a059] text-base"></i> Submit Free Founding Partner Application</>
            )}
          </button>
          <p className="text-[11px] text-center text-slate-500 dark:text-zinc-400 mt-2 flex items-center justify-center gap-1.5">
            <i className="fas fa-shield-alt text-[#c5a059]"></i>
            <span>AED 0 upfront &bull; Manual DLD verification (24–48h) &bull; 25% referral only on closed deals</span>
          </p>
        </div>

        <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-zinc-800/40 border border-slate-200/80 dark:border-zinc-700/60 text-[11px] text-slate-500 dark:text-zinc-400 max-w-2xl mx-auto leading-relaxed space-y-1.5 text-center sm:text-left">
          <p className="font-semibold text-slate-700 dark:text-zinc-300 flex items-center justify-center sm:justify-start gap-1.5">
            <i className="fas fa-balance-scale text-[#0f2042] dark:text-[#c5a059]"></i>
            <span>Platform Regulatory &amp; Fair-Use Disclosure:</span>
          </p>
          <p>
            <strong>No Government Partnership:</strong> Home Design English (HDE) is an independent technology, property estimation, and lead referral platform. We are <strong>not partnered with, endorsed by, or affiliated with the Government of Dubai, the UAE Government, the Dubai Land Department (DLD), or RERA in any way whatsoever</strong>.
          </p>
          <p>
            <strong>Manual Fair-Use Verification:</strong> Our team manually checks submitted broker and agency credentials (BRN &amp; ORN) against already publicly available official registers under standard fair-use practices.
          </p>
          <p>
            <strong>Referral Intermediary:</strong> HDE is not a licensed UAE real estate brokerage firm and does not execute property sales contracts or conduct viewings. All advisory, viewing, and contract execution services are conducted directly by certified RERA brokerages.
          </p>
        </div>
      </form>

      {/* Interactive Referral Agreement Modal */}
      {showTermsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-zinc-700 max-w-2xl w-full max-h-[85vh] flex flex-col overflow-clip animate-in fade-in duration-150">
            <div className="p-5 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between bg-slate-50/50 dark:bg-zinc-800/40">
              <div className="flex items-center gap-2.5">
                <img src="/bg-logo.png" alt="HDE" className="w-8 h-8 object-contain" />
                <div>
                  <h3 className="text-sm font-bold text-[#0f2042] dark:text-zinc-100">
                    HDE Partner Referral Agreement
                  </h3>
                  <p className="text-[11px] text-slate-500">Official Standard 25% Referral Terms</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                className="w-8 h-8 rounded-lg hover:bg-slate-200 dark:hover:bg-zinc-700 flex items-center justify-center text-slate-500 dark:text-zinc-400 transition"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
              <div className="p-3 bg-[#0f2042]/5 dark:bg-[#c5a059]/10 rounded-xl border border-[#c5a059]/30 text-[#0f2042] dark:text-[#c5a059]">
                <strong>Platform Notice:</strong> HDE is an independent digital portal and client introducer. HDE is not partnered with the UAE Government, DLD, or RERA. These terms govern the digital lead introduction between HDE and licensed RERA brokerages.
              </div>

              <h4 className="font-bold text-slate-900 dark:text-zinc-100 text-sm">Key Agreement Summary:</h4>
              <ul className="list-disc list-inside space-y-2 pl-1">
                <li><strong>Zero Upfront Fees:</strong> No subscription, onboarding, or listing charges. HDE introduces buyer inquiries completely free of upfront cost.</li>
                <li><strong>25% Commission Share:</strong> When an introduced client completes a purchase, the brokerage disburses 25% of the earned brokerage fee within 14 business days of fee clearance.</li>
                <li><strong>No Sale, No Fee:</strong> If an introduced inquiry does not buy, 0% is owed. There is zero financial liability for non-converting inquiries.</li>
                <li><strong>Statutory Compliance:</strong> The licensed partner brokerage is solely responsible for property viewings, Unified Contracts (Form A/B/F), and compliance with RERA/DLD directives.</li>
              </ul>

              <p className="pt-2">
                Want to read the full unabridged legal text? You can also{" "}
                <Link href="/dubai-property/partners/agreement" target="_blank" className="text-primary font-bold hover:underline">
                  view the complete agreement document on a separate page ↗
                </Link>
              </p>
            </div>

            <div className="p-4 border-t border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-800/40 flex items-center justify-between gap-3">
              <span className="text-[11px] text-slate-500">Protected by 256-Bit SSL</span>
              <button
                type="button"
                onClick={() => {
                  setFormData(prev => ({ ...prev, termsAgreed: true }));
                  setShowTermsModal(false);
                }}
                className="bg-[#0f2042] hover:bg-[#1a3360] text-white font-bold px-5 py-2.5 rounded-xl text-xs flex items-center gap-1.5 transition shadow-xs cursor-pointer"
              >
                <i className="fas fa-check text-[#c5a059]"></i>
                <span>I Understand &amp; Accept Agreement</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
