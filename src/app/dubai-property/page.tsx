import { Metadata } from 'next';
import Link from 'next/link';
import Script from 'next/script';
import Image from 'next/image';
import DubaiAreaList from '@/components/dubai/DubaiAreaList';
import DubaiBuyerSuite from '@/components/dubai/DubaiBuyerSuite';

export const metadata: Metadata = {
  title: 'Dubai Property Advisor | Find the Right Property for You | HDE',
  description: 'Free Dubai property buying cost calculator, area guides, and personalized property recommendations. Compare areas like Dubai Marina, Business Bay, JVC, Downtown Dubai, and more.',
  keywords: 'dubai property, buy property in dubai, dubai real estate, dubai apartments, dubai property investment, dubai property calculator',
  alternates: {
    canonical: 'https://dubai.homedesignenglish.com/dubai-property',
  },
  openGraph: {
    title: 'Dubai Property Advisor | Find the Right Property for You',
    description: 'Free Dubai property buying cost calculator, area guides, and personalized property recommendations.',
    url: 'https://dubai.homedesignenglish.com/dubai-property',
    siteName: 'Home Design English',
    type: 'website',
    images: [{ url: '/images/hero/hero-uae.webp', width: 1200, height: 630, alt: 'Dubai Property Investment Guide' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Dubai Property Advisor | HDE',
    description: 'Free Dubai property buying cost calculator and area guides.',
    images: ['/images/hero/hero-uae.webp'],
  },
};


const areas = [
  { name: 'Dubai Marina', icon: 'fas fa-city', tagline: 'Waterfront luxury living', slug: 'dubai-marina' },
  { name: 'Downtown Dubai', icon: 'fas fa-building', tagline: 'The heart of the city', slug: 'downtown-dubai' },
  { name: 'Business Bay', icon: 'fas fa-briefcase', tagline: 'Business meets lifestyle', slug: 'business-bay' },
  { name: 'Jumeirah Village Circle (JVC)', icon: 'fas fa-home', tagline: 'Affordable family living', slug: 'jvc' },
  { name: 'Dubai Hills Estate', icon: 'fas fa-golf-ball', tagline: 'Premium green community', slug: 'dubai-hills' },
  { name: 'Palm Jumeirah', icon: 'fas fa-umbrella-beach', tagline: 'Iconic island living', slug: 'palm-jumeirah' },
  { name: 'Jumeirah Lake Towers (JLT)', icon: 'far fa-building', tagline: 'Affordable lakeside towers', slug: 'jlt' },
  { name: 'Dubai Creek Harbour', icon: 'fas fa-water', tagline: 'Next-gen waterfront', slug: 'dubai-creek-harbour' },
  { name: 'Mohammed Bin Rashid City (MBR)', icon: 'fas fa-tree', tagline: 'Ultra-premium villas', slug: 'mbr-city' },
  { name: 'Arabian Ranches', icon: 'fas fa-horse-head', tagline: 'Suburban villa community', slug: 'arabian-ranches' },
  { name: 'Dubai South', icon: 'fas fa-plane', tagline: 'Near Al Maktoum Airport', slug: 'dubai-south' },
  { name: 'Jumeirah Beach Residence (JBR)', icon: 'fas fa-umbrella-beach', tagline: 'Beachfront lifestyle', slug: 'jbr' },
  { name: 'Dubai Silicon Oasis', icon: 'fas fa-laptop', tagline: 'Tech hub living', slug: 'dubai-silicon-oasis' },
  { name: 'Al Barsha', icon: 'fas fa-shopping-bag', tagline: 'Central & well-connected', slug: 'al-barsha' },
  { name: 'Dubai Sports City', icon: 'fas fa-futbol', tagline: 'Active lifestyle community', slug: 'dubai-sports-city' },
];

const faqs = [
  {
    question: "Can foreigners buy property in Dubai?",
    answer: "Yes. In designated freehold areas (such as Dubai Marina, Downtown Dubai, Business Bay, JVC, and Palm Jumeirah), foreign nationals and expatriates of any nationality can purchase property with 100% freehold ownership rights, without requiring a local UAE partner."
  },
  {
    question: "What are the total buying costs and government fees in Dubai?",
    answer: "In addition to the property purchase price, expect approximately 6% to 7% in one-time upfront costs: Dubai Land Department (DLD) transfer fee of 4% (+ AED 580 admin fee), real estate agent commission (~2% + 5% VAT), and property registration trustee fees (AED 2,000 - AED 4,000 + VAT). For mortgages, add bank arrangement fees (~1%) and mortgage registration (0.25%). Use our free Dubai Property Calculator for an exact breakdown."
  },
  {
    question: "How are off-plan investments protected in Dubai?",
    answer: "Dubai has some of the world's strictest buyer protection laws regulated by RERA (Real Estate Regulatory Agency). Developers cannot access buyer funds directly; all payments must be deposited into a government-supervised project Escrow Account and are only released in stages as construction milestones are verified by independent engineering inspectors."
  },
  {
    question: "Can Indian or foreign buyers invest in AED, INR, or USD?",
    answer: "While sales contracts and Dubai Land Department registrations are officially denominated in UAE Dirhams (AED), international funds can be remitted from overseas via bank transfer in USD, EUR, GBP, or INR under regulatory frameworks like the Reserve Bank of India's Liberalised Remittance Scheme (LRS). Our calculator provides live indicative conversions in INR and USD."
  },
  {
    question: "What is the minimum budget to buy property in Dubai?",
    answer: "Affordable studio and 1-bedroom apartments in emerging suburban communities like Jumeirah Village Circle (JVC), Dubai South, and Dubai Silicon Oasis start from around AED 450,000 to AED 650,000 (~₹1.15 Cr - ₹1.65 Cr). Prime waterfront and downtown residences typically start from AED 1.2M - AED 2M+."
  },
  {
    question: "Is Dubai property subject to income or capital gains tax?",
    answer: "The UAE does not levy personal income tax, capital gains tax, or property wealth tax on residential real estate owned by individuals. Rental income and capital appreciation earned by private individual owners are 100% tax-free in Dubai (foreign investors should consult their home country tax laws regarding global income reporting)."
  },
  {
    question: "What are the capital appreciation trends in Dubai property?",
    answer: "Dubai's residential market has experienced sustained capital appreciation driven by population growth, major infrastructure expansions, and international business migration. Prime communities such as Dubai Marina, Downtown Dubai, and Dubai Hills have historically delivered strong medium to long-term equity growth alongside high rental yields."
  },
  {
    question: "What is the role of Home Design English (HDE) in Dubai property?",
    answer: "Home Design English (HDE) is an independent technology, financial estimation, and property research platform. We provide free buying cost calculators, community guides, and educational resources. When you request a consultation, we connect you with verified, RERA-certified property brokerages and developer representatives at zero fee to you."
  }
];

export default function DubaiPropertyPage() {
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": "https://dubai.homedesignenglish.com/"
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Dubai Property",
        "item": "https://dubai.homedesignenglish.com/dubai-property"
      }
    ]
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": faqs.map(faq => ({
      "@type": "Question",
      "name": faq.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": faq.answer
      }
    }))
  };

  return (
    <main className="min-h-screen">
      <Script id="breadcrumb-schema" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <Script id="faq-schema" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />

      {/* Hero Visual Banner (Completely Unobstructed Panoramic View) */}
      <section className="relative w-full h-[32vh] sm:h-[45vh] md:h-[55vh] lg:h-[65vh] bg-slate-950 overflow-hidden">
        <Image 
          src="/images/hero/hero-uae.webp" 
          alt="Dubai Luxury Property Investment & Buying Cost Advisory" 
          fill 
          className="object-cover object-center"
          priority
          quality={90}
          sizes="100vw"
        />
      </section>

      {/* Hero Content Section - Positioned below banner so view is 100% unobstructed */}
      <section className="bg-white dark:bg-zinc-950 py-10 px-4 sm:px-6 lg:px-8 border-b border-gray-100 dark:border-zinc-800 shadow-sm">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#4165AF]/10 text-[#4165AF] dark:text-[#688ed8] font-bold text-xs uppercase tracking-wider mb-4">
            <i className="fas fa-building"></i>
            <span>Dubai Real Estate &amp; Advisory</span>
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-zinc-100 mb-4 tracking-tight">
            Find the Dubai Property That Fits Your Goals
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-zinc-400 mb-8 max-w-2xl mx-auto leading-relaxed">
            Compare areas, understand costs, and make informed decisions — whether you're investing from India, UK, or anywhere in the world.
          </p>
          <div className="flex flex-col sm:flex-row justify-center items-center gap-3.5 mb-8">
            <a 
              href="#tools" 
              className="w-full sm:w-auto bg-[#c5a059] hover:bg-[#b38e47] text-[#0f2042] font-black py-3 px-6 rounded-xl transition-all inline-flex items-center justify-center gap-2.5 shadow-md hover:shadow-lg hover:-translate-y-0.5"
            >
              <i className="fas fa-calculator text-[#0f2042]"></i>
              <span>Open Buying Calculator</span>
            </a>
            <a 
              href="#areas" 
              className="w-full sm:w-auto bg-slate-100 hover:bg-slate-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-slate-800 dark:text-zinc-200 border border-slate-300 dark:border-zinc-700 font-bold py-3 px-6 rounded-xl transition-all inline-block text-center hover:-translate-y-0.5 shadow-sm"
            >
              Explore Dubai Areas
            </a>
            <a 
              href="#tools" 
              className="w-full sm:w-auto bg-[#4165AF] hover:bg-[#345391] text-white font-bold py-3 px-6 rounded-xl transition-all inline-flex items-center justify-center gap-2.5 shadow-md hover:shadow-lg hover:-translate-y-0.5"
            >
              <i className="fas fa-user-shield text-[#c5a059]"></i>
              <span>Connect with Verified Expert</span>
            </a>
          </div>
          <div className="flex flex-wrap justify-center gap-3 sm:gap-6 text-xs sm:text-sm font-medium text-slate-600 dark:text-zinc-400">
            <span className="flex items-center gap-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 py-1.5 px-3.5 rounded-full">
              <i className="fas fa-map-marker-alt text-[#4165AF]"></i>
              15+ Areas Covered
            </span>
            <span className="flex items-center gap-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 py-1.5 px-3.5 rounded-full">
              <i className="fas fa-percent text-[#4165AF]"></i>
              Free Cost Calculator
            </span>
            <span className="flex items-center gap-2 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 py-1.5 px-3.5 rounded-full">
              <i className="fas fa-certificate text-[#4165AF]"></i>
              Verified RERA Specialists
            </span>
          </div>
        </div>
      </section>

      {/* Interactive Dubai Buyer Suite (Calculator & Expert Consultation Tabs) */}
      <section className="bg-slate-50 dark:bg-zinc-950 py-16 px-4 sm:px-6 lg:px-8 border-b border-gray-200 dark:border-zinc-800">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary font-black text-xs uppercase tracking-wider mb-3">
              <i className="fas fa-layer-group"></i>
              <span>Interactive Buyer Hub</span>
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-zinc-100 tracking-tight">
              Dubai Property Intelligence &amp; Advisory Suite
            </h2>
            <p className="mt-2 text-sm sm:text-base text-gray-600 dark:text-zinc-400">
              Calculate official government fees, simulate cash &amp; mortgage financing, or request a 1-on-1 consultation with licensed advisors — all in one place.
            </p>
          </div>

          <DubaiBuyerSuite />
        </div>
      </section>

      {/* How It Works Section */}
      <section className="bg-white dark:bg-zinc-950 py-16 px-6">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12 text-slate-900 dark:text-zinc-100">How It Works</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-center">
            <div className="p-4">
              <div className="text-4xl mb-4 text-primary"><i className="fas fa-search"></i></div>
              <h3 className="text-xl font-bold mb-2 text-slate-900 dark:text-zinc-100">1. Choose an Area</h3>
              <p className="text-gray-600 dark:text-zinc-400">Browse our detailed Dubai area guides to find the perfect location.</p>
            </div>
            <div className="p-4">
              <div className="text-4xl mb-4 text-primary"><i className="fas fa-calculator"></i></div>
              <h3 className="text-xl font-bold mb-2 text-slate-900 dark:text-zinc-100">2. Understand Costs</h3>
              <p className="text-gray-600 dark:text-zinc-400">Use our buying cost calculator to see all hidden fees.</p>
            </div>
            <div className="p-4">
              <div className="text-4xl mb-4 text-primary"><i className="fas fa-map-marked-alt"></i></div>
              <h3 className="text-xl font-bold mb-2 text-slate-900 dark:text-zinc-100">3. Compare Options</h3>
              <p className="text-gray-600 dark:text-zinc-400">See which areas fit your budget and lifestyle requirements.</p>
            </div>
            <div className="p-4">
              <div className="text-4xl mb-4 text-primary"><i className="fas fa-check-circle"></i></div>
              <h3 className="text-xl font-bold mb-2 text-slate-900 dark:text-zinc-100">4. Make Your Decision</h3>
              <p className="text-gray-600 dark:text-zinc-400">Armed with real data, not hype, you can confidently invest.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Areas List */}
      <section id="areas" className="bg-gray-50 dark:bg-zinc-900 py-16 px-6">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12 text-slate-900 dark:text-zinc-100">Explore Dubai Property Areas</h2>
          <DubaiAreaList areas={areas} />
        </div>
      </section>

      {/* Why Dubai Section */}
      <section className="bg-white dark:bg-zinc-950 py-16 px-6">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12 text-slate-900 dark:text-zinc-100">Why Invest in Dubai Property?</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-primary/5 dark:bg-primary/20 p-6 rounded-xl border border-primary/20 dark:border-blue-900/50">
              <h3 className="text-xl font-bold mb-2 text-slate-900 dark:text-zinc-100">Zero Income Tax</h3>
              <p className="text-sm text-gray-700 dark:text-zinc-300">No tax on rental income or capital gains for individuals, maximizing your investment returns.</p>
            </div>
            <div className="bg-primary/5 dark:bg-primary/20 p-6 rounded-xl border border-primary/20 dark:border-blue-900/50">
              <h3 className="text-xl font-bold mb-2 text-slate-900 dark:text-zinc-100">100% Foreign Ownership</h3>
              <p className="text-sm text-gray-700 dark:text-zinc-300">Foreign nationals and expatriates enjoy complete freehold ownership rights in all designated investment zones across Dubai.</p>
            </div>
            <div className="bg-primary/5 dark:bg-primary/20 p-6 rounded-xl border border-primary/20 dark:border-blue-900/50">
              <h3 className="text-xl font-bold mb-2 text-slate-900 dark:text-zinc-100">High Rental Yields</h3>
              <p className="text-sm text-gray-700 dark:text-zinc-300">Dubai consistently offers 5-9% gross yields, significantly outperforming the 2-4% average in most global cities.</p>
            </div>
            <div className="bg-primary/5 dark:bg-primary/20 p-6 rounded-xl border border-primary/20 dark:border-blue-900/50">
              <div className="flex items-center gap-2 mb-2">
                <i className="fas fa-shield-alt text-primary"></i>
                <h3 className="text-xl font-bold text-slate-900 dark:text-zinc-100">Regulated by RERA</h3>
              </div>
              <p className="text-sm text-gray-700 dark:text-zinc-300">The Real Estate Regulatory Agency (RERA) ensures a highly transparent market. Buyer funds for off-plan properties are strictly held in secure Escrow accounts.</p>
            </div>
            <div className="bg-primary/5 dark:bg-primary/20 p-6 rounded-xl border border-primary/20 dark:border-blue-900/50">
              <h3 className="text-xl font-bold mb-2 text-slate-900 dark:text-zinc-100">World-Class Infrastructure</h3>
              <p className="text-sm text-gray-700 dark:text-zinc-300">State-of-the-art metro, international airports, premium healthcare, and top-tier international schools.</p>
            </div>
            <div className="bg-primary/5 dark:bg-primary/20 p-6 rounded-xl border border-primary/20 dark:border-blue-900/50">
              <h3 className="text-xl font-bold mb-2 text-slate-900 dark:text-zinc-100">Global Connectivity</h3>
              <p className="text-sm text-gray-700 dark:text-zinc-300">Strategically located between East and West, with a third of the world's population within a 4-hour flight.</p>
            </div>
          </div>
          <p className="text-xs text-gray-500 dark:text-zinc-500 text-center max-w-3xl mx-auto">
            Investment involves risk. Past performance is not indicative of future results. Always verify current regulations and seek professional advice.
          </p>
        </div>
      </section>

      {/* Broker Partner Callout Section */}
      <section className="bg-primary/5 dark:bg-primary/10 py-12 px-6">
        <div className="max-w-6xl mx-auto bg-white dark:bg-zinc-900 p-8 rounded-2xl border border-gray-200 dark:border-zinc-800 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#c5a059] mb-1.5 flex items-center gap-1.5">
              <i className="fas fa-handshake"></i>
              <span>For Real Estate Professionals</span>
            </p>
            <h3 className="text-xl font-black text-[#0f2042] dark:text-zinc-100">
              Are you a RERA-licensed Dubai Broker or Agency?
            </h3>
            <p className="text-sm text-gray-600 dark:text-zinc-400 mt-1 max-w-2xl">
              Join our Founding RERA Partner Network to receive pre-qualified buyer inquiries from India, UK, and worldwide. 100% free registration with zero upfront fees — 25% co-brokerage referral only upon closing.
            </p>
          </div>
          <Link 
            href="/dubai-property/partners"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#0f2042] hover:bg-[#1a3360] text-white font-black text-xs whitespace-nowrap transition shadow-md shrink-0 border border-[#c5a059]/40 hover:border-[#c5a059]"
          >
            <span>Partner Portal</span>
            <i className="fas fa-arrow-right text-xs text-[#c5a059]"></i>
          </Link>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="bg-gray-50 dark:bg-zinc-900 py-16 px-6">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12 text-slate-900 dark:text-zinc-100">Frequently Asked Questions</h2>
          <div className="space-y-6">
            {faqs.map((faq, index) => (
              <div key={index} className="bg-white dark:bg-zinc-950 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-800">
                <h3 className="text-lg font-bold mb-2 text-slate-900 dark:text-zinc-100">{faq.question}</h3>
                <p className="text-gray-700 dark:text-zinc-300">{faq.answer}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
