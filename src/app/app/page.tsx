import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function buildRedirectQuery(
  params: Record<string, string | string[] | undefined>,
  overrides: { region?: string; calc?: string }
): string {
  const qs = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (key === 'tab' || val === undefined) continue;
    if (Array.isArray(val)) {
      val.forEach((v) => qs.append(key, v));
    } else {
      qs.set(key, val);
    }
  }
  if (overrides.calc) qs.set('calc', overrides.calc);
  if (overrides.region) qs.set('region', overrides.region);
  return qs.toString();
}

export default async function MobileAppRoute({ searchParams }: PageProps) {
  const params = await searchParams;
  const headerList = await headers();
  const host = headerList.get('host')?.toLowerCase() || '';
  const isUS = host.startsWith('us.');
  const isDubai = host.startsWith('dubai.');

  const rawCalc = params?.calc ?? params?.tab;
  const requestedCalc = Array.isArray(rawCalc) ? rawCalc[0] : rawCalc;
  const rawRegion = params?.region;
  const explicitRegion = Array.isArray(rawRegion) ? rawRegion[0] : rawRegion;

  if (isUS) {
    const query = buildRedirectQuery(params, {
      region: 'US',
      calc: requestedCalc || 'usa-barndominium',
    });
    redirect(`/?${query}#tools`);
  }

  if (isDubai) {
    redirect('/dubai-property/calculator');
  }

  if (requestedCalc) {
    const targetRegion = explicitRegion || (requestedCalc.startsWith('usa-') ? 'US' : 'IN');
    const query = buildRedirectQuery(params, {
      region: targetRegion,
      calc: requestedCalc,
    });
    redirect(`/?${query}#tools`);
  }

  // Legacy /app URL without calculator query params redirects cleanly to the main web app
  redirect('/');
}
