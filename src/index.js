import { config, validateConfig } from './config.js';
import { fetchRaiderProfile } from './raiderio.js';
import { fetchBlizzardProfile } from './blizzard.js';
import { buildDiscordPayload, buildWidgetData, getRaidProgressionEntries } from './format.js';
import { updateDiscordProfile } from './discordProfile.js';

async function main() {
  validateConfig();

  console.log(`Fetching ${config.wow.character}-${config.wow.realm} (${config.wow.region})...`);

  const [raiderProfile, blizzardProfile] = await Promise.all([
    fetchRaiderProfile(config.wow),
    fetchBlizzardProfile(config)
  ]);

  if (blizzardProfile.warning) {
    console.warn(blizzardProfile.warning);
  }

  const widget = buildWidgetData({ raiderProfile, blizzardProfile, config });
  const payload = buildDiscordPayload(widget);

  console.log('Widget data:');
  console.log(JSON.stringify(widget, null, 2));

  if (config.dryRun) {
    const raidEntries = getRaidProgressionEntries(raiderProfile);
    console.log('Raider.IO raid_progression entries:');
    if (raidEntries.length === 0) {
      console.log('No raid_progression entries returned by Raider.IO.');
    } else {
      for (const entry of raidEntries) {
        console.log(`- ${entry.slug}: ${entry.name} => ${entry.summary}`);
      }
    }

    if (blizzardProfile.statistics) {
      console.log('Blizzard statistics keys:');
      console.log(Object.keys(blizzardProfile.statistics).join(', '));
    }

    console.log('DRY_RUN=true, Discord PATCH skipped. Payload:');
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  await updateDiscordProfile(config, payload);
  console.log('Discord profile widget updated.');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
