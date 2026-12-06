import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load from root .env first, then server/.env if present
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const requiredVars = ['MONGODB_URI', 'JWT_SECRET'];
const missing = requiredVars.filter((key) => !process.env[key] || process.env[key].trim() === '');

if (missing.length > 0) {
  console.error(
    `\n[CodeSync Config Error] Missing required environment variable(s): ${missing.join(', ')}\n` +
      'Please copy .env.example to .env in the project root and configure the required values.\n'
  );
  process.exit(1);
}

if (process.env.JWT_SECRET.length < 16) {
  console.error(
    '\n[CodeSync Config Error] JWT_SECRET must be at least 16 characters long for security.\n'
  );
  process.exit(1);
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  mongodbUri: process.env.MONGODB_URI.trim(),
  jwtSecret: process.env.JWT_SECRET.trim(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, ''),
  pistonApiUrl: (process.env.PISTON_API_URL || 'https://emkc.org/api/v2/piston/execute').trim(),
  pistonApiKey: (process.env.PISTON_API_KEY || '').trim(),
  executionFallbackProvider: (process.env.EXECUTION_FALLBACK_PROVIDER || 'auto').trim().toLowerCase(),
  judge0ApiUrl: (process.env.JUDGE0_API_URL || 'https://ce.judge0.com').replace(/\/$/, ''),
  wandboxApiUrl: (process.env.WANDBOX_API_URL || 'https://wandbox.org/api/compile.json').trim(),
  executionTimeoutMs: Number(process.env.EXECUTION_TIMEOUT_MS) || 25000,
};
