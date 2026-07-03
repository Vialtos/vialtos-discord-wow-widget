import fs from 'node:fs';
import path from 'node:path';

loadDotEnv();

function loadDotEnv() {
  const file = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(file)) return;

  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const index = trimmed.indexOf('=');
    if (index === -1) continue;

    const key = trimmed.slice(0, index).trim();
    let value = trimmed.slice(index + 1).trim();

    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }

    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

function boolEnv(name, fallback = false) {
  const value = process.env[name];
  if (value == null || value === '') return fallback;
  return ['1', 'true', 'yes', 'y', 'on'].includes(value.toLowerCase());
}

function cleanSlug(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/'/g, '')
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '-');
}

function cleanSlugList(value) {
  return String(value || '')
    .split(',')
    .map((slug) => cleanSlug(slug))
    .filter(Boolean);
}

const cliDryRun = process.argv.includes('--dry-run');

export const config = {
  wow: {
    region: (process.env.WOW_REGION || 'eu').trim().toLowerCase(),
    realm: cleanSlug(process.env.WOW_REALM || 'ravencrest'),
    character: (process.env.WOW_CHARACTER || 'vialtos').trim().toLowerCase(),
    locale: process.env.WOW_LOCALE || 'en_GB',
    raidSlug: cleanSlug(process.env.RAID_SLUG || ''),
    raidSlugs: cleanSlugList(process.env.RAID_SLUGS || ''),
    raidProgressOverride: (process.env.RAID_PROGRESS_OVERRIDE || '').trim(),
    pvpScoreOverride: (process.env.PVP_SCORE_OVERRIDE || '').trim()
  },
  discord: {
    appId: process.env.DISCORD_APP_ID || '',
    userId: process.env.DISCORD_USER_ID || '',
    botToken: process.env.DISCORD_BOT_TOKEN || '',
    identityId: process.env.DISCORD_IDENTITY_ID || '0',
    apiVersion: process.env.DISCORD_API_VERSION || 'v9'
  },
  blizzard: {
    clientId: process.env.BLIZZARD_CLIENT_ID || '',
    clientSecret: process.env.BLIZZARD_CLIENT_SECRET || ''
  },
  dryRun: cliDryRun || boolEnv('DRY_RUN', false)
};

export function validateConfig() {
  const missing = [];

  if (!config.wow.region) missing.push('WOW_REGION');
  if (!config.wow.realm) missing.push('WOW_REALM');
  if (!config.wow.character) missing.push('WOW_CHARACTER');

  if (!config.dryRun) {
    if (!config.discord.appId) missing.push('DISCORD_APP_ID');
    if (!config.discord.userId) missing.push('DISCORD_USER_ID');
    if (!config.discord.botToken) missing.push('DISCORD_BOT_TOKEN');
  }

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}
