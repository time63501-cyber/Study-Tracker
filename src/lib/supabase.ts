import { createClient, SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_CONFIG_KEY = 'study_tracker_supabase_config';
const LEGACY_URL_KEY = 'supabase_url';
const LEGACY_ANON_KEY = 'supabase_anon_key';

// Cache client instance
let supabaseInstance: SupabaseClient | null = null;

function normalizeSupabaseUrl(value: string): string {
  return (value || '').trim().replace(/\/+$/, '');
}

function normalizeSupabaseAnonKey(value: string): string {
  return (value || '').trim();
}

function readStoredSupabaseConfig(): { url: string; anonKey: string } | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const storedConfig = window.localStorage.getItem(SUPABASE_CONFIG_KEY);
  if (storedConfig) {
    try {
      const parsed = JSON.parse(storedConfig) as { url?: string; anonKey?: string };
      if (parsed?.url && parsed?.anonKey) {
        return {
          url: normalizeSupabaseUrl(parsed.url),
          anonKey: normalizeSupabaseAnonKey(parsed.anonKey),
        };
      }
    } catch {
      window.localStorage.removeItem(SUPABASE_CONFIG_KEY);
    }
  }

  const legacyUrl = window.localStorage.getItem(LEGACY_URL_KEY);
  const legacyAnonKey = window.localStorage.getItem(LEGACY_ANON_KEY);
  if (legacyUrl || legacyAnonKey) {
    return {
      url: normalizeSupabaseUrl(legacyUrl || ''),
      anonKey: normalizeSupabaseAnonKey(legacyAnonKey || ''),
    };
  }

  return null;
}

export function getSupabaseKeys(): { url: string; anonKey: string; isConfigured: boolean } {
  // Try environment variables first
  const metaEnv = (import.meta as any).env || {};
  let url = normalizeSupabaseUrl((metaEnv.VITE_SUPABASE_URL as string) || '');
  let anonKey = normalizeSupabaseAnonKey((metaEnv.VITE_SUPABASE_ANON_KEY as string) || '');

  // Try saved browser config if env vars are not set or are placeholder values
  if (!url || url.includes('YOUR_') || !anonKey || anonKey.includes('YOUR_')) {
    const savedConfig = readStoredSupabaseConfig();
    if (savedConfig) {
      url = savedConfig.url;
      anonKey = savedConfig.anonKey;
    }
  }

  const isConfigured = Boolean(url && anonKey && !url.includes('YOUR_') && !anonKey.includes('YOUR_'));
  if (typeof window !== 'undefined') {
    console.debug('[supabase] keys loaded', { url: isConfigured ? url.replace(/https?:\/\//, '') : url, hasKey: !!anonKey, isConfigured });
  }
  return { url, anonKey, isConfigured };
}

export function getSupabaseClient(): SupabaseClient | null {
  const { url, anonKey, isConfigured } = getSupabaseKeys();

  if (!isConfigured) {
    if (typeof window !== 'undefined') console.warn('[supabase] not configured - using local cache only');
    return null;
  }

  try {
    if (!supabaseInstance) {
      supabaseInstance = createClient(url, anonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
        }
      });
      if (typeof window !== 'undefined') console.debug('[supabase] client initialized');
    }
    return supabaseInstance;
  } catch (error) {
    console.error('Failed to initialize Supabase client:', error);
    return null;
  }
}

export function saveSupabaseKeys(url: string, anonKey: string) {
  if (typeof window === 'undefined') {
    return;
  }

  const normalizedUrl = normalizeSupabaseUrl(url);
  const normalizedAnonKey = normalizeSupabaseAnonKey(anonKey);

  if (!normalizedUrl || !normalizedAnonKey) {
    return;
  }

  const config = { url: normalizedUrl, anonKey: normalizedAnonKey };
  window.localStorage.setItem(SUPABASE_CONFIG_KEY, JSON.stringify(config));
  window.localStorage.setItem(LEGACY_URL_KEY, normalizedUrl);
  window.localStorage.setItem(LEGACY_ANON_KEY, normalizedAnonKey);
  supabaseInstance = null;
}

export function clearSupabaseKeys() {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.removeItem(SUPABASE_CONFIG_KEY);
  window.localStorage.removeItem(LEGACY_URL_KEY);
  window.localStorage.removeItem(LEGACY_ANON_KEY);
  supabaseInstance = null;
}
