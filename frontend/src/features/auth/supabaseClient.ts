import { createClient, type SupabaseClient } from '@supabase/supabase-js';

interface RuntimeSupabaseOverride {
  url?: string;
  anonKey?: string;
}

function getSupabaseConfig(): { url: string; anonKey: string } {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';
  if (envUrl && envKey) {
    return { url: envUrl, anonKey: envKey };
  }

  if (typeof window !== 'undefined') {
    const override = (window as unknown as { __VEXORA_SUPABASE__?: RuntimeSupabaseOverride })
      .__VEXORA_SUPABASE__;
    if (override?.url && override?.anonKey) {
      return { url: override.url, anonKey: override.anonKey };
    }
  }

  return { url: '', anonKey: '' };
}

const { url: supabaseUrl, anonKey: supabaseAnonKey } = getSupabaseConfig();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
