import { isSupabaseConfigured, supabase } from './supabase';

export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
  role: string;
  loggedInAt: string;
}

const AUTH_SESSION_KEY = 'ibasi_auth_session_v1';

/**
 * Menghitung SHA-256 hex digest di browser (Web Crypto API).
 * Cocok 100% dengan hash di tabel public.app_users Supabase.
 */
export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function getSavedSession(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    if (!parsed?.id || !parsed?.username) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveSession(user: AuthUser): void {
  try {
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(user));
  } catch {
    // abaikan jika storage penuh
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(AUTH_SESSION_KEY);
  } catch {
    // abaikan
  }
}

export async function loginWithCredentials(
  username: string,
  password: string
): Promise<{ user?: AuthUser; error?: string }> {
  const cleanUser = username.trim();
  if (!cleanUser || !password) {
    return { error: 'Username dan password wajib diisi.' };
  }

  if (!isSupabaseConfigured || !supabase) {
    return {
      error:
        'Supabase belum terkonfigurasi. Pastikan VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY sudah diisi.',
    };
  }

  try {
    const passwordHash = await sha256Hex(password);
    const { data, error } = await supabase.rpc('verify_app_login', {
      p_username: cleanUser,
      p_password_hash: passwordHash,
    });

    if (error) {
      if (
        error.message.includes('verify_app_login') ||
        error.code === 'PGRST202'
      ) {
        return {
          error:
            'Tabel user belum dibuat di Supabase. Jalankan docs/supabase-auth.sql di Supabase SQL Editor.',
        };
      }
      return { error: `Gagal verifikasi login: ${error.message}` };
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (!row || !row.id) {
      return { error: 'Username atau password salah.' };
    }

    const sessionUser: AuthUser = {
      id: String(row.id),
      username: String(row.username),
      displayName: String(row.display_name || row.username),
      role: String(row.role || 'scorer'),
      loggedInAt: new Date().toISOString(),
    };

    saveSession(sessionUser);
    return { user: sessionUser };
  } catch (err) {
    return {
      error:
        err instanceof Error
          ? err.message
          : 'Terjadi kesalahan koneksi saat login.',
    };
  }
}
