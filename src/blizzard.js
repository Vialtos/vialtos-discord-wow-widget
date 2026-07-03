import { getJson, postForm } from './http.js';

export async function fetchBlizzardProfile(config) {
  const { region, realm, character, locale } = config.wow;
  const { clientId, clientSecret } = config.blizzard;

  if (!clientId || !clientSecret) {
    return {
      summary: null,
      statistics: null,
      media: null,
      warning: 'BLIZZARD_CLIENT_ID / BLIZZARD_CLIENT_SECRET not set. Skipping Blizzard API.'
    };
  }

  const token = await getBlizzardToken(region, clientId, clientSecret);
  const base = `https://${region}.api.blizzard.com/profile/wow/character/${realm}/${character}`;
  const query = new URLSearchParams({
    namespace: `profile-${region}`,
    locale
  });
  const headers = { Authorization: `Bearer ${token}` };

  const [summary, statistics, media] = await Promise.all([
    getJson(`${base}?${query}`, { headers }),
    getJson(`${base}/statistics?${query}`, { headers }),
    getJson(`${base}/character-media?${query}`, { headers })
  ]);

  return { summary, statistics, media, warning: null };
}

async function getBlizzardToken(region, clientId, clientSecret) {
  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const data = await postForm(`https://${region}.battle.net/oauth/token`, {
    grant_type: 'client_credentials'
  }, {
    headers: {
      Authorization: `Basic ${auth}`
    }
  });

  if (!data?.access_token) {
    throw new Error('Blizzard OAuth response did not include access_token.');
  }

  return data.access_token;
}
