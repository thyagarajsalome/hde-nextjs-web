"use client";
import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useUser } from "../../context/UserContext";
import { useRegion } from "../../context/RegionContext";

const REGIONS = [
  { code: 'IN', label: 'India', flag: 'in', short: 'IND' },
  { code: 'US', label: 'USA', flag: 'us', short: 'USA' },
  { code: 'AE', label: 'UAE', flag: 'ae', short: 'UAE' },
] as const;

const Header = () => {
  const { user, hasPaid, signOut, isDeveloper } = useUser();
  const { region, setRegion } = useRegion();
  const navigate = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [regionDropdownOpen, setRegionDropdownOpen] = useState(false);
  const [galleryDropdownOpen, setGalleryDropdownOpen] = useState(false);
  const [mobileGalleryOpen, setMobileGalleryOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const galleryDropdownRef = useRef<HTMLDivElement>(null);
  const mobileDropdownRef = useRef<HTMLDivElement>(null);
  const mobileButtonRef = useRef<HTMLButtonElement>(null);

  const currentRegion = REGIONS.find(r => r.code === region) || REGIONS[0];
  const isDubaiRoute = pathname.includes('/dubai-property');
  const isUsRoute = pathname.startsWith('/real-estate') || pathname.startsWith('/flooring-visualizer');
  const isAdmin = Boolean(
    (user && user.email?.toLowerCase() === 'thyagaraja1983@gmail.com') ||
    isDeveloper
  );

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const clickedOutsideDesktop = dropdownRef.current && !dropdownRef.current.contains(target);
      const clickedOutsideMobile = mobileDropdownRef.current && !mobileDropdownRef.current.contains(target);
      const clickedOutsideMobileBtn = mobileButtonRef.current && !mobileButtonRef.current.contains(target);
      const clickedOutsideGallery = galleryDropdownRef.current && !galleryDropdownRef.current.contains(target);
      
      if (clickedOutsideDesktop && clickedOutsideMobile && clickedOutsideMobileBtn) {
        setRegionDropdownOpen(false);
      }
      if (clickedOutsideGallery) {
        setGalleryDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleRegionSelect = (code: 'IN' | 'US' | 'AE') => {
    setRegionDropdownOpen(false);
    setMenuOpen(false);

    if (typeof window !== 'undefined') {
      const isLocalhost = window.location.hostname.includes('localhost') || window.location.hostname.includes('127.0.0.1');

      if (code === 'US') {
        setRegion('US');
        if (!isLocalhost && !window.location.hostname.startsWith('us.')) {
          window.location.href = 'https://us.homedesignenglish.com';
          return;
        }
      } else if (code === 'AE') {
        setRegion('AE');
        if (!isLocalhost && !window.location.hostname.startsWith('dubai.')) {
          window.location.href = 'https://dubai.homedesignenglish.com';
          return;
        }
      } else if (code === 'IN') {
        setRegion('IN');
        if (!isLocalhost && (window.location.hostname.startsWith('us.') || window.location.hostname.startsWith('dubai.'))) {
          window.location.href = 'https://www.homedesignenglish.com';
          return;
        }
      }
    }

    if (code === 'AE') {
      navigate.push('/dubai-property');
    } else if (isDubaiRoute) {
      navigate.push('/');
    }
  };

  const handleLogout = async () => {
    await signOut();
    setMenuOpen(false);
    navigate.push("/");
  };

  // Determine active region for display (ensure SSR crawlers on US/Dubai routes see matching nav)
  const activeRegion = isDubaiRoute ? REGIONS[2] : region ? currentRegion : isUsRoute ? REGIONS[1] : REGIONS[0];

  return (
    <header className="sticky top-0 z-50 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md border-b border-gray-100 dark:border-zinc-800 shadow-sm transition-colors duration-200 print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex-shrink-0 flex items-center">
            <Link href="/" className="flex items-center gap-1.5 group no-underline">
              <img 
                src="/bg-logo.png" 
                alt="HDE Logo" 
                className="w-9 h-9 sm:w-10 sm:h-10 object-contain transition-transform group-hover:scale-105" 
              />
              <div className="flex flex-col justify-center">
                <span className="text-primary font-black text-lg sm:text-xl leading-none tracking-tight">
                  HDE
                </span>
                <span className="hidden sm:inline text-[9px] sm:text-[10px] font-semibold text-gray-500 dark:text-zinc-400 tracking-tight leading-none mt-0.5 whitespace-nowrap">
                  Home Design &amp; Real Estate
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation & Actions */}
          <div className="hidden lg:flex items-center gap-3 xl:gap-5">
            {/* Primary Navigation Links */}
            <nav className="flex items-center gap-2.5 lg:gap-3 xl:gap-4.5 text-[13px] xl:text-sm font-medium">
              <Link href="/" className="text-gray-600 dark:text-zinc-400 hover:text-primary dark:hover:text-primary transition-colors no-underline whitespace-nowrap">
                Home
              </Link>
              
              {/* India-only links */}
              {activeRegion.code === 'IN' && (
                <>
                  <Link href="/bangalore/properties" className={`${pathname.startsWith('/bangalore') ? 'text-primary font-bold' : 'text-gray-600 dark:text-zinc-400'} hover:text-primary dark:hover:text-primary transition-colors no-underline whitespace-nowrap`}>
                    Real Estate
                  </Link>

                  {/* Separate Dedicated Navbar Link for House Plans (/plans) */}
                  <Link
                    href="/plans"
                    className={`flex items-center gap-1.5 ${pathname === '/plans' || (pathname.startsWith('/plans/') && !pathname.startsWith('/plans/store')) ? 'text-primary font-bold' : 'text-gray-600 dark:text-zinc-400'} hover:text-primary dark:hover:text-primary transition-colors no-underline whitespace-nowrap`}
                  >
                    <i className="fas fa-drafting-compass text-xs text-amber-500"></i>
                    <span>House Plans</span>
                  </Link>

                  {/* Dedicated Navbar Link for pdf-plans (/plans/store) */}
                  <Link
                    href="/plans/store"
                    className={`flex items-center gap-1.5 ${pathname.startsWith('/plans/store') ? 'text-primary font-bold' : 'text-gray-600 dark:text-zinc-400'} hover:text-primary dark:hover:text-primary transition-colors no-underline whitespace-nowrap`}
                  >
                    <i className="fas fa-file-pdf text-xs text-rose-500"></i>
                    <span>pdf-plans</span>
                  </Link>
                  
                  {/* Gallery Dropdown (Strictly Photos - Kitchen & Bathroom) */}
                  <div className="relative" ref={galleryDropdownRef}>
                    <button
                      onClick={() => setGalleryDropdownOpen(!galleryDropdownOpen)}
                      onMouseEnter={() => setGalleryDropdownOpen(true)}
                      className={`flex items-center gap-1.5 ${pathname.startsWith('/gallery') ? 'text-primary font-bold' : 'text-gray-600 dark:text-zinc-400'} hover:text-primary dark:hover:text-primary transition-colors no-underline py-1 cursor-pointer`}
                    >
                      <span>Gallery</span>
                      <i className={`fas fa-chevron-down text-[10px] transition-transform ${galleryDropdownOpen ? 'rotate-180 text-primary' : 'text-gray-400'}`}></i>
                    </button>

                    {galleryDropdownOpen && (
                      <div 
                        onMouseLeave={() => setGalleryDropdownOpen(false)}
                        className="absolute left-0 top-full mt-2 w-60 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 rounded-xl shadow-xl py-2 z-50 animate-fadeIn"
                      >
                        <Link
                          href="/gallery/kitchen-designs"
                          onClick={() => setGalleryDropdownOpen(false)}
                          className={`flex items-center gap-3 px-4 py-2.5 text-sm ${pathname === '/gallery/kitchen-designs' ? 'bg-primary/5 text-primary font-bold' : 'text-gray-700 dark:text-zinc-200'} hover:bg-gray-50 dark:hover:bg-zinc-800/60 hover:text-primary transition-colors no-underline`}
                        >
                          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center text-sm shrink-0">
                            <i className="fas fa-kitchen-set"></i>
                          </div>
                          <div>
                            <p className="font-bold text-xs leading-tight">Kitchen Designs</p>
                            <p className="text-[10px] text-gray-400 dark:text-zinc-400">Modular &amp; L/U-Shape</p>
                          </div>
                        </Link>
                        <Link
                          href="/gallery/bathroom-designs"
                          onClick={() => setGalleryDropdownOpen(false)}
                          className={`flex items-center gap-3 px-4 py-2.5 text-sm ${pathname === '/gallery/bathroom-designs' ? 'bg-primary/5 text-primary font-bold' : 'text-gray-700 dark:text-zinc-200'} hover:bg-gray-50 dark:hover:bg-zinc-800/60 hover:text-primary transition-colors no-underline`}
                        >
                          <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 flex items-center justify-center text-sm shrink-0">
                            <i className="fas fa-bath"></i>
                          </div>
                          <div>
                            <p className="font-bold text-xs leading-tight">Bathroom Designs</p>
                            <p className="text-[10px] text-gray-400 dark:text-zinc-400">Wet &amp; Dry / Vanities</p>
                          </div>
                        </Link>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* USA-only links */}
              {activeRegion.code === 'US' && (
                <>
                  <Link href="/real-estate" prefetch={false} className={`${pathname === '/real-estate' ? 'text-primary font-bold' : 'text-gray-600 dark:text-zinc-400 font-medium'} hover:text-primary dark:hover:text-primary transition-colors no-underline whitespace-nowrap`}>All Calculators</Link>
                  <Link href="/flooring-visualizer" className={`${pathname === '/flooring-visualizer' ? 'text-primary font-bold' : 'text-gray-600 dark:text-zinc-400 font-medium'} hover:text-primary dark:hover:text-primary transition-colors no-underline whitespace-nowrap`}>Flooring Visualizer</Link>
                  <Link href="/real-estate/texas" prefetch={false} className={`${pathname === '/real-estate/texas' ? 'text-primary font-bold' : 'text-gray-600 dark:text-zinc-400 font-medium'} hover:text-primary dark:hover:text-primary transition-colors no-underline whitespace-nowrap`}>Texas Hub</Link>
                  <Link href="/real-estate/florida" prefetch={false} className={`${pathname === '/real-estate/florida' ? 'text-primary font-bold' : 'text-gray-600 dark:text-zinc-400 font-medium'} hover:text-primary dark:hover:text-primary transition-colors no-underline whitespace-nowrap`}>Florida Hub</Link>
                  <Link href="/real-estate/california" prefetch={false} className={`${pathname === '/real-estate/california' ? 'text-primary font-bold' : 'text-gray-600 dark:text-zinc-400 font-medium'} hover:text-primary dark:hover:text-primary transition-colors no-underline whitespace-nowrap`}>California Hub</Link>
                </>
              )}

              {/* UAE-only links */}
              {activeRegion.code === 'AE' && (
                <>
                  <Link href="/dubai-property" prefetch={false} className={`${pathname === '/dubai-property' ? 'text-primary font-bold' : 'text-gray-600 dark:text-zinc-400 font-medium'} hover:text-primary dark:hover:text-primary transition-colors no-underline whitespace-nowrap`}>Dubai Property</Link>
                  <Link href="/dubai-property/calculator" prefetch={false} className={`${pathname === '/dubai-property/calculator' ? 'text-primary font-bold' : 'text-gray-600 dark:text-zinc-400 font-medium'} hover:text-primary dark:hover:text-primary transition-colors no-underline whitespace-nowrap`}>Cost Calculator</Link>
                  <Link href="/dubai-property/partners" prefetch={false} className={`${pathname === '/dubai-property/partners' ? 'text-primary font-bold' : 'text-gray-600 dark:text-zinc-400 font-medium'} hover:text-primary dark:hover:text-primary transition-colors no-underline whitespace-nowrap`}>Partner Network</Link>
                  <Link href="/blog" className={`${pathname.startsWith('/blog') ? 'text-primary font-bold' : 'text-gray-600 dark:text-zinc-400 font-medium'} hover:text-primary dark:hover:text-primary transition-colors no-underline whitespace-nowrap`}>Dubai Guides</Link>
                </>
              )}

              {/* Shared links */}
              <Link 
                href="/download" 
                className={`flex items-center gap-1.5 ${pathname === '/download' ? 'text-primary font-bold' : 'text-gray-600 dark:text-zinc-400'} hover:text-primary dark:hover:text-primary transition-colors no-underline whitespace-nowrap`}
              >
                <i className="fas fa-cube text-xs text-primary"></i>
                <span>CAD Studio</span>
              </Link>
            </nav>

            {/* Subtle Vertical Divider between Navigation Links and User Actions */}
            <div className="hidden lg:block h-5 w-px bg-gray-200 dark:bg-zinc-800 shrink-0 mx-0.5 xl:mx-1" aria-hidden="true" />

            {/* Action Buttons & Utility Group with Proper Spacing */}
            <div className="flex items-center gap-2.5 xl:gap-3.5 shrink-0">
              {/* Dedicated Developer-Admin Button */}
              {isAdmin && (
                <Link
                  href="/admin"
                  className="flex items-center gap-1.5 px-3 xl:px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-[#0f2042] hover:bg-[#1a3360] text-white shadow-xs hover:shadow-md hover:scale-105 transition-all no-underline shrink-0 cursor-pointer border border-[#c5a059]/40"
                  title="Open Developer Admin Command Center"
                >
                  <i className="fas fa-shield-halved text-[11px] text-[#c5a059]"></i>
                  <span>Developer-Admin</span>
                </Link>
              )}

              {/* Pro Account Button */}
              <Link
                href="/upgrade"
                className="flex items-center gap-1.5 px-3 xl:px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-[#c5a059] hover:bg-[#b38e47] text-white shadow-sm hover:shadow-md hover:scale-105 transition-all no-underline shrink-0 cursor-pointer border border-[#b38e47]/30"
              >
                <i className="fas fa-crown text-[11px] text-white"></i>
                <span>{hasPaid ? "Pro Member" : "Go Pro"}</span>
              </Link>

              {user ? (
                <>
                  <Link 
                    href="/dashboard" 
                    className="px-2 py-1.5 text-xs xl:text-sm font-medium text-gray-600 dark:text-zinc-400 hover:text-primary dark:hover:text-primary rounded-lg hover:bg-gray-50 dark:hover:bg-zinc-800/50 transition-colors no-underline whitespace-nowrap shrink-0"
                  >
                    Dashboard
                  </Link>
                  <button 
                    onClick={handleLogout} 
                    className="px-3 xl:px-3.5 py-1.5 text-xs xl:text-sm font-medium text-red-500 dark:text-red-400 border border-red-200 dark:border-red-900/50 rounded-full hover:bg-red-50 dark:hover:bg-red-950/20 transition-all cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <Link 
                  href="/signin" 
                  className="px-4 py-1.5 text-xs xl:text-sm font-medium text-white dark:text-zinc-950 bg-primary rounded-full shadow-sm hover:shadow-md transition-all no-underline whitespace-nowrap shrink-0"
                >
                  Sign In
                </Link>
              )}
              
              {/* Region Selector — Amazon-style dropdown */}
              <div className="relative shrink-0 ml-0.5 xl:ml-1" ref={dropdownRef}>
                <button 
                  onClick={() => setRegionDropdownOpen(!regionDropdownOpen)}
                  className="flex items-center gap-1.5 xl:gap-2 px-2.5 xl:px-3 py-1.5 rounded-lg border border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-900 hover:border-primary dark:hover:border-primary transition-all cursor-pointer whitespace-nowrap shrink-0 text-xs font-bold text-gray-800 dark:text-zinc-200"
                >
                  <img 
                    src={`https://flagcdn.com/w20/${activeRegion.flag}.png`} 
                    srcSet={`https://flagcdn.com/w40/${activeRegion.flag}.png 2x`} 
                    width="18" 
                    alt={activeRegion.label} 
                    className="rounded-sm" 
                  />
                  <span>{activeRegion.short}</span>
                  <i className={`fas fa-chevron-down text-[10px] text-gray-400 transition-transform ${regionDropdownOpen ? 'rotate-180' : ''}`}></i>
                </button>

                {regionDropdownOpen && (
                  <div className="absolute right-0 top-full mt-2 w-52 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded-xl shadow-xl overflow-hidden z-50">
                    <div className="px-3 py-2 border-b border-gray-100 dark:border-zinc-800">
                      <p className="text-[10px] font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-widest">Select Region</p>
                    </div>
                    {REGIONS.map((r) => (
                      <button
                        key={r.code}
                        onClick={() => handleRegionSelect(r.code)}
                        className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors cursor-pointer ${
                          activeRegion.code === r.code 
                            ? 'bg-primary/5 dark:bg-primary/10 border-l-2 border-primary' 
                            : 'hover:bg-gray-50 dark:hover:bg-zinc-800 border-l-2 border-transparent'
                        }`}
                      >
                        <img 
                          src={`https://flagcdn.com/w20/${r.flag}.png`} 
                          srcSet={`https://flagcdn.com/w40/${r.flag}.png 2x`} 
                          width="20" 
                          alt={r.label} 
                          className="rounded-sm shadow-sm" 
                        />
                        <div>
                          <p className={`text-sm font-semibold ${activeRegion.code === r.code ? 'text-primary' : 'text-gray-800 dark:text-zinc-200'}`}>
                            {r.label}
                          </p>
                        </div>
                        {activeRegion.code === r.code && (
                          <i className="fas fa-check text-primary ml-auto text-xs"></i>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="lg:hidden flex items-center gap-2 sm:gap-3">
            {/* Mobile Pro button */}
            <Link 
              href="/upgrade" 
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-black bg-[#c5a059] hover:bg-[#b38e47] text-white shadow-xs no-underline whitespace-nowrap cursor-pointer border border-[#b38e47]/30"
            >
              <i className="fas fa-crown text-[10px] text-white"></i>
              <span>{hasPaid ? "Pro" : "Go Pro"}</span>
            </Link>

            {/* Mobile region button */}
            <button 
              ref={mobileButtonRef}
              onClick={() => setRegionDropdownOpen(!regionDropdownOpen)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-900 cursor-pointer"
            >
              <img 
                src={`https://flagcdn.com/w20/${activeRegion.flag}.png`} 
                width="16" alt={activeRegion.label} className="rounded-sm" 
              />
              <span className="text-xs font-bold text-gray-800 dark:text-zinc-200">{activeRegion.short}</span>
              <i className={`fas fa-chevron-down text-[9px] text-gray-400 transition-transform ${regionDropdownOpen ? 'rotate-180' : ''}`}></i>
            </button>

            <button aria-label="Toggle navigation menu" onClick={() => setMenuOpen(!menuOpen)} className="text-gray-600 dark:text-zinc-400 hover:text-primary focus:outline-none p-2 cursor-pointer">
              <i className={`fas ${menuOpen ? "fa-times" : "fa-bars"} text-xl`} aria-hidden="true"></i>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Region Dropdown (shared for mobile) */}
      {regionDropdownOpen && (
        <div ref={mobileDropdownRef} className="lg:hidden absolute right-4 top-14 w-52 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded-xl shadow-xl overflow-hidden z-50">
          <div className="px-3 py-2 border-b border-gray-100 dark:border-zinc-800">
            <p className="text-[10px] font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-widest">Select Region</p>
          </div>
          {REGIONS.map((r) => (
            <button
              key={r.code}
              onClick={() => handleRegionSelect(r.code)}
              className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors cursor-pointer ${
                activeRegion.code === r.code 
                  ? 'bg-primary/5 dark:bg-primary/10 border-l-2 border-primary' 
                  : 'hover:bg-gray-50 dark:hover:bg-zinc-800 border-l-2 border-transparent'
              }`}
            >
              <img 
                src={`https://flagcdn.com/w20/${r.flag}.png`} 
                srcSet={`https://flagcdn.com/w40/${r.flag}.png 2x`} 
                width="20" alt={r.label} className="rounded-sm shadow-sm" 
              />
              <p className={`text-sm font-semibold ${activeRegion.code === r.code ? 'text-primary' : 'text-gray-800 dark:text-zinc-200'}`}>
                {r.label}
              </p>
              {activeRegion.code === r.code && (
                <i className="fas fa-check text-primary ml-auto text-xs"></i>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Mobile Navigation */}
      {menuOpen && (
        <div className="lg:hidden bg-white dark:bg-zinc-950 border-t border-gray-100 dark:border-zinc-800 absolute w-full left-0 shadow-lg">
          <div className="px-4 pt-3 pb-5 space-y-2 flex flex-col">
            {/* Pro Card Banner */}
            <Link
              href="/upgrade"
              onClick={() => setMenuOpen(false)}
              className="flex items-center justify-between p-3.5 mb-2 rounded-xl bg-gradient-to-r from-[#0f2042] via-[#1a3360] to-[#0f2042] border border-[#c5a059]/40 text-white shadow-sm font-bold no-underline cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#c5a059]/20 border border-[#c5a059]/30 flex items-center justify-center shrink-0">
                  <i className="fas fa-crown text-[#c5a059] text-sm"></i>
                </div>
                <div>
                  <div className="text-sm font-black leading-tight text-white">
                    {hasPaid ? "Pro Account Active" : "Upgrade to Pro"}
                  </div>
                  <div className="text-[11px] text-slate-300 font-medium">
                    {hasPaid 
                      ? "Unlimited Cloud Saves & PDF Exports" 
                      : (activeRegion.code === 'US' ? "Only $9.99 Lifetime Access" : activeRegion.code === 'IN' ? "Only ₹199 Lifetime Access" : "Full Access & Cloud Saves")}
                  </div>
                </div>
              </div>
              <span className="text-xs bg-[#c5a059] text-white px-2.5 py-1 rounded-full font-black shrink-0">
                {hasPaid ? "Active" : "Go Pro"}
              </span>
            </Link>

            {/* Developer-Admin Mobile Banner */}
            {isAdmin && (
              <Link
                href="/admin"
                onClick={() => setMenuOpen(false)}
                className="flex items-center justify-between p-3.5 mb-2 rounded-xl bg-[#0f2042] border border-[#c5a059]/40 text-white shadow-sm font-bold no-underline cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#c5a059]/20 border border-[#c5a059]/30 flex items-center justify-center shrink-0">
                    <i className="fas fa-shield-halved text-[#c5a059] text-sm"></i>
                  </div>
                  <div>
                    <div className="text-sm font-black leading-tight text-white">Developer-Admin</div>
                    <div className="text-[11px] text-slate-300 font-medium">Command Center &amp; DB Backups</div>
                  </div>
                </div>
                <span className="text-xs bg-[#c5a059] text-white px-2.5 py-1 rounded-full font-black shrink-0">
                  Open →
                </span>
              </Link>
            )}

            <Link href="/" className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 dark:text-zinc-300 hover:text-primary dark:hover:text-primary hover:bg-gray-50 dark:hover:bg-zinc-900 no-underline" onClick={() => setMenuOpen(false)}>
              Home
            </Link>

            {/* India-only mobile links */}
            {activeRegion.code === 'IN' && (
              <>
                <Link href="/bangalore/properties" className={`block px-3 py-2 rounded-md text-base font-medium ${pathname.startsWith('/bangalore') ? 'text-primary font-bold bg-primary/5' : 'text-gray-700 dark:text-zinc-300'} hover:text-primary dark:hover:text-primary hover:bg-gray-50 dark:hover:bg-zinc-900 no-underline`} onClick={() => setMenuOpen(false)}>
                  Bangalore Real Estate
                </Link>

                {/* Dedicated Mobile Link for House Plans (/plans) */}
                <Link
                  href="/plans"
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-base font-bold ${pathname === '/plans' || (pathname.startsWith('/plans/') && !pathname.startsWith('/plans/store')) ? 'text-primary bg-primary/5' : 'text-gray-700 dark:text-zinc-300'} hover:text-primary hover:bg-gray-50 dark:hover:bg-zinc-900 no-underline`}
                  onClick={() => setMenuOpen(false)}
                >
                  <i className="fas fa-drafting-compass text-sm text-amber-500"></i>
                  <span>House Plans (2D Layouts)</span>
                </Link>

                {/* Dedicated Mobile Link for pdf-plans */}
                <Link
                  href="/plans/store"
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-base font-bold ${pathname.startsWith('/plans/store') ? 'text-primary bg-primary/5' : 'text-gray-700 dark:text-zinc-300'} hover:text-primary hover:bg-gray-50 dark:hover:bg-zinc-900 no-underline`}
                  onClick={() => setMenuOpen(false)}
                >
                  <i className="fas fa-file-pdf text-sm text-rose-500"></i>
                  <span>pdf-plans</span>
                </Link>

                {/* Mobile Gallery Accordion (Strictly Photos - Kitchen & Bathroom) */}
                <div>
                  <button
                    onClick={() => setMobileGalleryOpen(!mobileGalleryOpen)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-md text-base font-medium text-gray-700 dark:text-zinc-300 hover:text-primary dark:hover:text-primary hover:bg-gray-50 dark:hover:bg-zinc-900 cursor-pointer"
                  >
                    <span>Gallery</span>
                    <i className={`fas fa-chevron-down text-xs transition-transform ${mobileGalleryOpen ? 'rotate-180 text-primary' : 'text-gray-400'}`}></i>
                  </button>
                  {mobileGalleryOpen && (
                    <div className="pl-4 pr-2 py-1 space-y-1">
                      <Link
                        href="/gallery/kitchen-designs"
                        onClick={() => setMenuOpen(false)}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium ${pathname === '/gallery/kitchen-designs' ? 'text-primary font-bold bg-primary/5' : 'text-gray-600 dark:text-zinc-400'} hover:text-primary hover:bg-gray-50 dark:hover:bg-zinc-900 no-underline`}
                      >
                        <i className="fas fa-kitchen-set text-xs text-emerald-500"></i>
                        <span>Kitchen Designs</span>
                      </Link>
                      <Link
                        href="/gallery/bathroom-designs"
                        onClick={() => setMenuOpen(false)}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium ${pathname === '/gallery/bathroom-designs' ? 'text-primary font-bold bg-primary/5' : 'text-gray-600 dark:text-zinc-400'} hover:text-primary hover:bg-gray-50 dark:hover:bg-zinc-900 no-underline`}
                      >
                        <i className="fas fa-bath text-xs text-blue-500"></i>
                        <span>Bathroom Designs</span>
                      </Link>
                    </div>
                  )}
                </div>

                <Link href="/land-converter" className={`block px-3 py-2 rounded-md text-base ${pathname.startsWith('/land-converter') ? 'text-primary font-bold' : 'font-medium text-gray-700 dark:text-zinc-300'} hover:text-primary dark:hover:text-primary hover:bg-gray-50 dark:hover:bg-zinc-900 no-underline`} onClick={() => setMenuOpen(false)}>
                  Land Area Converter
                </Link>
              </>
            )}

            {/* USA-only mobile links */}
            {activeRegion.code === 'US' && (
              <>
                <Link href="/real-estate" prefetch={false} className={`block px-3 py-2 rounded-md text-base ${pathname === '/real-estate' ? 'text-primary font-bold bg-primary/5' : 'font-medium text-gray-700 dark:text-zinc-300'} hover:text-primary dark:hover:text-primary hover:bg-gray-50 dark:hover:bg-zinc-900 no-underline`} onClick={() => setMenuOpen(false)}>
                  All Real Estate Calculators
                </Link>
                <Link href="/flooring-visualizer" className={`block px-3 py-2 rounded-md text-base ${pathname === '/flooring-visualizer' ? 'text-primary font-bold bg-primary/5' : 'font-medium text-gray-700 dark:text-zinc-300'} hover:text-primary dark:hover:text-primary hover:bg-gray-50 dark:hover:bg-zinc-900 no-underline`} onClick={() => setMenuOpen(false)}>
                  Flooring Visualizer
                </Link>
                <Link href="/real-estate/texas" prefetch={false} className={`block px-3 py-2 rounded-md text-base ${pathname === '/real-estate/texas' ? 'text-primary font-bold' : 'font-medium text-gray-700 dark:text-zinc-300'} hover:text-primary dark:hover:text-primary hover:bg-gray-50 dark:hover:bg-zinc-900 no-underline`} onClick={() => setMenuOpen(false)}>
                  Texas Real Estate Hub
                </Link>
                <Link href="/real-estate/florida" prefetch={false} className={`block px-3 py-2 rounded-md text-base ${pathname === '/real-estate/florida' ? 'text-primary font-bold' : 'font-medium text-gray-700 dark:text-zinc-300'} hover:text-primary dark:hover:text-primary hover:bg-gray-50 dark:hover:bg-zinc-900 no-underline`} onClick={() => setMenuOpen(false)}>
                  Florida Real Estate Hub
                </Link>
                <Link href="/real-estate/california" prefetch={false} className={`block px-3 py-2 rounded-md text-base ${pathname === '/real-estate/california' ? 'text-primary font-bold' : 'font-medium text-gray-700 dark:text-zinc-300'} hover:text-primary dark:hover:text-primary hover:bg-gray-50 dark:hover:bg-zinc-900 no-underline`} onClick={() => setMenuOpen(false)}>
                  California Real Estate Hub
                </Link>
              </>
            )}

            {/* UAE-only mobile links */}
            {activeRegion.code === 'AE' && (
              <>
                <Link href="/dubai-property" prefetch={false} className={`block px-3 py-2 rounded-md text-base ${pathname === '/dubai-property' ? 'text-primary font-bold' : 'font-medium text-gray-700 dark:text-zinc-300'} hover:text-primary dark:hover:text-primary hover:bg-gray-50 dark:hover:bg-zinc-900 no-underline`} onClick={() => setMenuOpen(false)}>
                  Dubai Property
                </Link>
                <Link href="/dubai-property/calculator" prefetch={false} className={`block px-3 py-2 rounded-md text-base ${pathname === '/dubai-property/calculator' ? 'text-primary font-bold' : 'font-medium text-gray-700 dark:text-zinc-300'} hover:text-primary dark:hover:text-primary hover:bg-gray-50 dark:hover:bg-zinc-900 no-underline`} onClick={() => setMenuOpen(false)}>
                  Cost Calculator
                </Link>
                <Link href="/dubai-property/partners" prefetch={false} className={`block px-3 py-2 rounded-md text-base ${pathname === '/dubai-property/partners' ? 'text-primary font-bold' : 'font-medium text-gray-700 dark:text-zinc-300'} hover:text-primary dark:hover:text-primary hover:bg-gray-50 dark:hover:bg-zinc-900 no-underline`} onClick={() => setMenuOpen(false)}>
                  Partner Network
                </Link>
                <Link href="/blog" className={`block px-3 py-2 rounded-md text-base ${pathname.startsWith('/blog') ? 'text-primary font-bold' : 'font-medium text-gray-700 dark:text-zinc-300'} hover:text-primary dark:hover:text-primary hover:bg-gray-50 dark:hover:bg-zinc-900 no-underline`} onClick={() => setMenuOpen(false)}>
                  Dubai Investment Guides
                </Link>
              </>
            )}

            {/* Shared mobile links */}
            <Link href="/download" className={`flex items-center gap-2 px-3 py-2 rounded-md text-base font-medium ${pathname === '/download' ? 'text-primary font-bold bg-primary/5' : 'text-gray-700 dark:text-zinc-300'} hover:text-primary dark:hover:text-primary hover:bg-gray-50 dark:hover:bg-zinc-800 no-underline`} onClick={() => setMenuOpen(false)}>
              <i className="fas fa-cube text-primary text-sm"></i>
              <span>CAD Studio (Desktop App)</span>
            </Link>
            {user ? (
              <>
                <Link href="/dashboard" className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 dark:text-zinc-300 hover:text-primary dark:hover:text-primary hover:bg-gray-50 dark:hover:bg-zinc-900 no-underline" onClick={() => setMenuOpen(false)}>
                  Dashboard
                </Link>
                <button onClick={handleLogout} className="w-full text-left block px-3 py-2 rounded-md text-base font-medium text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 cursor-pointer">
                  Sign Out
                </button>
              </>
            ) : (
              <Link href="/signin" className="block px-3 py-2 mt-4 text-center rounded-md text-base font-bold text-white dark:text-zinc-950 bg-primary no-underline" onClick={() => setMenuOpen(false)}>
                Sign In
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
