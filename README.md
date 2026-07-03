# Vialtos Discord WoW Widget Updater

Hourly updater for a Discord Profile Widget showing your World of Warcraft character data.

Default character:

```txt
Vialtos - Ravencrest EU
```

It pulls:

- Raider.IO: Mythic+ score, raid progression, guild, gear/item level
- Blizzard API: character image/render, secondary stats, spec/class
- Discord Profile Widget: updates dynamic user data through the profile widget endpoint

Important: Discord profile widgets are still experimental. Discord's public FAQ says widgets are desktop/browser only and Game Stats are available only for selected games/users. The custom profile widget flow uses the newer widgets v2/Social SDK setup, so it can change or break if Discord changes the experiment/API.

## Widget fields to create in Discord

In the Discord widget editor, create User Data fields with these Data Field names:

```txt
display_name        text
guild               text
server              text
spec                text
item_level          number
item_level_text     text
ilvl                text
mythic_plus_score   number
raid_progress       text
crit                text
haste               text
mastery             text
versatility         text
character_image     image
mini_profile_image  image
profile_url         text
last_update         text
main_stat           text
pvp_score           text
```

Suggested layout:

```txt
Vialtos <Milk>
Fury Warrior - Ravencrest EU

M+ 3245
Raid 6/8M
ilvl 712

Crit 18% | Haste 24%
Mastery 39% | Vers 7%
```

## Recommended compact grid

For the current compact 6-slot grid, use short labels:

```txt
M+      mythic_plus_score   number
Raid    raid_short          text
ilvl    item_level_text     text
Main    pvp_score           text
Haste   haste               text
Mast    mastery             text
```

Secondary stats are formatted compactly, for example `25% 12.3k`, so both percentage and rating fit inside the Discord grid.

`pvp_score` now falls back to your main stat automatically if `PVP_SCORE_OVERRIDE` is empty. If you want a real manual PvP value, set `PVP_SCORE_OVERRIDE` in `.env`.

For the full widget hero image, use `character_image`. It prefers Blizzard's `main-raw/main` render so the whole character is visible. For Mini Profile hero image, use `mini_profile_image`. It prefers Blizzard's `avatar/inset` close-up so the mini card stays readable.

## Local setup

Install Node.js 20+.

```bash
npm install
cp .env.example .env
```

Fill `.env`:

```env
DISCORD_APP_ID=your_discord_application_id
DISCORD_USER_ID=your_discord_user_id
DISCORD_BOT_TOKEN=your_discord_bot_token
BLIZZARD_CLIENT_ID=your_blizzard_client_id
BLIZZARD_CLIENT_SECRET=your_blizzard_client_secret
```

Test without sending anything to Discord:

```bash
npm run dry-run
```

This works on Windows too, because it passes `--dry-run` to Node instead of relying on Unix-style env vars.

Send update to Discord:

```bash
npm run update
```

## GitHub Actions hourly auto-update

Push this folder to a private GitHub repo, then add these repository secrets:

```txt
DISCORD_APP_ID
DISCORD_USER_ID
DISCORD_BOT_TOKEN
DISCORD_IDENTITY_ID
BLIZZARD_CLIENT_ID
BLIZZARD_CLIENT_SECRET
RAID_SLUG
```

`DISCORD_IDENTITY_ID` can be `0`.

`RAID_SLUG` is optional. Leave empty unless Raider.IO returns the wrong raid. Examples can look like `manaforge-omega`, `liberation-of-undermine`, etc. The exact slug depends on Raider.IO's current raid data.

The workflow runs:

```cron
0 * * * *
```

That means roughly once per hour. GitHub schedule jobs can be delayed sometimes, so it is not guaranteed to run exactly at the minute.

## Discord setup notes

For the widget to work, your Discord app needs access to the Social SDK / widgets flow. The tutorial flow uses OAuth scopes like:

```txt
openid
sdk.social_layer
```

For personal use, after you authorize your app, the updater PATCHes:

```txt
/applications/{appId}/users/{userId}/identities/0/profile
```

with dynamic fields like:

```json
{
  "username": "Vialtos <Milk>",
  "data": {
    "dynamic": [
      { "type": 1, "name": "display_name", "value": "Vialtos <Milk>" },
      { "type": 1, "name": "guild", "value": "Milk" },
      { "type": 2, "name": "mythic_plus_score", "value": 3245 },
      { "type": 3, "name": "character_image", "value": { "url": "https://..." } }
    ]
  }
}
```

Types:

```txt
1 = text/string
2 = number
3 = image URL
```

## Blizzard setup

Create a Blizzard API client here:

```txt
https://develop.battle.net/access/clients
```

The script uses client credentials and the retail profile namespace:

```txt
profile-eu
```

Character profile data is not always instant. It usually updates after logging out of the character, and Raider.IO also updates periodically.

## Files

```txt
src/index.js             main updater
src/raiderio.js          Raider.IO API fetch
src/blizzard.js          Blizzard OAuth + profile/media/statistics fetch
src/format.js            converts API data into widget fields
src/discordProfile.js    Discord PATCH request
.github/workflows        hourly GitHub Actions updater
```


## Raid progress debug / custom order

`npm run dry-run` prints every raid entry returned by Raider.IO:

```txt
Raider.IO raid_progression entries:
- some-raid-slug: Some Raid => 8/9M
```

If only two raids show there, then Raider.IO only returned two raids for the character profile request. The widget cannot auto-update missing raids unless they are returned by the API.

To force order for raids that Raider.IO does return:

```env
RAID_SLUGS=first-raid-slug,second-raid-slug,third-raid-slug
```

To hardcode the raid progress text:

```env
RAID_PROGRESS_OVERRIDE=S 1/1M | TM1 8/9M | Other 8/8M | Other 8/8M
```

Hardcoded text will not auto-update raid progress.


## Extra widget fields

The updater also sends these optional fields:

```txt
main_stat
main_stat_label
main_stat_value
crit_percent
crit_rating
haste_percent
haste_rating
mastery_percent
mastery_rating
versatility_percent
versatility_rating
```

The normal stat fields now include both percent and rating when Blizzard API returns both values, for example `25% (12345)`.

For manual PvP score, add this to `.env`:

```env
PVP_SCORE_OVERRIDE=2400
```

If it is empty, `pvp_score` will be `N/A`.


## Notes for v1.0.2

Discord rejects profile payloads with more than 30 dynamic fields. This version only sends the fields used by the widget layout.

Recommended grid:

- M+ Score -> `mythic_plus_score_text` (full text, for example `3981 M+`)
- Raid -> `raid_short`
- ilvl -> `item_level_text`
- Main -> `pvp_score` or `main_stat`
- Haste -> `haste`
- Mast -> `mastery`

If stat rating is not returned by Blizzard, the field will only show the percentage.


## Image fields

Use these image fields depending on the widget area:

```txt
Full widget / Widget Preview / main Hero Image -> character_image
Mini Profile Hero Image                      -> mini_profile_image
```

`character_image` uses Blizzard's full-body render first (`main-raw` / `main`). `mini_profile_image` keeps the closer avatar/inset style for the mini profile.


## Mini Profile compact text

For the Mini Profile stat text, use this user data field:

```txt
mini_summary
```

It shows the Mythic+ score without the `M+` suffix and combines all returned raid progress entries into one Mythic progress value, for example:

```txt
3981 • 9/10M
```

The full raid list is still available as `raid_progress` / `raid_short`. For the main Stats Grid, use `mythic_plus_score_text` so it shows the full score with the `M+` suffix, while Mini Profile stays compact through `mini_summary`.


## Latest layout notes

- `display_name` is now only the character name, without guild, so the mini profile does not get clipped.
- For the stats grid M+ slot use `Presentation Type: Text` with `Data Field: mythic_plus_score_text` to show the full value like `3981 M+`.
- For the mini profile stat use `mini_summary`, which shows a compact value like `3981 • 9/10M`.
