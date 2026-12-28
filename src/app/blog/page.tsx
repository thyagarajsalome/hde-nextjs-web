import Link from 'next/link';
import { headers } from 'next/headers';
import { Metadata } from 'next';
import { getAllPosts } from '@/lib/mdx';
import BlogListClient from './BlogListClient';

export async function generateMetadata(): Promise<Metadata> {
  const headerList = await headers();
  const host = headerList.get('host')?.toLowerCase() || '';
  const isUS = host.startsWith('us.') || host.includes('us.localhost');
  const isDubai = host.startsWith('dubai.') || host.includes('dubai.localhost');

  if (isUS) {
    return {
      title: 'USA Home Remodeling, Real Estate & Construction Guides | HDE',
      description: 'Expert US guides on rent vs. buy math, barndominium costs, kitchen & bathroom remodels, roofing, pools, and flooring budgets for 2026.',
      alternates: {
        canonical: 'https://us.homedesignenglish.com/blog',
      },
      openGraph: {
        title: 'USA Home Remodeling, Real Estate & Construction Guides | HDE',
        description: 'Expert US guides on rent vs. buy math, barndominium costs, kitchen & bathroom remodels, roofing, pools, and flooring budgets for 2026.',
        url: 'https://us.homedesignenglish.com/blog',
        type: 'website',
      },
    };
  }

  if (isDubai) {
    return {
      title: 'Dubai Property Investment & RERA Guides (2026) | HDE',
      description: 'Practical guides on DLD 4% closing fees, AED 2M Golden Visa eligibility, off-plan vs. ready property, rental yields, and expat mortgages in Dubai.',
      alternates: {
        canonical: 'https://dubai.homedesignenglish.com/blog',
      },
      openGraph: {
        title: 'Dubai Property Investment & RERA Guides (2026) | HDE',
        description: 'Practical guides on DLD 4% closing fees, AED 2M Golden Visa eligibility, off-plan vs. ready property, rental yields, and expat mortgages in Dubai.',
        url: 'https://dubai.homedesignenglish.com/blog',
        type: 'website',
      },
    };
  }

  return {
    title: 'Construction, Interior & Real Estate Guides | HDE',
    description: 'Expert guides on house construction costs, modular kitchens, home loan EMI calculations, and property planning in India.',
    alternates: {
      canonical: 'https://www.homedesignenglish.com/blog',
    },
    openGraph: {
      title: 'Construction, Interior & Real Estate Guides | HDE',
      description: 'Expert guides on house construction costs, modular kitchens, home loan EMI calculations, and property planning in India.',
      url: 'https://www.homedesignenglish.com/blog',
      type: 'website',
    },
  };
}

export default async function BlogIndex() {
  const headerList = await headers();
  const host = headerList.get('host')?.toLowerCase() || '';
  const isUS = host.startsWith('us.') || host.includes('us.localhost');
  const isDubai = host.startsWith('dubai.') || host.includes('dubai.localhost');
  const activeRegion: 'IN' | 'US' | 'AE' = isUS ? 'US' : isDubai ? 'AE' : 'IN';
  const posts = getAllPosts();

  return (
    <div className="bg-[#f8fafc] min-h-screen pb-20">
      {/* Hero Header */}
      <div className="bg-white border-b border-gray-200/80 pt-12 pb-14 shadow-2xs">
        <div className="container mx-auto px-4 max-w-6xl text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-[#4165af] text-xs font-bold uppercase tracking-wider border border-blue-100">
            <i className="fas fa-book-open"></i>
            <span>
              {isUS
                ? 'USA Homeowner Hub • 2026 Guides'
                : isDubai
                ? 'Dubai Investor Hub • 2026 Guides'
                : 'Knowledge Hub • 2026 Guides'}
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 tracking-tight">
            {isUS
              ? 'USA Remodeling, Build & Real Estate Guides'
              : isDubai
              ? 'Dubai Property & Investment Guides'
              : 'Construction, Interior & Real Estate Guides'}
          </h1>

          <p className="text-slate-600 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
            {isUS
              ? 'Data-backed breakdowns for US homeowners: rent vs. buy break-even math, barndominium costs, kitchen/bath remodels, roofing, pools, and flooring budgets.'
              : isDubai
              ? 'Clear breakdowns of DLD transfer fees, Golden Visa rules, net rental yield comparisons, mortgage LTV caps, and off-plan payment plans.'
              : 'Data-backed breakdowns, city-wise material rates, loan strategies, and practical building advice to help you build or buy your dream home with zero guesswork.'}
          </p>

          {/* Quick Tool Navigation Chips (Strictly Region-Matched) */}
          <div className="pt-3 flex items-center justify-center gap-2.5 flex-wrap text-xs font-bold">
            {isUS ? (
              <>
                <Link
                  href="/real-estate"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition no-underline border border-slate-200"
                >
                  <i className="fas fa-calculator text-[#4165af]"></i>
                  <span>All USA Calculators</span>
                </Link>
                <Link
                  href="/flooring-visualizer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition no-underline border border-slate-200"
                >
                  <i className="fas fa-layer-group text-amber-600"></i>
                  <span>Flooring Visualizer</span>
                </Link>
                <Link
                  href="/real-estate/texas"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition no-underline border border-slate-200"
                >
                  <i className="fas fa-map-marker-alt text-emerald-600"></i>
                  <span>Texas Hub</span>
                </Link>
                <Link
                  href="/?calc=usa-rent-vs-buy#tools"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition no-underline border border-slate-200"
                >
                  <i className="fas fa-scale-balanced text-indigo-600"></i>
                  <span>Rent vs. Buy</span>
                </Link>
              </>
            ) : isDubai ? (
              <>
                <Link
                  href="/dubai-property/calculator"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition no-underline border border-slate-200"
                >
                  <i className="fas fa-calculator text-[#4165af]"></i>
                  <span>Buying &amp; Yield Calculator</span>
                </Link>
                <Link
                  href="/dubai-property"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition no-underline border border-slate-200"
                >
                  <i className="fas fa-building text-amber-600"></i>
                  <span>Dubai Communities</span>
                </Link>
                <Link
                  href="/dubai-property/partners"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition no-underline border border-slate-200"
                >
                  <i className="fas fa-handshake text-emerald-600"></i>
                  <span>Partner Brokers</span>
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition no-underline border border-slate-200"
                >
                  <i className="fas fa-trowel-bricks text-[#4165af]"></i>
                  <span>Construction Calculator</span>
                </Link>
                <Link
                  href="/?calc=india-emi#tools"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition no-underline border border-slate-200"
                >
                  <i className="fas fa-calculator text-emerald-600"></i>
                  <span>Home Loan EMI</span>
                </Link>
                <Link
                  href="/bangalore/referrals"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition no-underline border border-slate-200"
                >
                  <i className="fas fa-handshake text-amber-600"></i>
                  <span>Bangalore Referrals</span>
                </Link>
                <Link
                  href="/plans"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition no-underline border border-slate-200"
                >
                  <i className="fas fa-compass-drafting text-indigo-600"></i>
                  <span>Floor Plans</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main Blog Content */}
      <div className="container mx-auto px-4 max-w-6xl mt-10">
        <BlogListClient
          posts={posts}
          initialRegion={activeRegion}
          lockRegion={isUS || isDubai}
        />
      </div>
    </div>
  );
}
