import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const envFile = path.join(root, '.env.local');
const env = { ...process.env };

if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/u)) {
    const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/u.exec(line);
    if (!match || match[1].startsWith('#') || env[match[1]] !== undefined) continue;
    env[match[1]] = match[2].replace(/^(['"])(.*)\1$/u, '$2');
  }
}

const required = [
  'VITE_SUPABASE_URL',
  'VITE_SUPABASE_PUBLISHABLE_KEY',
  'SUPABASE_URL',
  'SUPABASE_PUBLISHABLE_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'PAYSTACK_SECRET_KEY',
  'APP_BASE_URL',
];
const missing = required.filter((name) => !env[name]?.trim());

if (missing.length) {
  console.error(`Missing environment variables:\n- ${missing.join('\n- ')}`);
  console.error('\nCopy .env.example to .env.local, then fill the values locally. Do not commit secrets.');
  process.exit(1);
}

for (const name of ['VITE_SUPABASE_URL', 'SUPABASE_URL']) {
  try {
    const url = new URL(env[name]);
    if (url.protocol !== 'https:' || !url.hostname.includes('supabase')) {
      throw new Error('not a Supabase HTTPS URL');
    }
  } catch {
    console.error(`${name} must be a valid HTTPS Supabase project URL.`);
    process.exit(1);
  }
}

for (const name of ['VITE_SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_PUBLISHABLE_KEY']) {
  if (!/^eyJ|^sb_/u.test(env[name])) {
    console.error(`${name} does not look like a Supabase publishable key.`);
    process.exit(1);
  }
}

if (!/^sk_(test|live)_/u.test(env.PAYSTACK_SECRET_KEY)) {
  console.error('PAYSTACK_SECRET_KEY must be a Paystack test or live secret key.');
  process.exit(1);
}

try {
  const appUrl = new URL(env.APP_BASE_URL);
  if (appUrl.protocol !== 'https:' && appUrl.hostname !== 'localhost' && appUrl.hostname !== '127.0.0.1') {
    throw new Error('APP_BASE_URL must use HTTPS');
  }
} catch {
  console.error('APP_BASE_URL must be a valid public HTTPS URL or a loopback local URL.');
  process.exit(1);
}

console.log('Environment configuration is valid. Secret values were not printed.');
