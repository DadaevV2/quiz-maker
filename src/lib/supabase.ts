import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// Временный debug — увидим в консоли браузера, дошли ли значения
console.log("[Supabase] URL:", supabaseUrl);
console.log("[Supabase] Key length:", supabaseAnonKey?.length);

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
  global: {
    headers: {
      "Accept-Encoding": "identity",
    },
  },
});
