import { patchJson } from './http.js';

export async function updateDiscordProfile(config, payload) {
  const { appId, userId, botToken, identityId, apiVersion } = config.discord;
  const url = `https://discord.com/api/${apiVersion}/applications/${appId}/users/${userId}/identities/${identityId}/profile`;

  return patchJson(url, payload, {
    headers: {
      Authorization: `Bot ${botToken}`,
      'User-Agent': 'DiscordBot (https://github.com/discord/discord-api-docs, 1.0.0)'
    }
  });
}
