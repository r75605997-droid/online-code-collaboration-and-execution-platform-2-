import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

export const supabase =
  env.supabaseUrl && env.supabaseServiceRoleKey
    ? createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      })
    : null;

export async function connectDB() {
  if (env.configError || !supabase) {
    throw new Error(env.configError || 'Supabase client is not configured');
  }
  const { error } = await supabase.from('users').select('id').limit(1);
  if (error) {
    console.error(`[Supabase] Connection check failed: ${error.message}`);
    console.error(
      '[Supabase] Verify SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env and ensure schema migrations are applied.'
    );
    throw new Error(`Supabase connection failed: ${error.message}`);
  }
  console.log(`[Supabase] Connected: ${env.supabaseUrl}`);
  return supabase;
}
