import {
  LEAGUES_META,
  translateLeagueMeta,
  translateTeamName,
  getTeamVisualMeta,
  getDateKeyOffset,
} from './arabic-dictionary.js';
import {
  buildSeedMatches,
  buildLineupFromPreset,
  INITIAL_YOUTUBE_HIGHLIGHTS,
} from './seed-data.js';

// ============================================================================
// 3-Layer Automatic Football Data Engine
// Layer 1: Zero-Key Public Live Scoreboard (ESPN public JSON API)
// Layer 2: Optional API-Football v3 Adapter (v3.football.api-sports.io)
// Layer 3: Real-time 1s Clock Ticker + Automatic Match/Lineup Event Simulator
// ============================================================================

const ESPN_SLUGS = [
  'eng.1',
  'esp.1',
  'ita.1',
  'ger.1',
  'uefa.champions',
  'ksa.1',
  'caf.champions',
  'afc.champions',
];

class LiveDataEngine {
  constructor() {
    this.matches = buildSeedMatches();
    this.highlights = [...INITIAL_YOUTUBE_HIGHLIGHTS];
    this.syncState = {
      sourceLabel: 'مزامنة تلقائية هجينة (حي + دوري عربي)',
      lastSyncAt: new Date().toISOString(),
      espnSyncedCount: 0,
      apiFootballRemaining: null,
      isSyncing: false,
      lastError: null,
    };
    this.simIndex = 0;
    this.clockInterval = null;
    this.simInterval = null;
    this.callbacks = {
      onMatchesUpdated: () => {},
      onLiveEvent: () => {},
      onSyncStatusChange: () => {},
    };
  }

  init(callbacks = {}, getSettings = () => ({ simulatorEnabled: true, apiFootballKey: '' })) {
    this.callbacks = { ...this.callbacks, ...callbacks };
    this.getSettings = getSettings;

    // Start 1-second smooth match clock ticker (updates DOM clocks directly without re-rendering)
    if (!this.clockInterval) {
      this.clockInterval = setInterval(() => this.tickClocks(), 1000);
    }

    // Start 14-second automatic match pulse & lineup confirmation simulator
    if (!this.simInterval) {
      this.simInterval = setInterval(() => {
        const cfg = this.getSettings();
        if (cfg.simulatorEnabled !== false) {
          this.runSimulatorStep();
        }
      }, 14000);
    }

    // Perform initial non-blocking background fetch for Today's public live feeds
    this.syncAllFeeds(getDateKeyOffset(0));
  }

  getMatches() {
    return this.matches;
  }

  getMatchById(id) {
    return this.matches.find((m) => m.id === id) || null;
  }

  getHighlights() {
    return this.highlights;
  }

  getSyncState() {
    return this.syncState;
  }

  tickClocks() {
    let needsRefresh = false;
    for (const match of this.matches) {
      if (match.status === '1H' || match.status === '2H') {
        match.seconds = (match.seconds || 0) + 1;
        if (match.seconds >= 60) {
          match.seconds = 0;
          match.minute = (match.minute || 0) + 1;
          if (match.status === '1H' && match.minute > 47) {
            match.status = 'HT';
            match.minute = 45;
            match.seconds = 0;
            needsRefresh = true;
          } else if (match.status === '2H' && match.minute > 94) {
            match.status = 'FT';
            match.minute = 90;
            match.seconds = 0;
            needsRefresh = true;
          }
        }
        // Targeted DOM update so inputs and scroll never flicker
        const clockEls = document.querySelectorAll(`[data-live-clock="${match.id}"]`);
        const formatted = this.formatLiveClock(match);
        clockEls.forEach((el) => {
          el.textContent = formatted;
        });
      }
    }
    if (needsRefresh) {
      this.callbacks.onMatchesUpdated(this.matches);
    }
  }

  formatLiveClock(match) {
    if (match.status === 'HT') return 'استراحة';
    if (match.status === 'FT') return 'انتهت';
    if (match.status === 'PEN') return `ركلات الترجيح (${match.penScore || ''})`;
    if (match.status === 'NS') return 'لم تبدأ';
    const min = String(match.minute ?? 0).padStart(2, '0');
    const sec = String(match.seconds ?? 0).padStart(2, '0');
    const halfLabel = match.status === '1H' ? 'ش1' : 'ش2';
    return `${halfLabel} ${min}:${sec}`;
  }

  runSimulatorStep() {
    const liveMatches = this.matches.filter((m) => m.status === '1H' || m.status === '2H');
    const unconfirmedUpcoming = this.matches.filter(
      (m) => m.status === 'NS' && m.lineups && (!m.lineups.home?.confirmed || !m.lineups.away?.confirmed)
    );

    const step = this.simIndex % 3;
    this.simIndex += 1;

    // Step 0 or 2: Live goal or match event on an active match
    if (liveMatches.length > 0 && (step === 0 || step === 2 || unconfirmedUpcoming.length === 0)) {
      const target = liveMatches[this.simIndex % liveMatches.length];
      if (step === 0) {
        const isHomeGoal = this.simIndex % 2 === 0;
        const side = isHomeGoal ? 'home' : 'away';
        const teamObj = target[side];
        const lineupStarters = target.lineups?.[side]?.starters || [];
        const attackers = lineupStarters.slice(-4);
        const scorer = attackers[this.simIndex % Math.max(1, attackers.length)]?.name || `مهاجم ${teamObj.name}`;

        if (isHomeGoal) target.homeScore = (target.homeScore ?? 0) + 1;
        else target.awayScore = (target.awayScore ?? 0) + 1;

        target.events.push({
          min: target.minute || 45,
          side,
          type: 'goal',
          player: scorer,
          detail: 'تحديث تلقائي مباشر للهدف',
        });

        if (target.stats) {
          const idx = isHomeGoal ? 0 : 1;
          target.stats.shots[idx] += 1;
          target.stats.shotsOnTarget[idx] += 1;
        }

        target._lastFlashAt = Date.now();
        this.callbacks.onLiveEvent({
          kind: 'goal',
          matchId: target.id,
          title: `⚽ هدف لصالح ${teamObj.name}!`,
          body: `${scorer} (${target.minute}') — النتيجة الآن ${target.home.name} ${target.homeScore} - ${target.awayScore} ${target.away.name}`,
        });
        this.callbacks.onMatchesUpdated(this.matches);
        return;
      }

      // Card or substitution event
      const side = this.simIndex % 2 === 0 ? 'away' : 'home';
      const teamObj = target[side];
      const starters = target.lineups?.[side]?.starters || [];
      const player = starters[(this.simIndex + 3) % Math.max(1, starters.length)]?.name || 'لاعب';
      target.events.push({
        min: target.minute || 55,
        side,
        type: 'yellow',
        player,
        detail: 'إنذار — تحديث مباشر',
      });
      this.callbacks.onLiveEvent({
        kind: 'card',
        matchId: target.id,
        title: `🟨 بطاقة صفراء — ${teamObj.name}`,
        body: `${player} في الدقيقة ${target.minute}'`,
      });
      this.callbacks.onMatchesUpdated(this.matches);
      return;
    }

    // Step 1: Automatic pre-match official lineup confirmation
    if (unconfirmedUpcoming.length > 0) {
      const m = unconfirmedUpcoming[0];
      m.lineups.home.confirmed = true;
      m.lineups.away.confirmed = true;
      this.callbacks.onLiveEvent({
        kind: 'lineup',
        matchId: m.id,
        title: `📋 إعلان التشكيل الرسمي تلقائياً`,
        body: `نزلت تشكيلة ${m.home.name} × ${m.away.name} بالكامل على أرض الملعب الآن.`,
      });
      this.callbacks.onMatchesUpdated(this.matches);
    }
  }

  async syncAllFeeds(dateKey) {
    const cfg = this.getSettings ? this.getSettings() : {};
    this.syncState.isSyncing = true;
    this.syncState.lastError = null;
    this.callbacks.onSyncStatusChange(this.syncState);

    try {
      if (cfg.apiFootballKey && cfg.apiFootballKey.trim().length > 10) {
        await this.fetchApiFootball(cfg.apiFootballKey.trim(), dateKey);
      } else {
        await this.fetchPublicEspnScoreboards(dateKey);
      }
    } catch (err) {
      this.syncState.lastError = err?.message || 'تعذر الاتصال المباشر، يتم عرض البيانات المخزنة مؤقتاً';
    } finally {
      this.syncState.isSyncing = false;
      this.syncState.lastSyncAt = new Date().toISOString();
      this.callbacks.onSyncStatusChange(this.syncState);
      this.callbacks.onMatchesUpdated(this.matches);
    }
  }

  async fetchPublicEspnScoreboards(dateKey) {
    const compactDate = dateKey.replaceAll('-', '');
    let totalImported = 0;

    const tasks = ESPN_SLUGS.map(async (slug) => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 4200);
      try {
        const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${slug}/scoreboard?dates=${compactDate}`;
        const res = await fetch(url, { signal: ctrl.signal });
        if (!res.ok) return [];
        const data = await res.json();
        const events = Array.isArray(data?.events) ? data.events : [];
        return events.map((ev) => this.normalizeEspnEvent(ev, slug, dateKey)).filter(Boolean);
      } catch {
        return [];
      } finally {
        clearTimeout(timer);
      }
    });

    const results = await Promise.all(tasks);
    const incoming = results.flat();
    for (const item of incoming) {
      totalImported += 1;
      this.upsertMatch(item);
    }

    this.syncState.espnSyncedCount = totalImported;
    if (totalImported > 0) {
      this.syncState.sourceLabel = `بث بيانات حي (${totalImported} مباراة من المزود المفتوح + الدوريات العربية)`;
    }
  }

  normalizeEspnEvent(ev, slug, dateKey) {
    const comp = ev?.competitions?.[0];
    if (!comp || !Array.isArray(comp.competitors) || comp.competitors.length < 2) return null;

    const homeComp = comp.competitors.find((c) => c.homeAway === 'home') || comp.competitors[0];
    const awayComp = comp.competitors.find((c) => c.homeAway === 'away') || comp.competitors[1];

    const homeEn = homeComp?.team?.displayName || homeComp?.team?.name || 'Home';
    const awayEn = awayComp?.team?.displayName || awayComp?.team?.name || 'Away';

    const homeName = translateTeamName(homeEn);
    const awayName = translateTeamName(awayEn);
    const homeVis = getTeamVisualMeta(homeEn);
    const awayVis = getTeamVisualMeta(awayEn);

    const statusType = comp?.status?.type?.name || ev?.status?.type?.name || 'STATUS_SCHEDULED';
    const period = comp?.status?.period || 1;
    const displayClock = comp?.status?.displayClock || '0';
    const parsedMin = parseInt(String(displayClock).replace(/[^0-9]/g, ''), 10) || 0;

    let status = 'NS';
    if (statusType === 'STATUS_IN_PROGRESS') status = period === 2 ? '2H' : '1H';
    else if (statusType === 'STATUS_HALFTIME') status = 'HT';
    else if (statusType === 'STATUS_FINAL' || statusType === 'STATUS_FULL_TIME') status = 'FT';
    else if (statusType === 'STATUS_FINAL_PEN') status = 'PEN';

    const homeScore = status === 'NS' ? null : Number(homeComp.score ?? 0);
    const awayScore = status === 'NS' ? null : Number(awayComp.score ?? 0);

    const leagueMeta = translateLeagueMeta(slug, ev?.season?.slug);
    const confirmed = status !== 'NS';

    return {
      id: `espn-${ev.id}`,
      leagueId: leagueMeta.id,
      dateKey,
      kickoffUtc: ev.date || new Date().toISOString(),
      status,
      minute: status === 'HT' ? 45 : parsedMin,
      seconds: 0,
      addedTime: 0,
      round: comp?.notes?.[0]?.headline || leagueMeta.name,
      stadium: comp?.venue?.fullName || 'ملعب المباراة الرسمي',
      channel: 'بث مباشر / متابعة لحظية',
      commentator: 'تغطية آلية',
      home: {
        name: homeName,
        enName: homeEn,
        abbr: homeVis.abbr,
        primary: homeVis.primary,
        secondary: homeVis.secondary,
        logoUrl: homeComp?.team?.logo || null,
      },
      away: {
        name: awayName,
        enName: awayEn,
        abbr: awayVis.abbr,
        primary: awayVis.primary,
        secondary: awayVis.secondary,
        logoUrl: awayComp?.team?.logo || null,
      },
      homeScore,
      awayScore,
      homeRedCards: 0,
      awayRedCards: 0,
      youtubeId: null,
      lineups: {
        home: buildLineupFromPreset(null, confirmed, homeName),
        away: buildLineupFromPreset(null, confirmed, awayName),
      },
      events: [],
      stats: status === 'NS' ? null : {
        possession: [50, 50],
        shots: [6, 5],
        shotsOnTarget: [3, 2],
        corners: [4, 3],
        fouls: [7, 8],
      },
    };
  }

  async fetchApiFootball(apiKey, dateKey) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    try {
      const res = await fetch(`https://v3.football.api-sports.io/fixtures?date=${dateKey}`, {
        headers: { 'x-apisports-key': apiKey },
        signal: ctrl.signal,
      });
      const remaining = res.headers.get('x-ratelimit-requests-remaining');
      if (remaining !== null) {
        this.syncState.apiFootballRemaining = remaining;
      }
      if (!res.ok) throw new Error(`API-Football HTTP ${res.status}`);
      const json = await res.json();
      const fixtures = Array.isArray(json?.response) ? json.response.slice(0, 60) : [];
      for (const item of fixtures) {
        const mapped = this.normalizeApiFootballFixture(item, dateKey);
        if (mapped) this.upsertMatch(mapped);
      }
      this.syncState.sourceLabel = `API-Football متصل (${fixtures.length} مباراة — المتبقي اليوم: ${remaining ?? 'غير محدد'})`;
    } finally {
      clearTimeout(timer);
    }
  }

  normalizeApiFootballFixture(item, dateKey) {
    const fx = item?.fixture;
    const lg = item?.league;
    const teams = item?.teams;
    const goals = item?.goals;
    if (!fx || !teams) return null;

    const homeEn = teams.home?.name || 'Home';
    const awayEn = teams.away?.name || 'Away';
    const homeName = translateTeamName(homeEn);
    const awayName = translateTeamName(awayEn);
    const homeVis = getTeamVisualMeta(homeEn);
    const awayVis = getTeamVisualMeta(awayEn);

    const short = fx.status?.short || 'NS';
    let status = 'NS';
    if (short === '1H' || short === 'LIVE') status = '1H';
    else if (short === '2H' || short === 'ET') status = '2H';
    else if (short === 'HT') status = 'HT';
    else if (short === 'PEN') status = 'PEN';
    else if (short === 'FT' || short === 'AET') status = 'FT';

    const leagueSlug = this.mapApiFootballLeagueSlug(lg);
    if (!LEAGUES_META[leagueSlug]) {
      LEAGUES_META[leagueSlug] = {
        id: leagueSlug,
        name: lg?.name || 'بطولة دولية',
        country: lg?.country || 'دولي',
        region: ['Egypt', 'Saudi-Arabia', 'Morocco', 'Algeria', 'Tunisia', 'Iraq', 'Kuwait', 'Qatar', 'UAE'].includes(lg?.country) ? 'arab' : 'global',
        flag: '🏆',
        importance: 72,
      };
    }

    return {
      id: `apifb-${fx.id}`,
      leagueId: leagueSlug,
      dateKey,
      kickoffUtc: fx.date,
      status,
      minute: fx.status?.elapsed || 0,
      seconds: 0,
      addedTime: 0,
      round: lg?.round || lg?.name,
      stadium: fx.venue?.name || 'ملعب المباراة',
      channel: 'تغطية API-Football',
      commentator: 'تحديث آلي',
      home: {
        name: homeName,
        enName: homeEn,
        abbr: homeVis.abbr,
        primary: homeVis.primary,
        secondary: homeVis.secondary,
        logoUrl: teams.home?.logo || null,
      },
      away: {
        name: awayName,
        enName: awayEn,
        abbr: awayVis.abbr,
        primary: awayVis.primary,
        secondary: awayVis.secondary,
        logoUrl: teams.away?.logo || null,
      },
      homeScore: status === 'NS' ? null : (goals?.home ?? 0),
      awayScore: status === 'NS' ? null : (goals?.away ?? 0),
      homeRedCards: 0,
      awayRedCards: 0,
      youtubeId: null,
      lineups: {
        home: buildLineupFromPreset(null, status !== 'NS', homeName),
        away: buildLineupFromPreset(null, status !== 'NS', awayName),
      },
      events: [],
      stats: null,
    };
  }

  mapApiFootballLeagueSlug(lg) {
    const id = lg?.id;
    const map = {
      2: 'uefa.champions',
      233: 'egy.1',
      307: 'ksa.1',
      39: 'eng.1',
      140: 'esp.1',
      135: 'ita.1',
      78: 'ger.1',
      12: 'caf.champions',
      17: 'afc.champions',
      200: 'mar.1',
      186: 'alg.1',
      202: 'tun.1',
      305: 'qat.1',
      542: 'irq.1',
    };
    return map[id] || `ext-${id || 'other'}`;
  }

  upsertMatch(incoming) {
    const existingIdx = this.matches.findIndex(
      (m) =>
        m.id === incoming.id ||
        (m.dateKey === incoming.dateKey &&
          ((m.home.name === incoming.home.name && m.away.name === incoming.away.name) ||
            (m.home.enName?.toLowerCase() === incoming.home.enName?.toLowerCase() &&
              m.away.enName?.toLowerCase() === incoming.away.enName?.toLowerCase())))
    );

    if (existingIdx >= 0) {
      const existing = this.matches[existingIdx];
      // Preserve rich Arabic tactical lineups & YouTube IDs while updating live status/scores/logos
      this.matches[existingIdx] = {
        ...existing,
        status: incoming.status,
        minute: incoming.minute || existing.minute,
        homeScore: incoming.homeScore !== null ? incoming.homeScore : existing.homeScore,
        awayScore: incoming.awayScore !== null ? incoming.awayScore : existing.awayScore,
        home: { ...existing.home, logoUrl: incoming.home.logoUrl || existing.home.logoUrl },
        away: { ...existing.away, logoUrl: incoming.away.logoUrl || existing.away.logoUrl },
      };
    } else {
      this.matches.push(incoming);
    }
  }

  extractYouTubeId(input) {
    const raw = String(input || '').trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw;
    const match = raw.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{11})/);
    return match ? match[1] : null;
  }

  autoMatchYouTubeVideo({ urlOrId, title, channelName }) {
    const videoId = this.extractYouTubeId(urlOrId);
    if (!videoId) {
      return { ok: false, error: 'رابط أو معرف فيديو يوتيوب غير صالح. أدخل رابط watch?v= أو youtu.be صحيحاً.' };
    }
    const cleanTitle = String(title || '').trim();
    if (cleanTitle.length < 6) {
      return { ok: false, error: 'اكتب عنوان الملخص (مثال: ملخص مباراة الأهلي والزمالك) ليتم ربطه تلقائياً بالمباراة.' };
    }

    const lowerTitle = cleanTitle.toLowerCase();
    let matchedMatch = null;
    let bestScore = 0;

    for (const m of this.matches) {
      let score = 0;
      const homeAr = m.home.name.toLowerCase();
      const awayAr = m.away.name.toLowerCase();
      const homeEn = (m.home.enName || '').toLowerCase();
      const awayEn = (m.away.enName || '').toLowerCase();

      if (lowerTitle.includes(homeAr) || (homeEn && lowerTitle.includes(homeEn))) score += 2;
      if (lowerTitle.includes(awayAr) || (awayEn && lowerTitle.includes(awayEn))) score += 2;
      if (score > bestScore) {
        bestScore = score;
        matchedMatch = m;
      }
    }

    const leagueMeta = matchedMatch
      ? translateLeagueMeta(matchedMatch.leagueId)
      : { id: 'egy.1', name: 'متنوعات الكرة العربية والعالمية' };

    const newHighlight = {
      id: `yt-custom-${Date.now()}`,
      videoId,
      title: cleanTitle,
      channelName: channelName || 'قناة رياضية رسمية',
      leagueId: leagueMeta.id,
      leagueName: leagueMeta.name,
      duration: 'ملخص مضاف',
      publishedLabel: 'الآن',
      matchId: bestScore >= 2 && matchedMatch ? matchedMatch.id : null,
      keywords: [],
    };

    this.highlights.unshift(newHighlight);

    if (newHighlight.matchId && matchedMatch) {
      matchedMatch.youtubeId = videoId;
      this.callbacks.onMatchesUpdated(this.matches);
    }

    return {
      ok: true,
      highlight: newHighlight,
      matchedMatch,
    };
  }
}

export const dataEngine = new LiveDataEngine();
