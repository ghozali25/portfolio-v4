import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// All content (projects, certificates, clients, tech stack, education,
// experience, messages, analytics) must never come from a stale HTTP
// cache: force no-store on every Supabase request (REST + Storage).
const noStoreFetch = (input, init = {}) => fetch(input, { ...init, cache: 'no-store' });

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: { persistSession: false },
  global: { fetch: noStoreFetch },
});
