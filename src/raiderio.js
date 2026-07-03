import { getJson } from './http.js';

export async function fetchRaiderProfile({ region, realm, character }) {
  const params = new URLSearchParams({
    region,
    realm,
    name: character,
    fields: 'mythic_plus_scores_by_season:current,raid_progression,gear,guild'
  });

  return getJson(`https://raider.io/api/v1/characters/profile?${params}`);
}
