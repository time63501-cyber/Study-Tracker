import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Cache client instance
let supabaseInstance: SupabaseClient | null = null;

export function getSupabaseKeys(): { url: string; anonKey: string; isConfigured: boolean } {
  // Try environment variables first
  const metaEnv = (import.meta as any).env || {};
  let url = (metaEnv.VITE_SUPABASE_URL as string) || '';
  let anonKey = (metaEnv.VITE_SUPABASE_ANON_KEY as string) || '';

  // Try local storage if environment variables are not set or are placeholder values
  if (!url || url.includes('YOUR_') || !anonKey || anonKey.includes('YOUR_')) {
    const savedUrl = localStorage.getItem('supabase_url');
    const savedKey = localStorage.getItem('supabase_anon_key');
    if (savedUrl && savedKey) {
      url = savedUrl;
      anonKey = savedKey;
    }
  }

  const isConfigured = !!url && !!anonKey && !url.includes('YOUR_') && !anonKey.includes('YOUR_');
  return { url, anonKey, isConfigured };
}

export function getSupabaseClient(): SupabaseClient | null {
  const { url, anonKey, isConfigured } = getSupabaseKeys();
  
  if (!isConfigured) {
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
    }
    return supabaseInstance;
  } catch (error) {
    console.error('Failed to initialize Supabase client:', error);
    return null;
  }
}

export function saveSupabaseKeys(url: string, anonKey: string) {
  if (url && anonKey) {
    localStorage.setItem('supabase_url', url);
    localStorage.setItem('supabase_anon_key', anonKey);
    // Reset instance to force re-creation with new keys
    supabaseInstance = null;
  }
}

export function clearSupabaseKeys() {
  localStorage.removeItem('supabase_url');
  localStorage.removeItem('supabase_anon_key');
  supabaseInstance = null;
}
