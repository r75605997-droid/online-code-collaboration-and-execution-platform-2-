import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load from root .env first, then server/.env if present
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const isVercel = Boolean(process.env.VERCEL);

const supabaseKey = (
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  ''
).trim();

const missing = [];
if (!process.env.SUPABASE_URL || !process.env.SUPABASE_URL.trim()) {
  missing.push('SUPABASE_URL');
}
if (!supabaseKey) {
  missing.push('SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY)');
}
if (!process.env.JWT_SECRET || !process.env.JWT_SECRET.trim()) {
  missing.push('JWT_SECRET');
}

let configError = null;
if (missing.length > 0) {
  configError =
    `Missing required environment variable(s): ${missing.join(', ')}. ` +
    'Please configure them in .env (local) or Vercel Project Settings -> Environment Variables.';
  console.error(`\n[CodeSync Config Error] ${configError}\n`);
  if (!isVercel) {
    process.exit(1);
  }
} else if (process.env.JWT_SECRET.trim().length < 16) {
  configError = 'JWT_SECRET must be at least 16 characters long for security.';
  console.error(`\n[CodeSync Config Error] ${configError}\n`);
  if (!isVercel) {
    process.exit(1);
  }
}

export const env = {
  isVercel,
  configError,
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production' || isVercel,
  supabaseUrl: (process.env.SUPABASE_URL || '').trim().replace(/\/$/, ''),
  supabaseServiceRoleKey: supabaseKey,
  jwtSecret: (process.env.JWT_SECRET || '').trim(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, ''),
  pistonApiUrl: (process.env.PISTON_API_URL || 'https://emkc.org/api/v2/piston/execute').trim(),
  pistonApiKey: (process.env.PISTON_API_KEY || '').trim(),
  executionFallbackProvider: (process.env.EXECUTION_FALLBACK_PROVIDER || 'auto').trim().toLowerCase(),
  judge0ApiUrl: (process.env.JUDGE0_API_URL || 'https://ce.judge0.com').replace(/\/$/, ''),
  wandboxApiUrl: (process.env.WANDBOX_API_URL || 'https://wandbox.org/api/compile.json').trim(),
  executionTimeoutMs: Number(process.env.EXECUTION_TIMEOUT_MS) || 25000,
};
