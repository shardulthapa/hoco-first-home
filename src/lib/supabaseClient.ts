import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

function hasRealSupabaseCredentials(url: string, key: string): boolean {
  if (!url || !key) {
    return false;
  }
  if (
    url.includes('your-project-ref.supabase.co') ||
    key === 'your-supabase-anon-public-key'
  ) {
    return false;
  }
  return /^https?:\/\/.+/i.test(url);
}

export const isSupabaseConfigured: boolean = hasRealSupabaseCredentials(
  rawUrl,
  rawAnonKey
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'hoco_navigator_supabase_auth_v1',
      },
    })
  : null;
