import { supabase } from '@/config/supabaseClient';

export const ADMIN_EMAIL = 'thyagaraja1983@gmail.com';

export function isAdminEmail(email?: string | null): boolean {
  return Boolean(email && email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase());
}

export async function verifyAdminRequest(request: Request): Promise<{
  authorized: boolean;
  email?: string;
  error?: string;
  status: number;
}> {
  const authHeader = request.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return {
      authorized: false,
      error: 'Unauthorized: Admin authentication required.',
      status: 401,
    };
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return {
      authorized: false,
      error: 'Unauthorized: Empty bearer token.',
      status: 401,
    };
  }

  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(token);

    if (error || !user || !isAdminEmail(user.email)) {
      return {
        authorized: false,
        error: `Forbidden: Restricted to administrator ${ADMIN_EMAIL}`,
        status: 403,
      };
    }

    return { authorized: true, email: user.email || ADMIN_EMAIL, status: 200 };
  } catch {
    return {
      authorized: false,
      error: 'Unauthorized: Token verification failed.',
      status: 401,
    };
  }
}
