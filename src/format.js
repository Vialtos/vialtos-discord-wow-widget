function roundNumber(value, decimals = 0) {
  if (value == null || value === '') return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Number(n.toFixed(decimals));
}

function formatInteger(value) {
  const n = roundNumber(value, 0);
  if (n == null) return null;
  return new Intl.NumberFormat('en-US').format(n);
}

function formatCompactNumber(value) {
  const n = roundNumber(value, 0);
  if (n == null) return null;
  if (Math.abs(n) >= 1000) {
    const compact = roundNumber(n / 1000, 1);
    return `${compact}k`;
  }
  return String(n);
}

function textPercent(value, decimals = 1) {
  const n = roundNumber(value, decimals);
  if (n == null) return 'N/A';
  return `${n}%`;
}

function statValue(stat) {
  if (stat == null || stat === '') return null;
  if (typeof stat === 'number') return stat;
  if (typeof stat.value === 'number') return stat.value;
  if (typeof stat.rating_bonus === 'number') return stat.rating_bonus;
  if (typeof stat.display_value === 'number') return stat.display_value;
  if (typeof stat.percentage === 'number') return stat.percentage;
  return null;
}

function statRating(stat) {
  if (stat == null || stat === '') return null;
  if (typeof stat.rating === 'number') return stat.rating;
  if (typeof stat.effective_rating === 'number') return stat.effective_rating;
  if (typeof stat.raw_rating === 'number') return stat.raw_rating;
  if (typeof stat.base === 'number') return stat.base;
  return null;
}

function firstStat(statistics, keys) {
  for (const key of keys) {
    const raw = statistics?.[key];
    const value = statValue(raw);
    const rating = statRating(raw);
    if (value != null || rating != null) return { value, rating, key, raw };
  }
  return { value: null, rating: null, key: null, raw: null };
}

function statPercentWithRating(stat) {
  const percent = textPercent(stat.value);
  const rating = formatCompactNumber(stat.rating);
  if (percent === 'N/A') return rating ? rating : 'N/A';
  return rating ? `${percent} ${rating}` : percent;
}

function firstMainStat(statistics) {
  const candidates = [
    { key: 'strength', label: 'Str' },
    { key: 'agility', label: 'Agi' },
    { key: 'intellect', label: 'Int' }
  ];

  let best = null;
  for (const candidate of candidates) {
    const raw = statistics?.[candidate.key];
    const value = statValue(raw) ?? statRating(raw);
    if (value == null) continue;

    if (!best || value > best.value) {
      best = { ...candidate, value };
    }
  }

  if (!best) return { label: 'Main', value: null, text: 'N/A' };
  return {
    label: best.label,
    value: roundNumber(best.value, 0),
    text: `${best.label} ${formatCompactNumber(best.value)}`
  };
}

function findMediaUrl(media, keys) {
  const assets = media?.assets || [];
  for (const key of keys) {
    const match = assets.find((asset) => asset?.key === key && asset?.value);
    if (match?.value) return match.value;
  }
  return null;
}

function getMythicPlusScore(profile) {
  const bySeason = profile?.mythic_plus_scores_by_season || [];
  const current = bySeason.find((season) => season?.season === 'current') || bySeason[0];
  return roundNumber(current?.scores?.all ?? profile?.mythic_plus_score, 0) ?? 0;
}

function titleFromSlug(slug) {
  return String(slug || '')
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function shortenRaidName(name, slug) {
  const knownSlugs = {
    'midnight-season-1': 'MS1',
    'manaforge-omega': 'MO',
    'liberation-of-undermine': 'LoU',
    'nerubar-palace': 'NP',
    'amirdrassil-the-dreams-hope': 'ADH',
    'aberrus-the-shadowed-crucible': 'ASC',
    'vault-of-the-incarnates': 'VotI'
  };

  if (knownSlugs[slug]) return knownSlugs[slug];

  const source = String(name || titleFromSlug(slug));
  const cleaned = source
    .replace(/[,']/g, '')
    .replace(/\bthe\b/gi, '')
    .replace(/\bof\b/gi, '')
    .replace(/\band\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  return cleaned
    .split(' ')
    .filter(Boolean)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}

function normalizeRaidSummary(summary) {
  return String(summary || '').replace(/\s+/g, ' ').replace(/\s+([MNH])\b/g, '$1').trim();
}

export function getRaidProgressionEntries(profile) {
  const progression = profile?.raid_progression || {};

  return Object.entries(progression)
    .map(([slug, entry]) => ({
      slug,
      name: entry?.name || entry?.raid?.name || titleFromSlug(slug),
      summary: normalizeRaidSummary(entry?.summary),
      rawSummary: entry?.summary || '',
      totalBosses: entry?.total_bosses ?? entry?.totalBosses ?? null,
      normalBossesKilled: entry?.normal_bosses_killed ?? null,
      heroicBossesKilled: entry?.heroic_bosses_killed ?? null,
      mythicBossesKilled: entry?.mythic_bosses_killed ?? null
    }))
    .filter((entry) => entry.summary && entry.summary !== 'N/A');
}

function getSelectedRaidProgressionEntries(profile, raidConfig) {
  const entries = getRaidProgressionEntries(profile);
  if (entries.length === 0) return [];

  if (raidConfig?.raidSlug) {
    const match = entries.find((entry) => entry.slug === raidConfig.raidSlug);
    return match ? [match] : entries;
  }

  const wantedSlugs = raidConfig?.raidSlugs || [];
  if (wantedSlugs.length === 0) return entries;

  const selectedEntries = wantedSlugs
    .map((slug) => entries.find((entry) => entry.slug === slug))
    .filter(Boolean);

  return selectedEntries.length > 0 ? selectedEntries : entries;
}

function getRaidProgress(profile, raidConfig) {
  if (raidConfig?.raidProgressOverride) {
    return raidConfig.raidProgressOverride;
  }

  const selectedEntries = getSelectedRaidProgressionEntries(profile, raidConfig);
  if (selectedEntries.length === 0) return 'N/A';

  return selectedEntries
    .map((entry) => `${shortenRaidName(entry.name, entry.slug)} ${entry.summary}`)
    .join(' | ');
}

function parseMythicSummary(summary) {
  const match = String(summary || '').match(/(\d+)\s*\/\s*(\d+)\s*M/i);
  if (!match) return null;

  const killed = Number(match[1]);
  const total = Number(match[2]);
  if (!Number.isFinite(killed) || !Number.isFinite(total)) return null;
  return { killed, total };
}

function getRaidProgressTotal(profile, raidConfig) {
  const selectedEntries = getSelectedRaidProgressionEntries(profile, raidConfig);
  const totals = selectedEntries
    .map((entry) => parseMythicSummary(entry.summary))
    .filter(Boolean);

  if (totals.length === 0) {
    const overrideParts = String(raidConfig?.raidProgressOverride || '')
      .split(/\s*[|•]\s*/g)
      .map(parseMythicSummary)
      .filter(Boolean);

    if (overrideParts.length === 0) return 'N/A';

    const killed = overrideParts.reduce((sum, item) => sum + item.killed, 0);
    const total = overrideParts.reduce((sum, item) => sum + item.total, 0);
    return `${killed}/${total}M`;
  }

  const killed = totals.reduce((sum, item) => sum + item.killed, 0);
  const total = totals.reduce((sum, item) => sum + item.total, 0);
  return `${killed}/${total}M`;
}

function getIlvl(raiderProfile, blizzardSummary) {
  return roundNumber(
    raiderProfile?.gear?.item_level_equipped ??
    raiderProfile?.gear?.item_level ??
    blizzardSummary?.equipped_item_level ??
    blizzardSummary?.average_item_level,
    0
  ) ?? 0;
}

function getSpec(blizzardSummary, raiderProfile) {
  const spec = blizzardSummary?.active_spec?.name || raiderProfile?.active_spec_name || '';
  const klass = blizzardSummary?.character_class?.name || raiderProfile?.class || '';
  return [spec, klass].filter(Boolean).join(' ') || 'Warrior';
}

function getGuild(blizzardSummary, raiderProfile) {
  const fromBlizzard = blizzardSummary?.guild?.name;
  const fromRaider = typeof raiderProfile?.guild === 'string'
    ? raiderProfile.guild
    : raiderProfile?.guild?.name;

  return fromBlizzard || fromRaider || '';
}

function getStats(statistics) {
  const crit = firstStat(statistics, [
    'melee_crit',
    'ranged_crit',
    'spell_crit',
    'attack_crit',
    'crit',
    'critical_strike',
    'critical_strike_chance'
  ]);

  const haste = firstStat(statistics, [
    'haste',
    'melee_haste',
    'ranged_haste',
    'spell_haste'
  ]);

  const mastery = firstStat(statistics, [
    'mastery',
    'mastery_rating'
  ]);

  const versatility = firstStat(statistics, [
    'versatility_damage_done_bonus',
    'versatility_healing_done_bonus',
    'versatility',
    'versatility_rating'
  ]);

  const mainStat = firstMainStat(statistics);

  return {
    crit: statPercentWithRating(crit),
    haste: statPercentWithRating(haste),
    mastery: statPercentWithRating(mastery),
    versatility: statPercentWithRating(versatility),
    critPercent: textPercent(crit.value),
    hastePercent: textPercent(haste.value),
    masteryPercent: textPercent(mastery.value),
    versatilityPercent: textPercent(versatility.value),
    critRating: formatInteger(crit.rating) || 'N/A',
    hasteRating: formatInteger(haste.rating) || 'N/A',
    masteryRating: formatInteger(mastery.rating) || 'N/A',
    versatilityRating: formatInteger(versatility.rating) || 'N/A',
    mainStat: mainStat.text,
    mainStatLabel: mainStat.label,
    mainStatValue: mainStat.value ?? 0
  };
}

function getPvpScore(config, fallbackMainStat) {
  const override = config?.wow?.pvpScoreOverride;
  if (override) return override;
  return fallbackMainStat || 'N/A';
}

export function buildWidgetData({ raiderProfile, blizzardProfile, config }) {
  const summary = blizzardProfile?.summary || null;
  const statistics = blizzardProfile?.statistics || null;
  const media = blizzardProfile?.media || null;

  const name = summary?.name || raiderProfile?.name || config.wow.character;
  const guild = getGuild(summary, raiderProfile);
  const displayName = guild ? `${name} <${guild}>` : name;
  const miniDisplayName = name;
  const realm = summary?.realm?.name || raiderProfile?.realm || config.wow.realm;
  const spec = getSpec(summary, raiderProfile);
  const ilvl = getIlvl(raiderProfile, summary);
  const mplus = getMythicPlusScore(raiderProfile);
  const raid = getRaidProgress(raiderProfile, config.wow);
  const stats = getStats(statistics);
  const topSummary = `${ilvl} • ${mplus} M+`;
  const statsLine1 = `Crit ${stats.crit} • Haste ${stats.haste}`;
  const statsLine2 = `Mastery ${stats.mastery} • Vers ${stats.versatility}`;
  const hasteMastery = `${stats.haste} / ${stats.mastery}`;
  const critVers = `${stats.crit} / ${stats.versatility}`;
  const raidShort = raid.replace(/\s*\|\s*/g, ' • ');
  const raidTotal = getRaidProgressTotal(raiderProfile, config.wow);
  const miniSummary = `${mplus} M+ • ${raidTotal}`;
  const pvpScore = getPvpScore(config, stats.mainStat);
  // Wowhead profiler uses Blizzard's rendered character images.
  // Use the Armory profile render for the main widget and keep a close crop for mini profile.
  const image =
    findMediaUrl(media, ['main', 'main-raw', 'inset', 'avatar']) ||
    raiderProfile?.thumbnail_url ||
    '';
  const miniImage =
    findMediaUrl(media, ['inset', 'avatar', 'main', 'main-raw']) ||
    raiderProfile?.thumbnail_url ||
    image ||
    '';

  const profileUrl = raiderProfile?.profile_url || `https://worldofwarcraft.blizzard.com/en-gb/character/${config.wow.region}/${config.wow.realm}/${config.wow.character}`;

  return {
    name,
    displayName,
    miniDisplayName,
    guild,
    realm,
    spec,
    ilvl,
    mplus,
    raid,
    stats,
    topSummary,
    statsLine1,
    statsLine2,
    hasteMastery,
    critVers,
    raidShort,
    raidTotal,
    miniSummary,
    pvpScore,
    mainStat: stats.mainStat,
    mainStatLabel: stats.mainStatLabel,
    mainStatValue: stats.mainStatValue,
    image,
    miniImage,
    profileUrl,
    lastUpdate: new Date().toISOString()
  };
}

export function buildDiscordPayload(widget) {
  // Discord currently rejects profile payloads with more than 30 dynamic fields.
  // Keep this list focused on the fields actually used by the widget layout.
  const dynamic = [
    { type: 1, name: 'display_name', value: widget.displayName },
    { type: 1, name: 'mini_display_name', value: widget.miniDisplayName },
    { type: 1, name: 'guild', value: widget.guild || 'No guild' },
    { type: 1, name: 'server', value: `${widget.realm} EU` },
    { type: 1, name: 'spec', value: widget.spec },
    { type: 1, name: 'top_summary', value: widget.topSummary },
    { type: 1, name: 'mini_summary', value: widget.miniSummary },

    { type: 2, name: 'mythic_plus_score', value: widget.mplus },
    { type: 1, name: 'mythic_plus_score_text', value: `${widget.mplus} M+` },
    { type: 1, name: 'mythic_plus_text', value: `${widget.mplus} M+` },
    { type: 1, name: 'raid_progress', value: widget.raid },
    { type: 1, name: 'raid_short', value: widget.raidShort },
    { type: 2, name: 'item_level', value: widget.ilvl },
    { type: 1, name: 'item_level_text', value: `${widget.ilvl}` },
    { type: 1, name: 'ilvl', value: `${widget.ilvl}` },

    { type: 1, name: 'pvp_score', value: widget.pvpScore },
    { type: 1, name: 'main_stat', value: widget.mainStat },

    { type: 1, name: 'crit', value: widget.stats.crit },
    { type: 1, name: 'haste', value: widget.stats.haste },
    { type: 1, name: 'mastery', value: widget.stats.mastery },
    { type: 1, name: 'versatility', value: widget.stats.versatility },
    { type: 1, name: 'haste_mastery', value: widget.hasteMastery },
    { type: 1, name: 'crit_vers', value: widget.critVers },
    { type: 1, name: 'stats_line_1', value: widget.statsLine1 },
    { type: 1, name: 'stats_line_2', value: widget.statsLine2 },

    { type: 1, name: 'profile_url', value: widget.profileUrl },
    { type: 1, name: 'last_update', value: widget.lastUpdate }
  ];

  if (widget.image) {
    dynamic.push({ type: 3, name: 'character_image', value: { url: widget.image } });
  }

  if (widget.miniImage) {
    dynamic.push({ type: 3, name: 'mini_profile_image', value: { url: widget.miniImage } });
  }

  return {
    username: widget.displayName,
    data: {
      dynamic
    }
  };
}
