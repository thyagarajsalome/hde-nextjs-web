"use client";
// src/components/layout/Footer.tsx
import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRegion } from "../../context/RegionContext";
import { PLAY_STORE_URL } from "@/utils/androidInstallBanner";
import { USA_BUY_COFFEE_URL, USA_BUY_COFFEE_MIN_LABEL } from "@/config/support";
import { trackEvent } from "@/lib/analytics";

export default function Footer() {
  const { region } = useRegion();
  const pathname = usePathname() || "";
  const [isClient, setIsClient] = React.useState(false);

  React.useEffect(() => {
    setIsClient(true);
  }, []);

  const isUSSubdomain = isClient && window.location.hostname.toLowerCase().startsWith('us.');
  const isDubaiSubdomain = isClient && window.location.hostname.toLowerCase().startsWith('dubai.');
  const isUSPath = pathname.includes('/real-estate/') || pathname.startsWith('/flooring-visualizer') || ['texas', 'california', 'new-york', 'florida', 'illinois', 'arizona', 'washington', 'pennsylvania', 'north-carolina'].some(state => pathname.includes(state));
  const isUSRoute = region === 'US' || isUSSubdomain || isUSPath;
  const isDubaiRoute = pathname.includes('/dubai-property');
  const isDubaiMode = region === 'AE' || isDubaiSubdomain || isDubaiRoute;
  const showUsaSupportLink = (isUSPath || (isClient && (region === 'US' || isUSSubdomain))) && !isDubaiMode;

  return (
    <footer className="footer bg-white border-t border-gray-100 pt-8 pb-4 print:hidden">
      <div className="container mx-auto px-4">
        
        {/* Main Footer Row */}
        <div className="flex flex-col md:flex-row justify-between items-start gap-8 mb-6">
          
          {/* Left Side: Brand & Quick Links */}
          <div className="flex-1 space-y-4 text-center md:text-left">
            <Link href="/" className="flex items-center justify-center md:justify-start gap-2 text-xl font-bold text-secondary hover:text-primary transition-colors no-underline">
              <img src="/bg-logo.png" alt="HDE Logo" className="w-10 h-10 object-contain" />
              <span className="text-primary uppercase tracking-tighter font-extrabold text-2xl">HDE</span>
            </Link>
            <p className="text-gray-500 text-sm max-w-md mx-auto md:mx-0">
              The ultimate platform for construction cost estimation, real estate ROI analysis, material BOQ reports, and modern architectural house planning.
            </p>
            
            {/* Quick Links Horizontally */}
            <div className="flex flex-wrap justify-center md:justify-start items-center gap-x-3 gap-y-1 text-sm font-medium pt-1">
              <Link href="/download" className="text-primary font-semibold hover:underline">HDE Studio CAD</Link>
              <span className="text-gray-300">|</span>
              <Link href="/upgrade" className="text-gray-500 hover:text-primary transition-colors no-underline">Pricing &amp; Plans</Link>
              {!isUSRoute && !isDubaiMode && (
                <>
                  <span className="text-gray-300">|</span>
                  <Link href="/plans" className="text-primary font-semibold hover:underline">House Plans Guide</Link>
                </>
              )}
              <span className="text-gray-300">|</span>
              <Link href="/blog" className="text-gray-500 hover:text-primary transition-colors no-underline">Blog & Guides</Link>
              {!isUSRoute && !isDubaiMode && (
                <>
                  <span className="text-gray-300">|</span>
                  <Link href="/land-converter" className="text-gray-500 hover:text-primary transition-colors no-underline">Land Area Converter</Link>
                </>
              )}
              <span className="text-gray-300">|</span>
              <Link href="/about" className="text-gray-500 hover:text-primary transition-colors no-underline">About Us</Link>
              <span className="text-gray-300">|</span>
              <Link href="/contact" className="text-gray-500 hover:text-primary transition-colors no-underline">Contact Us</Link>
              <span className="text-gray-300">|</span>
              <Link href="/disclaimer" className="text-gray-500 hover:text-primary transition-colors no-underline">Disclaimer</Link>
              <span className="text-gray-300">|</span>
              <Link href="/privacy" className="text-gray-500 hover:text-primary transition-colors no-underline">Privacy Policy</Link>
              <span className="text-gray-300">|</span>
              <Link href="/terms" className="text-gray-500 hover:text-primary transition-colors no-underline">Terms of Service</Link>
            </div>

            {/* Design Galleries Quick Links (India Mode Only) */}
            {!isUSRoute && !isDubaiMode && (
              <div className="flex flex-wrap justify-center md:justify-start items-center gap-x-3 gap-y-1 text-xs font-medium pt-1 text-gray-500">
                <span className="text-gray-400 font-semibold uppercase tracking-wider">Galleries:</span>
                <Link href="/gallery/kitchen-designs" className="text-primary hover:underline font-semibold">Modular Kitchen Designs</Link>
                <span className="text-gray-300">&bull;</span>
                <Link href="/gallery/bathroom-designs" className="text-primary hover:underline font-semibold">Modern Bathroom Designs</Link>
                <span className="text-gray-300">&bull;</span>
                <Link href="/plans/store" className="text-primary hover:underline font-semibold">House Plans Store</Link>
              </div>
            )}

            {/* Real Estate Quick Links (India Mode Only) */}
            {!isUSRoute && !isDubaiMode && (
              <div className="flex flex-wrap justify-center md:justify-start items-center gap-x-3 gap-y-1 text-xs font-medium pt-1 text-gray-500">
                <span className="text-gray-400 font-semibold uppercase tracking-wider">Real Estate:</span>
                <Link href="/bangalore/properties" className="text-primary hover:underline font-semibold">Bangalore Properties</Link>
                <span className="text-gray-300">&bull;</span>
                <Link href="/bangalore/post-property" className="text-gray-600 hover:text-primary transition-colors">Post Property Free</Link>
                <span className="text-gray-300">&bull;</span>
                <Link href="/bangalore/faq" className="text-gray-600 hover:text-primary transition-colors">Bangalore Property FAQ</Link>
              </div>
            )}
          </div>

          {/* Right Side: Compact Support (USA only) & Android App Install Button */}
          <div className="w-full md:w-auto flex flex-col items-center md:items-end justify-center gap-2 shrink-0">
            {showUsaSupportLink && (
              <a
                href={USA_BUY_COFFEE_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackEvent("buy_coffee_clicked", {
                    source: "footer",
                    region: "US",
                  })
                }
                aria-label={`Support free US calculators — Buy us a coffee (${USA_BUY_COFFEE_MIN_LABEL})`}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 hover:border-amber-300 shadow-xs transition-all no-underline text-xs font-bold whitespace-nowrap"
              >
                <i className="fas fa-mug-hot text-xs text-amber-700" aria-hidden="true"></i>
                <span>Buy us a coffee ({USA_BUY_COFFEE_MIN_LABEL})</span>
              </a>
            )}
            <a
              href={PLAY_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackEvent("android_app_install_clicked", {
                  source: "footer",
                  region: region || "unknown",
                })
              }
              aria-label="Get HDE Android App on Google Play"
              className="inline-flex items-center justify-center gap-2 px-3 py-2 sm:px-3.5 sm:py-2 rounded-lg bg-[#0f2042] hover:bg-[#1a3360] text-white shadow-xs hover:shadow-sm transition-all no-underline border border-[#c5a059]/35 group text-xs font-bold whitespace-nowrap"
            >
              <i className="fab fa-google-play text-sm text-[#c5a059] group-hover:scale-105 transition-transform" aria-hidden="true"></i>
              <span>Get on Google Play</span>
            </a>
          </div>
        </div>

        {/* Regional Portals & Calculators Mesh (Segmented strictly by region) */}
        <div className="border-t border-gray-100 pt-5 mt-4 mb-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
            {/* India Real Estate & Construction (Only in India Mode) */}
            {!isUSRoute && !isUSSubdomain && !isDubaiMode && (
              <div className="space-y-2">
                <p className="font-bold text-gray-900 uppercase text-[11px] tracking-wider flex items-center gap-1.5">
                  <span>🇮🇳</span>
                  <span>India Construction &amp; Real Estate</span>
                </p>
                <div className="flex flex-wrap gap-x-2 gap-y-1 text-gray-500">
                  <Link href="/bangalore/properties" className="hover:text-primary transition-colors">Bangalore Properties</Link>
                  <span>&bull;</span>
                  <Link href="/bangalore/house-for-rent-in-whitefield" className="hover:text-primary transition-colors">Whitefield Rent</Link>
                  <span>&bull;</span>
                  <Link href="/bangalore/house-for-rent-in-hsr-layout" className="hover:text-primary transition-colors">HSR Layout</Link>
                  <span>&bull;</span>
                  <Link href="/bangalore/house-for-rent-in-indiranagar" className="hover:text-primary transition-colors">Indiranagar</Link>
                  <span>&bull;</span>
                  <Link href="/bangalore/house-for-rent-in-electronic-city" className="hover:text-primary transition-colors">Electronic City</Link>
                </div>
                <div className="flex flex-wrap gap-x-2 gap-y-1 text-gray-500 pt-1">
                  <Link href="/cost/construction-in-bengaluru" className="hover:text-primary transition-colors">Bengaluru Rates</Link>
                  <span>&bull;</span>
                  <Link href="/cost/construction-in-mumbai" className="hover:text-primary transition-colors">Mumbai</Link>
                  <span>&bull;</span>
                  <Link href="/cost/construction-in-delhi-ncr" className="hover:text-primary transition-colors">Delhi NCR</Link>
                  <span>&bull;</span>
                  <Link href="/cost/construction-in-hyderabad" className="hover:text-primary transition-colors">Hyderabad</Link>
                  <span>&bull;</span>
                  <Link href="/cost/construction-in-chennai" className="hover:text-primary transition-colors">Chennai</Link>
                  <span>&bull;</span>
                  <Link href="/cost/construction-in-pune" className="hover:text-primary transition-colors">Pune</Link>
                </div>
              </div>
            )}

            {/* USA Real Estate Calculators (Hidden on Dubai Mode) */}
            {!isDubaiMode && (
              <div className={`space-y-2 ${isUSRoute || isUSSubdomain ? 'md:col-span-3' : ''}`}>
                <p className="font-bold text-gray-900 uppercase text-[11px] tracking-wider flex items-center gap-1.5">
                  <span>🇺🇸</span>
                  <span>USA Real Estate Tools &amp; Guides</span>
                </p>
                <div className="flex flex-wrap gap-x-2 gap-y-1 text-gray-500">
                  <Link href="/real-estate" prefetch={false} className="hover:text-primary font-bold text-primary">All USA Calculators</Link>
                  <span>&bull;</span>
                  {isUSRoute || isUSSubdomain ? (
                    <Link href="/flooring-visualizer" prefetch={false} className="hover:text-primary font-semibold">Flooring Visualizer</Link>
                  ) : (
                    <a href="https://us.homedesignenglish.com/flooring-visualizer" className="hover:text-primary font-semibold">Flooring Visualizer</a>
                  )}
                  <span>&bull;</span>
                  <Link href="/real-estate/texas" prefetch={false} className="hover:text-primary font-semibold">Texas Hub</Link>
                  <span>&bull;</span>
                  <Link href="/real-estate/florida" prefetch={false} className="hover:text-primary font-semibold">Florida Hub</Link>
                  <span>&bull;</span>
                  <Link href="/real-estate/california" prefetch={false} className="hover:text-primary font-semibold">California Hub</Link>
                  <span>&bull;</span>
                  <Link href="/blog/rent-vs-buy-a-house-in-2026" className="hover:text-primary transition-colors">Rent vs. Buy Guide</Link>
                  <span>&bull;</span>
                  <Link href="/blog/barndominium-cost-per-square-foot-guide-2026" className="hover:text-primary transition-colors">Barndominium Guide</Link>
                  <span>&bull;</span>
                  <Link href="/blog/kitchen-renovation-costs-guide" className="hover:text-primary transition-colors">Kitchen Cost Guide</Link>
                </div>
                <div className="flex flex-wrap gap-x-2 gap-y-1 text-gray-500 pt-1">
                  <Link href="/real-estate/rent-vs-buy-in-austin-texas" prefetch={false} className="hover:text-primary transition-colors">Austin</Link>
                  <span>&bull;</span>
                  <Link href="/real-estate/property-tax-in-dallas-texas" prefetch={false} className="hover:text-primary transition-colors">Dallas</Link>
                  <span>&bull;</span>
                  <Link href="/real-estate/salary-needed-to-buy-in-houston-texas" prefetch={false} className="hover:text-primary transition-colors">Houston</Link>
                  <span>&bull;</span>
                  <Link href="/real-estate/rent-vs-buy-in-los-angeles-california" prefetch={false} className="hover:text-primary transition-colors">Los Angeles</Link>
                  <span>&bull;</span>
                  <Link href="/real-estate/property-tax-in-chicago-illinois" prefetch={false} className="hover:text-primary transition-colors">Chicago</Link>
                  <span>&bull;</span>
                  <Link href="/real-estate/salary-needed-to-buy-in-miami-florida" prefetch={false} className="hover:text-primary transition-colors">Miami</Link>
                  <span>&bull;</span>
                  <Link href="/real-estate/rent-vs-buy-in-seattle-washington" prefetch={false} className="hover:text-primary transition-colors">Seattle</Link>
                </div>
                <div className="flex flex-wrap gap-x-2 gap-y-1 text-gray-500 pt-1">
                  <Link href="/real-estate/barndominium-cost-in-dallas-texas" prefetch={false} className="hover:text-primary transition-colors">Barndominium Dallas</Link>
                  <span>&bull;</span>
                  <Link href="/real-estate/kitchen-remodel-in-austin-texas" prefetch={false} className="hover:text-primary transition-colors">Kitchen Austin</Link>
                  <span>&bull;</span>
                  <Link href="/real-estate/swimming-pool-cost-in-miami-florida" prefetch={false} className="hover:text-primary transition-colors">Pool Miami</Link>
                  <span>&bull;</span>
                  <Link href="/real-estate/home-addition-in-los-angeles-california" prefetch={false} className="hover:text-primary transition-colors">Addition LA</Link>
                  <span>&bull;</span>
                  <Link href="/real-estate/pickleball-court-cost-in-phoenix-arizona" prefetch={false} className="hover:text-primary transition-colors">Pickleball Phoenix</Link>
                  <span>&bull;</span>
                  <Link href="/real-estate/outdoor-kitchen-cost-in-tampa-florida" prefetch={false} className="hover:text-primary transition-colors">Outdoor Kitchen Tampa</Link>
                </div>
              </div>
            )}

            {/* Dubai Property Guides (Only in Dubai or Main Mode, hidden on US) */}
            {!isUSRoute && !isUSSubdomain && (
              <div className={`space-y-2 ${isDubaiMode ? 'md:col-span-3' : ''}`}>
                <p className="font-bold text-gray-900 uppercase text-[11px] tracking-wider flex items-center gap-1.5">
                  <span>🇦🇪</span>
                  <span>Dubai Property Advisor &amp; Guides</span>
                </p>
                <div className="flex flex-wrap gap-x-2 gap-y-1 text-gray-500">
                  <Link href="/dubai-property" prefetch={false} className="hover:text-primary font-semibold">Dubai Overview</Link>
                  <span>&bull;</span>
                  <Link href="/dubai-property/calculator" prefetch={false} className="hover:text-primary font-semibold">Buying &amp; Yield Calculator</Link>
                  <span>&bull;</span>
                  <Link href="/dubai-property/partners" prefetch={false} className="hover:text-primary font-semibold">Partner Agents</Link>
                  <span>&bull;</span>
                  <Link href="/blog/true-cost-of-buying-property-in-dubai-2026" className="hover:text-primary transition-colors">DLD Fees Guide</Link>
                  <span>&bull;</span>
                  <Link href="/blog/dubai-golden-visa-property-investment-rules-2026" className="hover:text-primary transition-colors">Golden Visa AED 2M</Link>
                  <span>&bull;</span>
                  <Link href="/blog/best-dubai-areas-rental-yield-roi-2026" className="hover:text-primary transition-colors">Rental Yield ROI</Link>
                  <span>&bull;</span>
                  <Link href="/blog/off-plan-vs-ready-property-dubai-2026" className="hover:text-primary transition-colors">Off-Plan vs Ready</Link>
                  <span>&bull;</span>
                  <Link href="/blog/dubai-mortgage-eligibility-expat-non-resident-2026" className="hover:text-primary transition-colors">Dubai Mortgage Guide</Link>
                </div>
                <div className="flex flex-wrap gap-x-2 gap-y-1 text-gray-500 pt-1">
                  <Link href="/dubai-property/areas/dubai-marina" prefetch={false} className="hover:text-primary transition-colors">Dubai Marina</Link>
                  <span>&bull;</span>
                  <Link href="/dubai-property/areas/downtown-dubai" prefetch={false} className="hover:text-primary transition-colors">Downtown Dubai</Link>
                  <span>&bull;</span>
                  <Link href="/dubai-property/areas/business-bay" prefetch={false} className="hover:text-primary transition-colors">Business Bay</Link>
                  <span>&bull;</span>
                  <Link href="/dubai-property/areas/jvc" prefetch={false} className="hover:text-primary transition-colors">JVC</Link>
                  <span>&bull;</span>
                  <Link href="/dubai-property/areas/palm-jumeirah" prefetch={false} className="hover:text-primary transition-colors">Palm Jumeirah</Link>
                  <span>&bull;</span>
                  <Link href="/dubai-property/areas/dubai-hills" prefetch={false} className="hover:text-primary transition-colors">Dubai Hills</Link>
                  <span>&bull;</span>
                  <Link href="/dubai-property/areas/dubai-creek-harbour" prefetch={false} className="hover:text-primary transition-colors">Dubai Creek Harbour</Link>
                  <span>&bull;</span>
                  <Link href="/dubai-property/areas/dubai-south" prefetch={false} className="hover:text-primary transition-colors">Dubai South</Link>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Disclaimer & Copyright */}
        <div className="border-t border-gray-100 pt-4 text-center max-w-4xl mx-auto">
          <p className="text-gray-400 text-[10px] leading-relaxed mb-2">
            Disclaimer: Home Design English (HDE) is an independent budget calculation and estimation platform. All rates, material quantities, and cost estimates provided are approximate projections for general guidance only. HDE does not provide building contractor services, architectural supervision, or physical construction works. Users should verify final quotes and structural designs with licensed local builders and engineers before commencing actual construction.
          </p>
          <p className="text-gray-400 text-xs font-medium">
            &copy; 2026 Home Design English (HDE). All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
