// src/app/api/license/route.ts
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { supabase } from '@/config/supabaseClient';
import { DEFAULT_RELEASES, generateLicenseKey } from '@/services/licenseService';
import {
  recordTelemetryEvent,
  getTelemetryLogs,
  purgeTestTelemetryEvents,
} from '@/services/licenseTelemetryService';
import { isAdminEmail, verifyAdminRequest } from '@/lib/adminAuth';
import {
  checkLicenseRateLimit,
  isOversizedLicensePayload,
  sanitizeTelemetryField,
  verifyRsaLicenseKey,
} from '@/utils/licenseSecurity';
import {
  computeLicenseSummary,
  type LicenseDbSummary,
} from '@/utils/licenseTelemetryFilter';

function getServerLicenseSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && serviceKey) {
    return createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return supabase;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action');

  // Restricted Admin Telemetry Endpoint (requires authenticated admin Bearer token)
  if (action === 'telemetry') {
    const auth = await verifyAdminRequest(request);
    if (!auth.authorized) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    try {
      const data = await getTelemetryLogs(500);
      let licenseSummary: LicenseDbSummary | null = null;
      let licenseSummaryError: string | null = null;

      try {
        const hasServiceRole = Boolean(
          process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
        );
        if (!hasServiceRole) {
          licenseSummaryError = 'SUPABASE_SERVICE_ROLE_KEY is not configured';
        } else {
          const licenseClient = getServerLicenseSupabase();
          const { data: licenseRows, error: licenseErr } = await licenseClient
            .from('licenses')
            .select('customer_email,edition,plan_name,status,expires_at');

          if (licenseErr) {
            licenseSummaryError = licenseErr.message;
          } else {
            licenseSummary = computeLicenseSummary(
              licenseRows || [],
              ['thyagarajsalome@gmail.com', 'hdeadmin@gmail.com']
            );
          }
        }
      } catch (licErr: any) {
        licenseSummaryError = licErr?.message || 'Unable to query public.licenses';
      }

      return NextResponse.json({
        success: true,
        ...data,
        licenseSummary,
        licenseSummaryError,
      });
    } catch (err: any) {
      return NextResponse.json(
        { error: err.message || 'Failed to fetch telemetry' },
        { status: 500 }
      );
    }
  }

  // Fetch software release installers dynamically from public releases
  if (action === 'releases' || !action) {
    try {
      const ghRes = await fetch('https://api.github.com/repos/thyagarajsalome/HDE-Studio-Releases/releases/latest', {
        headers: { 'Accept': 'application/vnd.github.v3+json', 'User-Agent': 'HDE-Studio-Web' },
        next: { revalidate: 60 }
      });
      if (ghRes.ok) {
        const ghData = await ghRes.json();
        const tag = ghData.tag_name || 'v2.2.62';
        const assets: Array<{ name: string; size: number; browser_download_url: string }> = ghData.assets || [];

        const exeAsset = assets.find(a => a.name.toLowerCase().endsWith('.exe'));
        const winZipAsset = assets.find(a => a.name.toLowerCase().includes('windows') && a.name.toLowerCase().endsWith('.zip')) ||
                            assets.find(a => a.name.toLowerCase().endsWith('.jar'));
        const macAsset = assets.find(a => a.name.toLowerCase().endsWith('.dmg')) ||
                         assets.find(a => a.name.toLowerCase().includes('macos') && a.name.toLowerCase().endsWith('.zip'));
        const linuxAsset = assets.find(a => a.name.toLowerCase().includes('linux') && a.name.toLowerCase().endsWith('.zip')) ||
                           assets.find(a => a.name.toLowerCase().includes('linux') && a.name.toLowerCase().endsWith('.tar.gz'));

        const dynamicReleases = [
          {
            id: `win-exe-${tag}`,
            version: tag,
            platform: 'windows' as const,
            installer_type: 'exe' as const,
            title: `HDE Studio Windows Installer (Setup.exe)`,
            download_url: exeAsset ? exeAsset.browser_download_url : `https://pub-b20d9352722b43219ceb523a3a0c89d5.r2.dev/releases/latest/HDE-Studio-Setup-latest.exe`,
            file_size_mb: exeAsset ? parseFloat((exeAsset.size / (1024 * 1024)).toFixed(1)) : 37.3,
            release_notes: ghData.body || DEFAULT_RELEASES[0].release_notes,
            is_latest: true
          },
          {
            id: `win-zip-${tag}`,
            version: tag,
            platform: 'windows' as const,
            installer_type: 'zip' as const,
            title: `HDE Studio Windows Portable (.zip)`,
            download_url: winZipAsset ? winZipAsset.browser_download_url : `https://github.com/thyagarajsalome/HDE-Studio-Releases/releases/download/${tag}/HDE-Studio.jar`,
            file_size_mb: winZipAsset ? parseFloat((winZipAsset.size / (1024 * 1024)).toFixed(1)) : 8.5,
            release_notes: 'Standalone portable zero-installation archive for Windows 10/11 64-bit.',
            is_latest: false
          },
          {
            id: `linux-zip-${tag}`,
            version: tag,
            platform: 'linux' as const,
            installer_type: 'zip' as const,
            title: `HDE Studio Linux Portable (.zip)`,
            download_url: linuxAsset ? linuxAsset.browser_download_url : `https://github.com/thyagarajsalome/HDE-Studio-Releases/releases/download/${tag}/HDE-Studio-v${tag.replace('v','')}-Linux-Portable.zip`,
            file_size_mb: linuxAsset ? parseFloat((linuxAsset.size / (1024 * 1024)).toFixed(1)) : 8.4,
            release_notes: 'Cross-distro portable Linux bundle with hde-studio.sh launcher and desktop menu entry.',
            is_latest: true
          },
          {
            id: `mac-dmg-${tag}`,
            version: tag,
            platform: 'macos' as const,
            installer_type: (macAsset && macAsset.name.endsWith('.dmg')) ? ('dmg' as const) : ('zip' as const),
            title: `HDE Studio macOS (.dmg)`,
            download_url: macAsset ? macAsset.browser_download_url : `https://github.com/thyagarajsalome/HDE-Studio-Releases/releases/download/${tag}/HDE-Studio.dmg`,
            file_size_mb: macAsset ? parseFloat((macAsset.size / (1024 * 1024)).toFixed(1)) : 61.7,
            release_notes: 'Native macOS disk image application bundle for Apple Silicon and Intel Macs.',
            is_latest: true
          }
        ];

        return NextResponse.json(
          { success: true, releases: dynamicReleases },
          { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' } }
        );
      }
      return NextResponse.json({ success: true, releases: DEFAULT_RELEASES });
    } catch {
      return NextResponse.json({ success: true, releases: DEFAULT_RELEASES });
    }
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, email, license_key, edition, machine_id, app_version, os } = body;

    if (isOversizedLicensePayload({ email, license_key, machine_id })) {
      return NextResponse.json({ valid: false, message: 'Invalid input length.' }, { status: 400 });
    }

    const clientIp =
      request.headers.get('cf-connecting-ip') ||
      request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
      request.headers.get('x-real-ip') ||
      'Direct / Internal';

    // Direct Key Generation (Admin only)
    if (action === 'generate') {
      const auth = await verifyAdminRequest(request);
      if (!auth.authorized) {
        return NextResponse.json({ error: auth.error }, { status: auth.status });
      }
      const targetEdition = edition === 'USA' || edition === 'INDIA' ? edition : 'GLOBAL_PRO';
      const key = generateLicenseKey(targetEdition);
      return NextResponse.json({ success: true, license_key: key, edition: targetEdition });
    }

    // Purge automated test/simulator telemetry events only (Admin only)
    if (action === 'purge_test_telemetry') {
      const auth = await verifyAdminRequest(request);
      if (!auth.authorized) {
        return NextResponse.json({ error: auth.error }, { status: auth.status });
      }
      const result = await purgeTestTelemetryEvents();
      return NextResponse.json({ success: true, ...result });
    }

    // Apply anti-spam IP rate limit to unauthenticated desktop endpoints (skip for verified admins)
    const hasBearer = Boolean(request.headers.get('authorization')?.startsWith('Bearer '));
    const adminBypass = hasBearer ? (await verifyAdminRequest(request)).authorized : false;
    if (!adminBypass) {
      const rate = checkLicenseRateLimit(clientIp);
      if (!rate.allowed) {
        return NextResponse.json(
          { valid: false, message: 'Too many requests. Please wait before trying again.' },
          {
            status: 429,
            headers: { 'Retry-After': String(rate.retryAfterSeconds) },
          }
        );
      }
    }

    // Desktop App or Web App Activation & Verification
    if (action === 'verify' || action === 'activate') {
      if (!email || !license_key) {
        return NextResponse.json(
          { valid: false, message: 'Email and license key are required.' },
          { status: 400 }
        );
      }

      const rawKey = String(license_key).trim();
      const cleanKey = rawKey.toUpperCase();
      const cleanEmail = String(email).trim().toLowerCase();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return NextResponse.json(
          { valid: false, message: 'Please enter a valid customer email address.' },
          { status: 400 }
        );
      }

      // 1. Server-configured Master Developer Key (strictly bound to owner email via env secret)
      const configuredMasterKey = process.env.HDE_MASTER_LICENSE_KEY?.trim().toUpperCase();
      const isMasterEmail =
        isAdminEmail(cleanEmail) || cleanEmail === 'thyagarajsalome@gmail.com';
      const isMasterKey = Boolean(
        configuredMasterKey && isMasterEmail && cleanKey === configuredMasterKey
      );

      let isValid = false;
      let targetEdition = 'GLOBAL_PRO';
      let planName = 'All-Access Global Pro Edition (India + USA)';
      let rejectReason: string | null = null;

      // 2. Check against Supabase active licenses (Service Role direct query or SECURITY DEFINER RPC)
      try {
        const hasServiceRole = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
        if (hasServiceRole) {
          const licenseClient = getServerLicenseSupabase();
          const { data: dbLicense } = await licenseClient
            .from('licenses')
            .select('customer_email,edition,plan_name,expires_at')
            .eq('license_key', cleanKey)
            .eq('status', 'active')
            .maybeSingle();

          if (dbLicense) {
            const isExpired =
              dbLicense.expires_at && new Date(dbLicense.expires_at).getTime() < Date.now();
            if (isExpired) {
              isValid = false;
              rejectReason = 'This license has expired. Please renew at https://www.homedesignenglish.com/download';
            } else if (String(dbLicense.customer_email || '').trim().toLowerCase() === cleanEmail) {
              isValid = true;
              targetEdition = dbLicense.edition || 'GLOBAL_PRO';
              planName = dbLicense.plan_name || 'All-Access Global Pro Edition';
            } else {
              isValid = false;
              rejectReason = `This license key is registered to a different email (${String(dbLicense.customer_email || '').slice(0, 3)}***). Please enter the email address used when purchasing.`;
            }
          } else {
            rejectReason =
              'License key not found or expired. Please purchase an official license at https://www.homedesignenglish.com/download';
          }
        } else {
          const { data: rpcRows } = await supabase.rpc('verify_desktop_license', {
            p_license_key: cleanKey,
            p_email: cleanEmail,
          });
          const match = Array.isArray(rpcRows) ? rpcRows[0] : rpcRows;
          if (match?.found) {
            const isExpired =
              match.expires_at && new Date(match.expires_at).getTime() < Date.now();
            if (isExpired) {
              isValid = false;
              rejectReason = 'This license has expired. Please renew at https://www.homedesignenglish.com/download';
            } else if (match.email_matches) {
              isValid = true;
              targetEdition = match.edition || 'GLOBAL_PRO';
              planName = match.plan_name || 'All-Access Global Pro Edition';
            } else {
              isValid = false;
              rejectReason = `This license key is registered to a different email (${match.masked_email || '***'}). Please enter the email address used when purchasing.`;
            }
          } else {
            rejectReason =
              'License key not found or expired. Please purchase an official license at https://www.homedesignenglish.com/download';
          }
        }
      } catch (err: any) {
        console.warn('Supabase license lookup error:', err.message);
      }

      // 3. Master Developer Key or Cryptographically Signed RSA License Key Fallback
      if (!isValid) {
        if (isMasterKey) {
          isValid = true;
          rejectReason = null;
          targetEdition = 'GLOBAL_PRO';
          planName = 'All-Access Global Pro Edition (Creator Master)';
        } else if (rawKey.startsWith('HDE.')) {
          const verifiedRsa = await verifyRsaLicenseKey(
            rawKey,
            process.env.HDE_LICENSE_RSA_PUBLIC_KEY,
            cleanEmail
          );
          if (verifiedRsa) {
            isValid = true;
            rejectReason = null;
            targetEdition = 'GLOBAL_PRO';
            planName = 'RSA Verified Commercial License';
          } else {
            rejectReason = 'Invalid or unverified RSA license signature.';
          }
        }
      }

      // Record sanitized Telemetry Event (masked key, sanitized fields)
      await recordTelemetryEvent({
        email: cleanEmail,
        license_key: rawKey,
        machine_id: sanitizeTelemetryField(machine_id, 'UNKNOWN', 80),
        app_version: sanitizeTelemetryField(app_version, 'v2.2.3', 32),
        os: sanitizeTelemetryField(os, 'Windows / Unknown', 60),
        status: isValid ? 'SUCCESS' : 'FAILED',
        failure_reason: isValid ? null : rejectReason,
        plan: isValid ? planName : undefined,
        ip: clientIp,
      });

      if (!isValid) {
        return NextResponse.json({
          valid: false,
          message:
            rejectReason || 'Could not verify license. Please check your purchase confirmation.',
        });
      }

      return NextResponse.json({
        valid: true,
        edition: targetEdition,
        plan_name: planName,
        message: 'License verified successfully.',
      });
    }

    // Free 14-Day Evaluation Trial Registration & Telemetry
    if (action === 'trial_started') {
      const cleanMachineId = sanitizeTelemetryField(machine_id, '', 80);
      if (cleanMachineId.length < 4) {
        return NextResponse.json(
          { success: false, message: 'Valid machine_id is required.' },
          { status: 400 }
        );
      }

      const trialRecord = await recordTelemetryEvent({
        email: sanitizeTelemetryField(email, 'trial_user', 120),
        license_key: 'TRIAL-14-DAYS',
        machine_id: cleanMachineId,
        app_version: sanitizeTelemetryField(app_version, 'v2.2.6', 32),
        os: sanitizeTelemetryField(os, 'Windows / Unknown', 60),
        status: 'SUCCESS',
        failure_reason: null,
        plan: '14-Day Free Evaluation Trial',
        ip: clientIp,
      });

      return NextResponse.json({
        success: true,
        message: '14-Day Free Trial registered successfully.',
        trial_days: 14,
        event_id: trialRecord.id,
      });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
