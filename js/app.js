import {
  LEAGUES_META,
  TIMEZONES,
  translateLeagueMeta,
  renderTeamBadge,
  formatMatchTime,
  formatDateArabic,
  getTimezoneShortLabel,
  getDateKeyOffset,
  escapeHtml,
} from './arabic-dictionary.js';
import {
  CLUB_SQUADS,
  FORMATION_SLOTS,
  STANDINGS_DATA,
  WHITELISTED_CHANNELS,
} from './seed-data.js';
import { dataEngine } from './data-engine.js';
import { communityEngine } from './community-engine.js';

// ============================================================================
// Application State & Persisted User Preferences
// ============================================================================

const PREFS_KEY = 'ys_live_prefs_v1';

const defaultPrefs = {
  theme: 'dark',
  timezone: 'Africa/Cairo',
  use24h: false,
  alertsEnabled: false,
  simulatorEnabled: true,
  apiFootballKey: '',
  pinnedLeagues: ['egy.1', 'ksa.1'],
  hiddenLeagues: [],
  favoriteTeams: ['الأهلي', 'الهلال', 'ريال مدريد', 'ليفربول'],
};

function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) return { ...defaultPrefs, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return { ...defaultPrefs };
}

const state = {
  prefs: loadPrefs(),
  activeTab: 'matches',
  selectedDate: getDateKeyOffset(0),
  statusFilter: 'all', // all | live | upcoming | finished
  regionFilter: 'all', // all | arab | global
  sortBy: 'league', // league | time | importance | favorites
  searchQuery: '',
  highlightsLeagueFilter: 'all',
  communityTagFilter: 'الكل',
  standingsLeagueId: 'egy.1',
  openMatchId: null,
  openMatchTab: 'lineup',
  openRepliesForPost: {},
  builder: {
    clubKey: 'ahly',
    formation: '4-3-3',
    kitColor: '#c8102e',
    selectedIndex: 9,
    players: [],
  },
};

function savePrefs() {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(state.prefs));
  } catch {
    // ignore
  }
}

// Initialize builder squad
function initBuilderFromClub(clubKey, formationOverride = null) {
  const squad = CLUB_SQUADS[clubKey] || CLUB_SQUADS.ahly;
  const formation = formationOverride || squad.formation || '4-3-3';
  const kitColors = {
    ahly: '#c8102e',
    zamalek: '#d71920',
    hilal: '#0047bb',
    nassr: '#ca8a04',
    realmadrid: '#334155',
    barcelona: '#1d4ed8',
    liverpool: '#c8102e',
    mancity: '#0284c7',
  };
  state.builder.clubKey = clubKey;
  state.builder.formation = formation;
  state.builder.kitColor = kitColors[clubKey] || '#10b981';
  state.builder.players = squad.starters.map((p) => ({ num: p.num, name: p.name }));
}

initBuilderFromClub('ahly');

// ============================================================================
// DOM References & Bootstrap
// ============================================================================

const appMain = document.getElementById('app-main');
const matchCenterModal = document.getElementById('match-center-modal');
const matchCenterBody = document.getElementById('match-center-body');
const videoPlayerModal = document.getElementById('video-player-modal');
const videoPlayerBody = document.getElementById('video-player-body');
const fanProfileModal = document.getElementById('fan-profile-modal');
const fanProfileBody = document.getElementById('fan-profile-body');
const settingsModal = document.getElementById('settings-modal');
const settingsBody = document.getElementById('settings-body');
const toastContainer = document.getElementById('goal-toast-container');

function applyThemeAndHeaderMeta() {
  document.documentElement.setAttribute('data-theme', state.prefs.theme);
  const sun = document.getElementById('theme-icon-sun');
  const moon = document.getElementById('theme-icon-moon');
  if (state.prefs.theme === 'dark') {
    sun?.classList.remove('hidden');
    moon?.classList.add('hidden');
  } else {
    sun?.classList.add('hidden');
    moon?.classList.remove('hidden');
  }
  const tzChip = document.getElementById('header-tz-chip');
  if (tzChip) tzChip.textContent = getTimezoneShortLabel(state.prefs.timezone);

  const alertDot = document.getElementById('alerts-active-dot');
  const alertBtn = document.getElementById('alerts-toggle-btn');
  if (state.prefs.alertsEnabled) {
    alertDot?.classList.remove('hidden');
    alertBtn?.classList.add('active');
  } else {
    alertDot?.classList.add('hidden');
    alertBtn?.classList.remove('active');
  }
}

function showToast({ title, body, matchId = null }) {
  if (!toastContainer) return;
  while (toastContainer.children.length >= 2) {
    toastContainer.firstElementChild?.remove();
  }
  const el = document.createElement('div');
  el.className = 'toast-card';
  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
      <strong style="font-size:0.88rem;">${escapeHtml(title)}</strong>
      <button type="button" style="border:none;background:transparent;font-size:0.85rem;" aria-label="إغلاق">✕</button>
    </div>
    <div style="font-size:0.8rem;color:var(--text-secondary);">${escapeHtml(body)}</div>
    ${matchId ? `<button type="button" class="side-link-btn" style="text-align:start;margin-top:2px;">فتح مركز المباراة ←</button>` : ''}
  `;
  const closeBtn = el.querySelector('button[aria-label="إغلاق"]');
  closeBtn?.addEventListener('click', () => el.remove());
  if (matchId) {
    const openBtn = el.querySelector('.side-link-btn');
    openBtn?.addEventListener('click', () => {
      el.remove();
      openMatchCenter(matchId);
    });
  }
  toastContainer.appendChild(el);
  setTimeout(() => el.remove(), 4500);
}

function sendBrowserNotification(title, body) {
  if (!state.prefs.alertsEnabled) return;
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      new Notification(title, { body });
    } catch {
      // ignore on unsupported environments
    }
  }
}

// ============================================================================
// Routing & Navigation
// ============================================================================

const TAB_HASHES = ['matches', 'highlights', 'community', 'standings', 'predictions', 'lineup-builder'];

function setActiveTab(tabName, updateHash = true) {
  if (!TAB_HASHES.includes(tabName)) tabName = 'matches';
  state.activeTab = tabName;
  if (updateHash && window.location.hash !== `#${tabName}`) {
    history.replaceState(null, '', `#${tabName}`);
  }
  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.nav === tabName);
  });
  renderCurrentView();
  if (updateHash) {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
}

function renderCurrentView() {
  switch (state.activeTab) {
    case 'highlights':
      renderHighlightsView();
      break;
    case 'community':
      renderCommunityView();
      break;
    case 'standings':
      renderStandingsView();
      break;
    case 'predictions':
      renderPredictionsView();
      break;
    case 'lineup-builder':
      renderLineupBuilderView();
      break;
    case 'matches':
    default:
      renderMatchesView();
      break;
  }
}

// ============================================================================
// View 1: Matches Dashboard (YSscores-Inspired Live Center)
// ============================================================================

function getFilteredMatches() {
  const all = dataEngine.getMatches();
  const query = state.searchQuery.trim().toLowerCase();

  return all.filter((m) => {
    if (!query && m.dateKey !== state.selectedDate) return false;
    if (state.prefs.hiddenLeagues.includes(m.leagueId)) return false;

    const leagueMeta = translateLeagueMeta(m.leagueId);
    if (state.regionFilter === 'arab' && leagueMeta.region !== 'arab') return false;
    if (state.regionFilter === 'global' && leagueMeta.region !== 'global') return false;

    const isLive = m.status === '1H' || m.status === '2H' || m.status === 'HT';
    const isFinished = m.status === 'FT' || m.status === 'PEN';
    if (state.statusFilter === 'live' && !isLive) return false;
    if (state.statusFilter === 'upcoming' && m.status !== 'NS') return false;
    if (state.statusFilter === 'finished' && !isFinished) return false;

    if (state.sortBy === 'favorites') {
      const hasFav =
        state.prefs.favoriteTeams.includes(m.home.name) ||
        state.prefs.favoriteTeams.includes(m.away.name);
      if (!hasFav) return false;
    }

    if (query) {
      const haystack = `${m.home.name} ${m.home.enName || ''} ${m.away.name} ${m.away.enName || ''} ${leagueMeta.name}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });
}

function renderMatchesView() {
  const allDayMatches = dataEngine.getMatches().filter((m) => m.dateKey === state.selectedDate);
  const liveCount = allDayMatches.filter((m) => m.status === '1H' || m.status === '2H' || m.status === 'HT').length;
  const filtered = getFilteredMatches();

  const dateButtons = [
    { label: 'أمس', key: getDateKeyOffset(-1) },
    { label: 'اليوم', key: getDateKeyOffset(0) },
    { label: 'غداً', key: getDateKeyOffset(1) },
    { label: 'بعد غد', key: getDateKeyOffset(2) },
  ];

  let listMarkup = '';
  if (filtered.length === 0) {
    listMarkup = `
      <div class="empty-state-box">
        <p style="margin:0 0 10px;font-weight:700;">لا توجد مباريات مطابقة للفلتر الحالي</p>
        <button type="button" class="secondary-btn" id="reset-matches-filters-btn">إعادة ضبط الفلاتر وعرض مباريات اليوم</button>
      </div>
    `;
  } else if (state.sortBy === 'time' || state.sortBy === 'favorites') {
    const sorted = [...filtered].sort((a, b) => new Date(a.kickoffUtc) - new Date(b.kickoffUtc));
    listMarkup = `
      <div class="league-card">
        <div class="league-card-header">
          <div class="league-title-wrap">
            <span class="league-flag-badge">⏱</span>
            <span class="league-title">${state.sortBy === 'favorites' ? 'مباريات أنديتك المفضلة' : 'جدول المباريات مرتب تصاعدياً حسب التوقيت'}</span>
          </div>
          <span class="league-country-tag tabular">${sorted.length} مباراة</span>
        </div>
        ${sorted.map((m) => renderMatchRow(m, true)).join('')}
      </div>
    `;
  } else {
    // Group by league, respecting Pinned Leagues + Importance
    const groups = new Map();
    for (const m of filtered) {
      if (!groups.has(m.leagueId)) groups.set(m.leagueId, []);
      groups.get(m.leagueId).push(m);
    }

    const sortedLeagues = [...groups.keys()].sort((a, b) => {
      const aPin = state.prefs.pinnedLeagues.includes(a) ? 1 : 0;
      const bPin = state.prefs.pinnedLeagues.includes(b) ? 1 : 0;
      if (aPin !== bPin) return bPin - aPin;
      const aImp = translateLeagueMeta(a).importance || 60;
      const bImp = translateLeagueMeta(b).importance || 60;
      return bImp - aImp;
    });

    listMarkup = sortedLeagues
      .map((leagueId) => {
        const meta = translateLeagueMeta(leagueId);
        const matches = groups.get(leagueId).sort((a, b) => new Date(a.kickoffUtc) - new Date(b.kickoffUtc));
        const isPinned = state.prefs.pinnedLeagues.includes(leagueId);
        return `
          <section class="league-card" aria-label="${escapeHtml(meta.name)}">
            <div class="league-card-header">
              <div class="league-title-wrap">
                <span class="league-flag-badge" aria-hidden="true">${meta.flag}</span>
                <span class="league-title">${escapeHtml(meta.name)}</span>
                <span class="league-country-tag">(${escapeHtml(meta.country)})</span>
              </div>
              <div class="league-actions">
                <button
                  type="button"
                  class="league-action-btn ${isPinned ? 'pinned' : ''}"
                  data-action="pin-league"
                  data-league-id="${escapeHtml(leagueId)}"
                >${isPinned ? '📌 مثبت بالبداية' : 'ضعه في بداية الترتيب'}</button>
                <button
                  type="button"
                  class="league-action-btn"
                  data-action="hide-league"
                  data-league-id="${escapeHtml(leagueId)}"
                >إخفاء البطولة</button>
              </div>
            </div>
            ${matches.map((m) => renderMatchRow(m, false)).join('')}
          </section>
        `;
      })
      .join('');
  }

  const topHighlights = dataEngine.getHighlights().slice(0, 4);
  const firstPoll = communityEngine.getPolls()[0];
  const recentPosts = communityEngine.getPosts('الكل').slice(0, 3);
  const syncState = dataEngine.getSyncState();

  appMain.innerHTML = `
    <div class="view-header-bar">
      <div>
        <h1 class="page-title-h1" id="main-view-heading">مباريات اليوم مباشر — الدوريات العالمية والعربية</h1>
        <p class="page-subtitle">
          ${escapeHtml(formatDateArabic(state.selectedDate))} · ${escapeHtml(syncState.sourceLabel)}
          ${state.searchQuery ? `· نتائج البحث عن: "${escapeHtml(state.searchQuery)}"` : ''}
        </p>
      </div>
      <div class="live-summary-strip">
        <span class="summary-chip live-chip tabular">
          <span class="pulse-dot crimson" aria-hidden="true"></span>
          <span>${liveCount} مباريات مباشرة الآن</span>
        </span>
        <span class="summary-chip tabular">إجمالي اليوم: ${allDayMatches.length} مباراة</span>
        <button type="button" class="summary-chip" id="manual-sync-btn" title="تحديث البيانات الآن">🔄 مزامنة فورية</button>
      </div>
    </div>

    <div class="controls-panel">
      <div class="date-bar-row">
        <div class="date-pills" role="group" aria-label="اختر اليوم">
          ${dateButtons
            .map(
              (d) => `
              <button
                type="button"
                class="date-pill ${state.selectedDate === d.key ? 'active' : ''}"
                data-action="select-date"
                data-date="${d.key}"
              >
                <span>${d.label}</span>
                <small class="tabular">${d.key.slice(5)}</small>
              </button>
            `
            )
            .join('')}
        </div>

        <div class="date-picker-group">
          <label for="date-picker-input" class="filter-label">اختر التاريخ:</label>
          <input type="date" id="date-picker-input" class="date-input tabular" value="${escapeHtml(state.selectedDate)}" />
        </div>
      </div>

      <div class="filters-row">
        <div class="filter-group" role="group" aria-label="حالة المباراة">
          <span class="filter-label">الحالة:</span>
          <button type="button" class="filter-btn ${state.statusFilter === 'all' ? 'active' : ''}" data-action="status-filter" data-val="all">الكل</button>
          <button type="button" class="filter-btn live-filter ${state.statusFilter === 'live' ? 'active' : ''}" data-action="status-filter" data-val="live">جارية الآن</button>
          <button type="button" class="filter-btn ${state.statusFilter === 'upcoming' ? 'active' : ''}" data-action="status-filter" data-val="upcoming">قادمة</button>
          <button type="button" class="filter-btn ${state.statusFilter === 'finished' ? 'active' : ''}" data-action="status-filter" data-val="finished">انتهت</button>
        </div>

        <div class="filter-group" role="group" aria-label="نطاق البطولات">
          <span class="filter-label">النطاق:</span>
          <button type="button" class="filter-btn ${state.regionFilter === 'all' ? 'active' : ''}" data-action="region-filter" data-val="all">عالمية وعربية</button>
          <button type="button" class="filter-btn ${state.regionFilter === 'arab' ? 'active' : ''}" data-action="region-filter" data-val="arab">العربية فقط</button>
          <button type="button" class="filter-btn ${state.regionFilter === 'global' ? 'active' : ''}" data-action="region-filter" data-val="global">الأوروبية والعالمية</button>
        </div>

        <div class="filter-group">
          <label for="sort-matches-select" class="filter-label">الترتيب حسب:</label>
          <select id="sort-matches-select" class="sort-select">
            <option value="league" ${state.sortBy === 'league' ? 'selected' : ''}>البطولة (المثبت أولاً)</option>
            <option value="time" ${state.sortBy === 'time' ? 'selected' : ''}>التوقيت (الأقرب أولاً)</option>
            <option value="favorites" ${state.sortBy === 'favorites' ? 'selected' : ''}>المفضلة فقط ★</option>
          </select>
        </div>
      </div>
    </div>

    <div class="matches-workspace">
      <div class="matches-column" id="matches-list-column">
        ${listMarkup}
      </div>

      <aside class="sidebar-column" aria-label="إضافات سريعة">
        <div class="side-widget">
          <div class="side-widget-header">
            <h2 class="side-widget-title">أحدث ملخصات يوتيوب</h2>
            <button type="button" class="side-link-btn" data-nav="highlights">عرض الكل ←</button>
          </div>
          <div class="mini-video-list">
            ${topHighlights
              .map(
                (v) => `
              <button type="button" class="mini-video-item" data-action="play-video" data-video-id="${escapeHtml(v.videoId)}">
                <span class="mini-video-thumb">
                  <img src="https://i.ytimg.com/vi/${escapeHtml(v.videoId)}/mqdefault.jpg" alt="${escapeHtml(v.title)}" loading="lazy" />
                  <span class="mini-play-pill tabular">${escapeHtml(v.duration)}</span>
                </span>
                <span class="mini-video-info">
                  <span class="mini-video-title">${escapeHtml(v.title)}</span>
                  <span class="mini-video-channel">${escapeHtml(v.channelName)}</span>
                </span>
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        ${
          firstPoll
            ? `
          <div class="side-widget">
            <div class="side-widget-header">
              <h2 class="side-widget-title">تصويت الجماهير</h2>
              <button type="button" class="side-link-btn" data-nav="community">المجتمع ←</button>
            </div>
            ${renderPollWidget(firstPoll)}
          </div>
        `
            : ''
        }

        <div class="side-widget">
          <div class="side-widget-header">
            <h2 class="side-widget-title">نبض المجتمع (بدون خاص)</h2>
            <button type="button" class="side-link-btn" data-nav="community">شارك برأيك ←</button>
          </div>
          ${recentPosts
            .map((p) => {
              const author = communityEngine.getFanProfile(p.authorId);
              return `
                <div class="sidebar-post-item">
                  <div class="sidebar-post-author">${escapeHtml(author.name)} · ${escapeHtml(p.tag)}</div>
                  <div class="sidebar-post-text">${escapeHtml(p.text.slice(0, 95))}${p.text.length > 95 ? '...' : ''}</div>
                </div>
              `;
            })
            .join('')}
        </div>
      </aside>
    </div>
  `;
}

function renderMatchRow(m, includeLeagueTag = false) {
  const isLive = m.status === '1H' || m.status === '2H';
  const isHT = m.status === 'HT';
  const isFinished = m.status === 'FT' || m.status === 'PEN';
  const recentlyFlashed = m._lastFlashAt && Date.now() - m._lastFlashAt < 3500;
  const isHomeFav = state.prefs.favoriteTeams.includes(m.home.name);
  const isAwayFav = state.prefs.favoriteTeams.includes(m.away.name);
  const isFav = isHomeFav || isAwayFav;
  const leagueMeta = translateLeagueMeta(m.leagueId);
  const confirmed = m.lineups?.home?.confirmed && m.lineups?.away?.confirmed;

  let centerHtml = '';
  if (m.status === 'NS') {
    const kickoffStr = formatMatchTime(m.kickoffUtc, state.prefs.timezone, state.prefs.use24h);
    centerHtml = `
      <span class="kickoff-time tabular">${escapeHtml(kickoffStr)}</span>
      <span class="match-status-pill">لم تبدأ</span>
    `;
  } else {
    const scoreClass = isLive || isHT ? 'score-box live tabular' : 'score-box tabular';
    const statusClass = isLive ? 'match-status-pill live' : isHT ? 'match-status-pill ht' : 'match-status-pill ft';
    const clockText = dataEngine.formatLiveClock(m);
    centerHtml = `
      <span class="${scoreClass}">
        <span>${m.homeScore ?? 0}</span>
        <span style="opacity:0.5;">-</span>
        <span>${m.awayScore ?? 0}</span>
      </span>
      <span class="${statusClass} tabular">
        ${isLive ? '<span class="pulse-dot crimson" aria-hidden="true"></span>' : ''}
        <span data-live-clock="${escapeHtml(m.id)}">${escapeHtml(clockText)}</span>
      </span>
    `;
  }

  return `
    <div
      class="match-row ${recentlyFlashed ? 'goal-flash' : ''}"
      data-action="open-match"
      data-match-id="${escapeHtml(m.id)}"
      role="button"
      tabindex="0"
    >
      <div class="team-side home">
        <div class="team-name-wrap">
          ${m.homeRedCards > 0 ? '<span class="red-card-pip" title="بطاقة حمراء"></span>' : ''}
          <span class="team-name">${escapeHtml(m.home.name)}</span>
        </div>
        ${renderTeamBadge(m.home, 28)}
      </div>

      <div class="match-center-cell">
        ${centerHtml}
      </div>

      <div class="team-side away">
        ${renderTeamBadge(m.away, 28)}
        <div class="team-name-wrap">
          <span class="team-name">${escapeHtml(m.away.name)}</span>
          ${m.awayRedCards > 0 ? '<span class="red-card-pip" title="بطاقة حمراء"></span>' : ''}
        </div>
      </div>

      <div class="match-row-extras">
        <span class="mini-badge ${confirmed ? 'lineup-ready' : ''}">
          ${confirmed ? '✓ التشكيل الرسمي' : 'تشكيل متوقع'}
        </span>
        ${
          m.youtubeId
            ? `<button type="button" class="mini-badge yt-ready" data-action="play-video" data-video-id="${escapeHtml(m.youtubeId)}" data-stop-prop="1">▶ ملخص</button>`
            : ''
        }
        <button
          type="button"
          class="fav-star-btn ${isFav ? 'active' : ''}"
          data-action="toggle-fav-match"
          data-home="${escapeHtml(m.home.name)}"
          data-away="${escapeHtml(m.away.name)}"
          data-stop-prop="1"
          title="إضافة للمفضلة"
          aria-label="إضافة للمفضلة"
        >${isFav ? '★' : '☆'}</button>
      </div>

      <div class="match-meta-subline">
        <span>${includeLeagueTag ? `${leagueMeta.flag} ${escapeHtml(leagueMeta.name)} · ` : ''}📺 ${escapeHtml(m.channel)} · 🎙 ${escapeHtml(m.commentator)}</span>
        <span>${isFinished && m.penScore ? `حُسمت بركلات الترجيح ${escapeHtml(m.penScore)}` : escapeHtml(m.stadium)}</span>
      </div>
    </div>
  `;
}

// ============================================================================
// Match Center Modal (Tactical Pitch, Stats, YouTube, Community, SEO FAQ)
// ============================================================================

function openMatchCenter(matchId, tab = 'lineup') {
  state.openMatchId = matchId;
  state.openMatchTab = tab;
  renderMatchCenterModal();
  matchCenterModal.classList.remove('hidden');
}

function renderMatchCenterModal() {
  const m = dataEngine.getMatchById(state.openMatchId);
  if (!m) return;
  const leagueMeta = translateLeagueMeta(m.leagueId);
  const kickoffStr = formatMatchTime(m.kickoffUtc, state.prefs.timezone, state.prefs.use24h);
  const isLive = m.status === '1H' || m.status === '2H';

  const breadcrumb = document.getElementById('mc-breadcrumb');
  if (breadcrumb) {
    breadcrumb.textContent = `${leagueMeta.flag} ${leagueMeta.name} · ${m.round}`;
  }

  let tabHtml = '';
  if (state.openMatchTab === 'lineup') {
    tabHtml = renderMatchLineupTab(m);
  } else if (state.openMatchTab === 'events') {
    tabHtml = renderMatchEventsStatsTab(m);
  } else if (state.openMatchTab === 'youtube') {
    tabHtml = renderMatchYoutubeTab(m);
  } else if (state.openMatchTab === 'community') {
    tabHtml = renderMatchCommunityTab(m);
  } else {
    tabHtml = renderMatchSeoTab(m, leagueMeta, kickoffStr);
  }

  matchCenterBody.innerHTML = `
    <div class="mc-scoreboard-hero">
      <div class="mc-scoreboard-grid">
        <div class="mc-team-block">
          ${renderTeamBadge(m.home, 52)}
          <div class="mc-team-name">${escapeHtml(m.home.name)}</div>
          <span class="mini-badge">${escapeHtml(m.lineups.home.formation)}</span>
        </div>

        <div class="mc-score-center">
          <div class="mc-score-digits tabular">
            ${m.status === 'NS' ? escapeHtml(kickoffStr) : `${m.homeScore ?? 0} - ${m.awayScore ?? 0}`}
          </div>
          <div class="match-status-pill ${isLive ? 'live' : ''} tabular">
            ${isLive ? '<span class="pulse-dot crimson"></span>' : ''}
            <span data-live-clock="${escapeHtml(m.id)}">${escapeHtml(dataEngine.formatLiveClock(m))}</span>
          </div>
        </div>

        <div class="mc-team-block">
          ${renderTeamBadge(m.away, 52)}
          <div class="mc-team-name">${escapeHtml(m.away.name)}</div>
          <span class="mini-badge">${escapeHtml(m.lineups.away.formation)}</span>
        </div>
      </div>

      <div class="mc-info-bar">
        <span>🏟 ${escapeHtml(m.stadium)}</span>
        <span>📺 ${escapeHtml(m.channel)}</span>
        <span>🎙 المعلق: ${escapeHtml(m.commentator)}</span>
        <span>📅 ${escapeHtml(formatDateArabic(m.dateKey))}</span>
      </div>
    </div>

    <div class="mc-tabs" role="tablist">
      <button type="button" class="mc-tab-btn ${state.openMatchTab === 'lineup' ? 'active' : ''}" data-action="mc-tab" data-tab="lineup">التشكيلة التكتيكية</button>
      <button type="button" class="mc-tab-btn ${state.openMatchTab === 'events' ? 'active' : ''}" data-action="mc-tab" data-tab="events">الأحداث والإحصائيات</button>
      <button type="button" class="mc-tab-btn ${state.openMatchTab === 'youtube' ? 'active' : ''}" data-action="mc-tab" data-tab="youtube">ملخص يوتيوب</button>
      <button type="button" class="mc-tab-btn ${state.openMatchTab === 'community' ? 'active' : ''}" data-action="mc-tab" data-tab="community">نقاش وتقييم الجماهير</button>
      <button type="button" class="mc-tab-btn ${state.openMatchTab === 'seo' ? 'active' : ''}" data-action="mc-tab" data-tab="seo">عن المباراة والأسئلة الشائعة</button>
    </div>

    <div class="mc-tab-content">
      ${tabHtml}
    </div>
  `;
}

function renderMatchLineupTab(m) {
  const homeL = m.lineups.home;
  const awayL = m.lineups.away;
  const homeColor = m.home.primary === '#ffffff' || m.home.primary === '#f8fafc' ? '#1e293b' : m.home.primary;
  const awayColor = m.away.primary === '#ffffff' || m.away.primary === '#f8fafc' ? '#334155' : m.away.primary;

  const renderNodes = (starters, side, color) =>
    starters
      .map((p) => {
        // RTL grid: Home occupies right half (GK at left=90% near right goal), Away occupies left half (GK at left=10% near left goal)
        const xPos = side === 'home' ? 100 - p.x : p.x;
        const yPos = side === 'home' ? p.y : 100 - p.y;
        const ratingInfo = communityEngine.getPlayerRating(m.id, side, p.num, p.rating);
        return `
          <div class="pitch-player-node" style="left:${xPos}%;top:${yPos}%;">
            <div class="player-jersey-circle tabular" style="background:${color};">
              ${p.num}
              ${
                p.rating
                  ? `<span class="player-rating-tag ${ratingInfo.avg >= 8 ? 'high' : ''} tabular">${ratingInfo.avg}</span>`
                  : ''
              }
            </div>
            <div class="player-pitch-name" title="${escapeHtml(p.name)} (${escapeHtml(p.pos)})">${escapeHtml(p.name)}</div>
          </div>
        `;
      })
      .join('');

  return `
    <div class="lineup-header-meta">
      <div class="formation-badge">
        <span>${escapeHtml(m.home.name)}:</span>
        <span class="tabular">${escapeHtml(homeL.formation)}</span>
        <span>· المدرب: ${escapeHtml(homeL.coach)}</span>
      </div>
      <span class="mini-badge ${homeL.confirmed ? 'lineup-ready' : ''}">
        ${homeL.confirmed ? '✓ التشكيل الرسمي مؤكد تلقائياً' : '⏳ تشكيل متوقع — يتحدث تلقائياً قبل اللقاء'}
      </span>
      <div class="formation-badge">
        <span>${escapeHtml(m.away.name)}:</span>
        <span class="tabular">${escapeHtml(awayL.formation)}</span>
        <span>· المدرب: ${escapeHtml(awayL.coach)}</span>
      </div>
    </div>

    <div class="pitch-dual-container">
      <svg class="pitch-lines-svg" viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true">
        <rect x="18" y="18" width="964" height="464" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="3" />
        <line x1="500" y1="18" x2="500" y2="482" stroke="rgba(255,255,255,0.34)" stroke-width="3" />
        <circle cx="500" cy="250" r="72" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="3" />
        <circle cx="500" cy="250" r="4" fill="rgba(255,255,255,0.5)" />
        <rect x="18" y="125" width="125" height="250" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="3" />
        <rect x="857" y="125" width="125" height="250" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="3" />
        <rect x="18" y="185" width="46" height="130" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="3" />
        <rect x="936" y="185" width="46" height="130" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="3" />
      </svg>
      <div class="pitch-two-halves">
        <div class="pitch-half">${renderNodes(homeL.starters, 'home', homeColor)}</div>
        <div class="pitch-half">${renderNodes(awayL.starters, 'away', awayColor)}</div>
      </div>
    </div>

    <div class="squad-details-grid">
      <div class="squad-box">
        <h3 class="squad-box-title">
          <span>دكة بدلاء ${escapeHtml(m.home.name)}</span>
          <span class="league-country-tag">${homeL.bench.length} لاعبين</span>
        </h3>
        ${homeL.bench
          .map(
            (b) => `
          <div class="player-list-row">
            <span><strong class="tabular">#${b.num}</strong> ${escapeHtml(b.name)}</span>
            <span class="league-country-tag">${escapeHtml(b.pos)}</span>
          </div>
        `
          )
          .join('')}
        ${
          homeL.absences.length > 0
            ? `
          <h4 style="margin:14px 0 8px;font-size:0.86rem;color:var(--live-crimson);">الغائبون والإصابات</h4>
          ${homeL.absences
            .map(
              (a) => `
            <div class="player-list-row">
              <span>${escapeHtml(a.name)}</span>
              <span class="injury-tag">${escapeHtml(a.reason)}</span>
            </div>
          `
            )
            .join('')}
        `
            : ''
        }
      </div>

      <div class="squad-box">
        <h3 class="squad-box-title">
          <span>دكة بدلاء ${escapeHtml(m.away.name)}</span>
          <span class="league-country-tag">${awayL.bench.length} لاعبين</span>
        </h3>
        ${awayL.bench
          .map(
            (b) => `
          <div class="player-list-row">
            <span><strong class="tabular">#${b.num}</strong> ${escapeHtml(b.name)}</span>
            <span class="league-country-tag">${escapeHtml(b.pos)}</span>
          </div>
        `
          )
          .join('')}
        ${
          awayL.absences.length > 0
            ? `
          <h4 style="margin:14px 0 8px;font-size:0.86rem;color:var(--live-crimson);">الغائبون والإصابات</h4>
          ${awayL.absences
            .map(
              (a) => `
            <div class="player-list-row">
              <span>${escapeHtml(a.name)}</span>
              <span class="injury-tag">${escapeHtml(a.reason)}</span>
            </div>
          `
            )
            .join('')}
        `
            : ''
        }
      </div>
    </div>
  `;
}

function renderMatchEventsStatsTab(m) {
  const eventsHtml =
    m.events.length === 0
      ? '<p style="color:var(--text-secondary);">لم تُسجل أحداث بعد — تتحدث الأحداث تلقائياً مع انطلاق اللقاء.</p>'
      : `<div class="events-timeline">
          ${m.events
            .map((ev) => {
              const icon = ev.type === 'goal' ? '⚽' : ev.type === 'red' ? '🟥' : '🟨';
              const teamLabel = ev.side === 'home' ? m.home.name : m.away.name;
              return `
                <div class="event-item">
                  <div>
                    <strong class="tabular" style="color:var(--accent-emerald-text);margin-inline-end:8px;">${ev.min}'</strong>
                    <span>${icon} <strong>${escapeHtml(ev.player)}</strong> (${escapeHtml(teamLabel)})</span>
                  </div>
                  <span class="league-country-tag">${escapeHtml(ev.detail || '')}</span>
                </div>
              `;
            })
            .join('')}
        </div>`;

  const s = m.stats;
  const statRow = (label, homeVal, awayVal, suffix = '') => {
    const total = Math.max(1, homeVal + awayVal);
    const homePct = Math.round((homeVal / total) * 100);
    const awayPct = 100 - homePct;
    return `
      <div class="stat-bar-row">
        <div class="stat-bar-labels tabular">
          <span>${homeVal}${suffix}</span>
          <span style="color:var(--text-secondary);font-weight:600;">${label}</span>
          <span>${awayVal}${suffix}</span>
        </div>
        <div class="stat-track">
          <div class="stat-fill-home"><div class="stat-fill-bar-h" style="width:${homePct}%"></div></div>
          <div class="stat-fill-away"><div class="stat-fill-bar-a" style="width:${awayPct}%"></div></div>
        </div>
      </div>
    `;
  };

  const statsHtml = !s
    ? '<p style="color:var(--text-secondary);">تظهر الإحصائيات اللحظية بمجرد انطلاق صافرة البداية.</p>'
    : `
      <div class="stats-list">
        ${statRow('الاستحواذ', s.possession[0], s.possession[1], '%')}
        ${statRow('إجمالي التسديدات', s.shots[0], s.shots[1])}
        ${statRow('التسديدات على المرمى', s.shotsOnTarget[0], s.shotsOnTarget[1])}
        ${statRow('الركلات الركنية', s.corners[0], s.corners[1])}
        ${statRow('الأخطاء المرتكبة', s.fouls[0], s.fouls[1])}
      </div>
    `;

  return `
    <h3 style="margin:0 0 12px;">أحداث المباراة لحظة بلحظة</h3>
    ${eventsHtml}
    <h3 style="margin:18px 0 12px;">الإحصائيات الفنية</h3>
    ${statsHtml}
  `;
}

function renderMatchYoutubeTab(m) {
  if (!m.youtubeId) {
    return `
      <div class="empty-state-box">
        <p style="margin:0 0 8px;font-weight:700;">سيتم جلب ملخص الأهداف تلقائياً فور رفع القناة الرسمية للملخص على يوتيوب</p>
        <p style="margin:0 0 14px;font-size:0.85rem;">يراقب النظام قنوات الناقلين الرسميين (${escapeHtml(m.channel)}) ويربط الفيديو بصفحة المباراة آلياً.</p>
        <button type="button" class="secondary-btn" data-nav="highlights" data-close-mc="1">تصفح كل ملخصات يوتيوب المتوفرة</button>
      </div>
    `;
  }

  return `
    <div class="yt-iframe-wrap">
      <iframe
        src="https://www.youtube-nocookie.com/embed/${escapeHtml(m.youtubeId)}?rel=0"
        title="ملخص مباراة ${escapeHtml(m.home.name)} ضد ${escapeHtml(m.away.name)}"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowfullscreen
      ></iframe>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-top:12px;">
      <span class="mini-badge">✓ فيديو رسمي مضمن من يوتيوب داخل الموقع</span>
      <a
        href="https://www.youtube.com/watch?v=${escapeHtml(m.youtubeId)}"
        target="_blank"
        rel="noopener noreferrer"
        class="secondary-btn"
      >مشاهدة على يوتيوب ↗</a>
    </div>
  `;
}

function renderMatchCommunityTab(m) {
  const comments = communityEngine.getMatchComments(m.id);
  const allStarters = [...m.lineups.home.starters.slice(0, 4), ...m.lineups.away.starters.slice(0, 4)];
  const motm = communityEngine.getMotmData(m.id, allStarters);
  const rateablePlayers = [
    ...m.lineups.home.starters.slice(0, 3).map((p) => ({ ...p, side: 'home', team: m.home.name })),
    ...m.lineups.away.starters.slice(0, 3).map((p) => ({ ...p, side: 'away', team: m.away.name })),
  ];

  return `
    <div class="no-dm-policy-bar">
      <span>🛡 نقاش جماهيري عام لهذه المباراة — بدون رسائل خاصة بين المشتركين، مع فلتر حماية تلقائي.</span>
    </div>

    <div class="squad-details-grid" style="margin-top:0;margin-bottom:18px;">
      <div class="squad-box">
        <h3 class="squad-box-title">تقييم الجماهير لأبرز اللاعبين</h3>
        ${rateablePlayers
          .map((p) => {
            const info = communityEngine.getPlayerRating(m.id, p.side, p.num, p.rating);
            return `
              <div class="player-list-row">
                <div>
                  <strong>${escapeHtml(p.name)}</strong>
                  <span class="league-country-tag">(${escapeHtml(p.team)})</span>
                </div>
                <div style="display:flex;align-items:center;gap:6px;">
                  <span class="mini-badge lineup-ready tabular">${info.avg} / 10</span>
                  <select class="sort-select" data-action="rate-player" data-match-id="${escapeHtml(m.id)}" data-side="${p.side}" data-num="${p.num}">
                    <option value="">قيّم</option>
                    ${[10, 9, 8, 7, 6, 5, 4].map((v) => `<option value="${v}" ${info.myRating === v ? 'selected' : ''}>${v}</option>`).join('')}
                  </select>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>

      <div class="squad-box">
        <h3 class="squad-box-title">تصويت رجل المباراة</h3>
        ${Object.entries(motm.counts)
          .map(([playerName, votes]) => {
            const active = motm.myVote === playerName;
            return `
              <button
                type="button"
                class="poll-option-btn"
                data-action="vote-motm"
                data-match-id="${escapeHtml(m.id)}"
                data-player="${escapeHtml(playerName)}"
                style="${active ? 'border-color:var(--accent-emerald);' : ''}"
              >
                <span>${active ? '✓ ' : ''}${escapeHtml(playerName)}</span>
                <span class="tabular">${votes} صوت</span>
              </button>
            `;
          })
          .join('')}
      </div>
    </div>

    <form id="mc-comment-form" data-match-id="${escapeHtml(m.id)}" style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
      <label for="mc-comment-input" class="filter-label">أضف تعليقك العام حول المباراة:</label>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <input type="text" id="mc-comment-input" class="input-field" placeholder="اكتب رأيك الفني في المباراة أو التشكيلة..." />
        <button type="submit" class="primary-btn">إرسال التعليق</button>
      </div>
      <div id="mc-comment-error" class="moderation-error hidden"></div>
    </form>

    <div>
      ${
        comments.length === 0
          ? '<p style="color:var(--text-secondary);">كن أول من يفتتح النقاش حول هذه المباراة.</p>'
          : comments
              .map((c) => {
                const author = communityEngine.getFanProfile(c.authorId);
                return `
                  <div class="post-card" style="padding:12px;">
                    <div class="post-header" style="margin-bottom:6px;">
                      <button type="button" class="post-author-btn" data-action="open-fan-profile" data-author-id="${escapeHtml(c.authorId)}">
                        <span class="avatar-badge">${escapeHtml(author.name.slice(0, 1))}</span>
                        <span>
                          <strong style="display:block;font-size:0.86rem;">${escapeHtml(author.name)}</strong>
                          <span class="league-country-tag">${escapeHtml(author.badge)} · ${escapeHtml(c.createdAt)}</span>
                        </span>
                      </button>
                    </div>
                    <div class="post-body" style="margin-bottom:0;font-size:0.88rem;">${escapeHtml(c.text)}</div>
                  </div>
                `;
              })
              .join('')
      }
    </div>
  `;
}

function renderMatchSeoTab(m, leagueMeta, kickoffStr) {
  const statusSummary =
    m.status === 'NS'
      ? `لم تبدأ المباراة بعد، ومن المقرر أن تنطلق في تمام الساعة ${kickoffStr}.`
      : `النتيجة الحالية المسجلة هي ${m.home.name} ${m.homeScore ?? 0} - ${m.awayScore ?? 0} ${m.away.name}.`;

  return `
    <div class="seo-faq-block" style="margin-top:0;">
      <h3>عن المباراة (توليد تلقائي لمحركات البحث)</h3>
      <p style="margin:0 0 12px;color:var(--text-secondary);font-size:0.9rem;line-height:1.7;">
        في هذه الصفحة تجد التغطية المباشرة وتشكيلة مباراة <strong>${escapeHtml(m.home.name)}</strong> و<strong>${escapeHtml(m.away.name)}</strong>
        ضمن منافسات <strong>${escapeHtml(leagueMeta.name)}</strong> (${escapeHtml(m.round)}) يوم ${escapeHtml(formatDateArabic(m.dateKey))}،
        إضافةً إلى دكة البدلاء واللاعبين الغائبين وتحديث النتيجة لحظة بلحظة. يدخل ${escapeHtml(m.home.name)} المواجهة بخطة ${escapeHtml(m.lineups.home.formation)}
        تحت قيادة المدرب ${escapeHtml(m.lineups.home.coach)}، بينما يعتمد ${escapeHtml(m.away.name)} على رسم ${escapeHtml(m.lineups.away.formation)} بقيادة ${escapeHtml(m.lineups.away.coach)}.
      </p>

      <h3>أسئلة شائعة حول مباراة ${escapeHtml(m.home.name)} و${escapeHtml(m.away.name)}</h3>
      <div class="faq-item">
        <strong>متى تبدأ مباراة ${escapeHtml(m.home.name)} و${escapeHtml(m.away.name)}؟</strong>
        <p>تُقام المباراة بتاريخ ${escapeHtml(formatDateArabic(m.dateKey))} في تمام الساعة ${escapeHtml(kickoffStr)} بتوقيتك المختار (${escapeHtml(getTimezoneShortLabel(state.prefs.timezone))}).</p>
      </div>
      <div class="faq-item">
        <strong>ما هي القنوات الناقلة والمعلق للمباراة؟</strong>
        <p>تُذاع المواجهة عبر قناة ${escapeHtml(m.channel)} بصوت المعلق ${escapeHtml(m.commentator)} من أرضية ملعب ${escapeHtml(m.stadium)}.</p>
      </div>
      <div class="faq-item">
        <strong>ما هي نتيجة مباراة ${escapeHtml(m.home.name)} و${escapeHtml(m.away.name)}؟</strong>
        <p>${escapeHtml(statusSummary)}</p>
      </div>
    </div>
  `;
}

// ============================================================================
// View 2: YouTube Highlights Hub
// ============================================================================

function renderHighlightsView() {
  const allHighlights = dataEngine.getHighlights();
  const filtered =
    state.highlightsLeagueFilter === 'all'
      ? allHighlights
      : allHighlights.filter((h) => h.leagueId === state.highlightsLeagueFilter);

  appMain.innerHTML = `
    <div class="view-header-bar">
      <div>
        <h1 class="page-title-h1" id="main-view-heading">ملخصات الأهداف والمباريات من يوتيوب</h1>
        <p class="page-subtitle">جلب وعرض تلقائي من القنوات الرسمية المعتمدة مباشرة داخل مشغل الموقع دون مغادرة الصفحة</p>
      </div>
    </div>

    <div class="yt-auto-banner">
      <div>
        <strong style="font-size:0.94rem;">القنوات الرسمية المربوطة تلقائياً (YouTube RSS + Data API):</strong>
        <div class="yt-channels-strip" style="margin-top:8px;">
          ${WHITELISTED_CHANNELS.map((c) => `<span class="yt-channel-chip">✓ ${escapeHtml(c.name)} <small style="color:var(--text-muted);">(${escapeHtml(c.region)})</small></span>`).join('')}
        </div>
      </div>

      <form id="yt-automatch-form" class="yt-matcher-form">
        <input type="text" id="yt-url-input" class="input-field" placeholder="جرّب الربط التلقائي: الصق رابط فيديو يوتيوب أو ID (مثال: Pjh-3ATpBfE)" />
        <input type="text" id="yt-title-input" class="input-field" placeholder="عنوان الفيديو (مثال: ملخص مباراة الأهلي والزمالك)" />
        <button type="submit" class="primary-btn">جلب وربط بالمباراة تلقائياً</button>
      </form>
      <div id="yt-match-feedback" class="hidden" style="font-size:0.84rem;font-weight:700;"></div>
    </div>

    <div class="filter-group" style="margin-bottom:16px;">
      <button type="button" class="filter-btn ${state.highlightsLeagueFilter === 'all' ? 'active' : ''}" data-action="hl-filter" data-val="all">جميع البطولات</button>
      <button type="button" class="filter-btn ${state.highlightsLeagueFilter === 'egy.1' ? 'active' : ''}" data-action="hl-filter" data-val="egy.1">الدوري المصري</button>
      <button type="button" class="filter-btn ${state.highlightsLeagueFilter === 'ksa.1' ? 'active' : ''}" data-action="hl-filter" data-val="ksa.1">دوري روشن السعودي</button>
      <button type="button" class="filter-btn ${state.highlightsLeagueFilter === 'esp.1' ? 'active' : ''}" data-action="hl-filter" data-val="esp.1">الدوري الإسباني</button>
      <button type="button" class="filter-btn ${state.highlightsLeagueFilter === 'eng.1' ? 'active' : ''}" data-action="hl-filter" data-val="eng.1">الدوري الإنجليزي</button>
    </div>

    <div class="highlights-grid">
      ${filtered
        .map(
          (v) => `
        <article class="video-card">
          <div class="video-thumb-box" data-action="play-video" data-video-id="${escapeHtml(v.videoId)}">
            <img src="https://i.ytimg.com/vi/${escapeHtml(v.videoId)}/hqdefault.jpg" alt="${escapeHtml(v.title)}" loading="lazy" />
            <div class="video-play-overlay"><span class="video-play-circle">▶</span></div>
            <span class="video-duration-tag tabular">${escapeHtml(v.duration)}</span>
          </div>
          <div class="video-card-body">
            <span class="mini-badge" style="align-self:flex-start;">${escapeHtml(v.leagueName)}</span>
            <h2 class="video-card-title">${escapeHtml(v.title)}</h2>
            <div class="video-card-meta">
              <span>${escapeHtml(v.channelName)} · ${escapeHtml(v.publishedLabel)}</span>
              ${
                v.matchId
                  ? `<button type="button" class="side-link-btn" data-action="open-match" data-match-id="${escapeHtml(v.matchId)}">تفاصيل المباراة ←</button>`
                  : ''
              }
            </div>
          </div>
        </article>
      `
        )
        .join('')}
    </div>
  `;
}

function openVideoPlayer(videoId) {
  const item = dataEngine.getHighlights().find((h) => h.videoId === videoId) || {
    videoId,
    title: 'ملخص المباراة',
    channelName: 'قناة رياضية رسمية',
    matchId: null,
  };
  const titleEl = document.getElementById('vp-modal-title');
  if (titleEl) titleEl.textContent = item.title;

  videoPlayerBody.innerHTML = `
    <div style="padding:18px;">
      <div class="yt-iframe-wrap">
        <iframe
          src="https://www.youtube-nocookie.com/embed/${escapeHtml(item.videoId)}?autoplay=1&rel=0"
          title="${escapeHtml(item.title)}"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen
        ></iframe>
      </div>
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-top:14px;">
        <div>
          <strong style="display:block;">${escapeHtml(item.channelName)}</strong>
          <span style="font-size:0.82rem;color:var(--text-secondary);">تشغيل مضمّن داخل الموقع بدون مغادرة الصفحة</span>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${
            item.matchId
              ? `<button type="button" class="secondary-btn" data-action="open-match" data-match-id="${escapeHtml(item.matchId)}" data-close-vp="1">عرض التشكيلة والإحصائيات</button>`
              : ''
          }
          <a href="https://www.youtube.com/watch?v=${escapeHtml(item.videoId)}" target="_blank" rel="noopener noreferrer" class="primary-btn">فتح على يوتيوب ↗</a>
        </div>
      </div>
    </div>
  `;
  videoPlayerModal.classList.remove('hidden');
}

// ============================================================================
// View 3: Safe Football Community (Strictly No DMs)
// ============================================================================

function renderCommunityView() {
  const posts = communityEngine.getPosts(state.communityTagFilter);
  const polls = communityEngine.getPolls();
  const leaders = communityEngine.getLeaderboard();

  appMain.innerHTML = `
    <div class="view-header-bar">
      <div>
        <h1 class="page-title-h1" id="main-view-heading">مجتمع الجماهير التفاعلي — نقاشات وتشكيلات</h1>
        <p class="page-subtitle">ساحة نقاش عامة حول المباريات والتكتيك بدون رسائل خاصة بين المشتركين</p>
      </div>
    </div>

    <div class="no-dm-policy-bar">
      <span>🛡 <strong>سياسة المجتمع الآمن:</strong> تم تعطيل الرسائل الخاصة بين المشتركين نهائياً. جميع النقاشات والتشكيلات والتقييمات عامة ومراقبة بفلتر حظر تلقائي للألفاظ وأرقام التواصل.</span>
      <button type="button" class="secondary-btn" data-nav="lineup-builder">صمّم وانشر تشكيلتك 🧩</button>
    </div>

    <div class="community-grid">
      <div>
        <form id="community-post-form" class="composer-card">
          <label for="community-post-text" style="font-weight:700;font-size:0.92rem;">شارك تحليلك مع الجمهور:</label>
          <textarea
            id="community-post-text"
            class="textarea-field"
            placeholder="اكتب رأيك في التشكيلة أو أداء فريقك... (ممنوع الألفاظ المسيئة أو أرقام الهواتف وطلبات الخاص)"
          ></textarea>
          <div id="community-post-error" class="moderation-error hidden"></div>
          <div class="composer-footer">
            <select id="community-post-tag" class="sort-select" aria-label="تصنيف المشاركة">
              <option value="نقاش عام">نقاش عام</option>
              <option value="الدوري المصري">الدوري المصري</option>
              <option value="دوري روشن">دوري روشن</option>
              <option value="أوروبا">أوروبا</option>
            </select>
            <button type="submit" class="primary-btn">نشر في الساحة العامة</button>
          </div>
        </form>

        <div class="filter-group" style="margin-bottom:14px;">
          ${['الكل', 'الدوري المصري', 'دوري روشن', 'أوروبا', 'تشكيلات الأعضاء', 'نقاش عام']
            .map(
              (tag) => `
            <button type="button" class="filter-btn ${state.communityTagFilter === tag ? 'active' : ''}" data-action="comm-tag" data-val="${escapeHtml(tag)}">${escapeHtml(tag)}</button>
          `
            )
            .join('')}
        </div>

        <div id="community-posts-list">
          ${posts.map((p) => renderCommunityPostCard(p)).join('')}
        </div>
      </div>

      <aside class="sidebar-column">
        <div class="side-widget">
          <div class="side-widget-header">
            <h2 class="side-widget-title">استطلاعات الجماهير</h2>
          </div>
          ${polls.map((poll) => renderPollWidget(poll)).join('<hr style="border:0;border-top:1px solid var(--border-subtle);margin:14px 0;">')}
        </div>

        <div class="side-widget">
          <div class="side-widget-header">
            <h2 class="side-widget-title">أنشط أعضاء المجتمع</h2>
          </div>
          ${leaders
            .map(
              (u, idx) => `
            <div class="player-list-row">
              <button type="button" class="post-author-btn" data-action="open-fan-profile" data-author-id="${escapeHtml(u.id)}">
                <strong class="tabular">#${idx + 1}</strong>
                <span>${escapeHtml(u.name)}</span>
              </button>
              <span class="mini-badge tabular">${u.points} نقطة</span>
            </div>
          `
            )
            .join('')}
        </div>
      </aside>
    </div>
  `;
}

function renderCommunityPostCard(p) {
  const author = communityEngine.getFanProfile(p.authorId);
  const repliesOpen = Boolean(state.openRepliesForPost[p.id]);

  return `
    <article class="post-card">
      <div class="post-header">
        <button type="button" class="post-author-btn" data-action="open-fan-profile" data-author-id="${escapeHtml(p.authorId)}">
          <span class="avatar-badge">${escapeHtml(author.name.slice(0, 1))}</span>
          <span>
            <strong style="display:block;font-size:0.92rem;">${escapeHtml(author.name)}</strong>
            <span class="league-country-tag">${escapeHtml(author.club)} · ${escapeHtml(author.badge)} · ${escapeHtml(p.createdAt)}</span>
          </span>
        </button>
        <span class="mini-badge">${escapeHtml(p.tag)}</span>
      </div>

      <div class="post-body">${escapeHtml(p.text)}</div>

      ${
        p.lineupAttachment
          ? `
        <div class="shared-lineup-card">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>📋 تشكيلة ${escapeHtml(p.lineupAttachment.clubName)}</strong>
            <span class="mini-badge lineup-ready tabular">${escapeHtml(p.lineupAttachment.formation)}</span>
          </div>
          <div class="shared-lineup-players">
            ${p.lineupAttachment.players.map((pl) => `<span class="shared-player-tag">${escapeHtml(pl)}</span>`).join('')}
          </div>
        </div>
      `
          : ''
      }

      <div class="post-actions-row">
        <button type="button" class="post-action-btn ${p.likedByMe ? 'liked' : ''}" data-action="like-post" data-post-id="${escapeHtml(p.id)}">
          👍 إعجاب (<span class="tabular">${p.likes}</span>)
        </button>
        <button type="button" class="post-action-btn" data-action="toggle-replies" data-post-id="${escapeHtml(p.id)}">
          💬 الردود العامة (<span class="tabular">${p.replies.length}</span>)
        </button>
        <button type="button" class="post-action-btn" data-action="report-post" data-post-id="${escapeHtml(p.id)}">
          🚩 إبلاغ
        </button>
      </div>

      ${
        repliesOpen || p.replies.length > 0
          ? `
        <div class="replies-list">
          ${p.replies
            .map((r) => {
              const rAuthor = communityEngine.getFanProfile(r.authorId);
              return `
                <div class="reply-item">
                  <strong>${escapeHtml(rAuthor.name)}:</strong> ${escapeHtml(r.text)}
                  <span class="league-country-tag" style="margin-inline-start:6px;">${escapeHtml(r.createdAt)}</span>
                </div>
              `;
            })
            .join('')}
          ${
            repliesOpen
              ? `
            <form class="reply-form" data-post-id="${escapeHtml(p.id)}" style="display:flex;gap:6px;margin-top:4px;">
              <input type="text" class="input-field" style="height:34px;" placeholder="أضف رداً عاماً..." />
              <button type="submit" class="primary-btn" style="height:34px;">رد</button>
            </form>
          `
              : ''
          }
        </div>
      `
          : ''
      }
    </article>
  `;
}

function renderPollWidget(poll) {
  const totalVotes = Math.max(
    1,
    poll.options.reduce((sum, o) => sum + o.votes, 0)
  );
  return `
    <div>
      <p style="margin:0 0 10px;font-weight:700;font-size:0.88rem;">${escapeHtml(poll.question)}</p>
      ${poll.options
        .map((opt) => {
          const pct = Math.round((opt.votes / totalVotes) * 100);
          const voted = poll.votedOptionId === opt.id;
          return `
            <button
              type="button"
              class="poll-option-btn"
              data-action="vote-poll"
              data-poll-id="${escapeHtml(poll.id)}"
              data-option-id="${escapeHtml(opt.id)}"
              style="${voted ? 'border-color:var(--accent-emerald);' : ''}"
            >
              <div class="poll-bar-bg" style="width:${poll.votedOptionId ? pct : 0}%;"></div>
              <span>${voted ? '✓ ' : ''}${escapeHtml(opt.label)}</span>
              <span class="tabular">${poll.votedOptionId ? `${pct}%` : ''}</span>
            </button>
          `;
        })
        .join('')}
      <small class="tabular" style="color:var(--text-muted);font-size:0.75rem;">إجمالي الأصوات: ${totalVotes}</small>
    </div>
  `;
}

function openFanProfileModal(authorId) {
  const profile = communityEngine.getFanProfile(authorId);
  const userPosts = communityEngine.getPostsByAuthor(authorId);
  fanProfileBody.innerHTML = `
    <div style="padding:18px;">
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:14px;">
        <span class="avatar-badge" style="width:54px;height:54px;font-size:1.2rem;">${escapeHtml(profile.name.slice(0, 1))}</span>
        <div>
          <h3 style="margin:0;font-size:1.1rem;">${escapeHtml(profile.name)}</h3>
          <div class="league-country-tag">${escapeHtml(profile.handle)} · مشجع ${escapeHtml(profile.club)}</div>
        </div>
      </div>
      <p style="margin:0 0 12px;font-size:0.88rem;color:var(--text-secondary);">${escapeHtml(profile.bio)}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
        <span class="mini-badge lineup-ready">🏅 ${escapeHtml(profile.badge)}</span>
        <span class="mini-badge tabular">⭐ ${profile.points} نقطة توقعات ومشاركة</span>
      </div>
      <div class="no-dm-policy-bar" style="margin-bottom:14px;">
        <span>🔒 <strong>الرسائل الخاصة معطلة:</strong> لا يمكن مراسلة الأعضاء على الخاص حفاظاً على خصوصية وأمان المجتمع.</span>
      </div>
      <h4 style="margin:0 0 8px;font-size:0.9rem;">آخر المشاركات العامة (${userPosts.length})</h4>
      ${
        userPosts.length === 0
          ? '<p style="font-size:0.84rem;color:var(--text-muted);">لا توجد مشاركات عامة بعد.</p>'
          : userPosts.slice(0, 3).map((p) => `<div class="sidebar-post-item"><div class="sidebar-post-text">${escapeHtml(p.text)}</div></div>`).join('')
      }
    </div>
  `;
  fanProfileModal.classList.remove('hidden');
}

// ============================================================================
// View 4: Standings & Top Scorers
// ============================================================================

function renderStandingsView() {
  const leagues = Object.keys(STANDINGS_DATA);
  if (!STANDINGS_DATA[state.standingsLeagueId]) state.standingsLeagueId = leagues[0];
  const current = STANDINGS_DATA[state.standingsLeagueId];

  appMain.innerHTML = `
    <div class="view-header-bar">
      <div>
        <h1 class="page-title-h1" id="main-view-heading">ترتيب الدوريات العربية والعالمية والهدافين</h1>
        <p class="page-subtitle">جداول الترتيب المحدثة تلقائياً بعد نهاية كل جولة مع سجل آخر 5 مباريات وقائمة الهدافين</p>
      </div>
    </div>

    <div class="filter-group" style="margin-bottom:16px;">
      ${leagues
        .map((id) => {
          const meta = translateLeagueMeta(id);
          return `
            <button
              type="button"
              class="filter-btn ${state.standingsLeagueId === id ? 'active' : ''}"
              data-action="standings-league"
              data-val="${escapeHtml(id)}"
            >${meta.flag} ${escapeHtml(meta.name)}</button>
          `;
        })
        .join('')}
    </div>

    <div class="matches-workspace">
      <div class="standings-table-wrap">
        <table class="standings-table">
          <thead>
            <tr>
              <th>#</th>
              <th class="team-col">الفريق</th>
              <th>لعب</th>
              <th>فاز</th>
              <th>تعادل</th>
              <th>خسر</th>
              <th>له</th>
              <th>عليه</th>
              <th>+/-</th>
              <th>النقاط</th>
              <th>آخر 5</th>
            </tr>
          </thead>
          <tbody>
            ${current.rows
              .map((r) => {
                const diff = r.gf - r.ga;
                const zoneClass = r.zone === 'ucl' ? 'rank-zone-ucl' : r.zone === 'rel' ? 'rank-zone-rel' : '';
                return `
                  <tr>
                    <td class="standings-rank-cell ${zoneClass} tabular">${r.rank}</td>
                    <td class="team-col">
                      <div style="display:flex;align-items:center;gap:8px;">
                        ${renderTeamBadge({ name: r.team }, 22)}
                        <strong>${escapeHtml(r.team)}</strong>
                      </div>
                    </td>
                    <td class="tabular">${r.played}</td>
                    <td class="tabular">${r.won}</td>
                    <td class="tabular">${r.draw}</td>
                    <td class="tabular">${r.lost}</td>
                    <td class="tabular">${r.gf}</td>
                    <td class="tabular">${r.ga}</td>
                    <td class="tabular">${diff > 0 ? `+${diff}` : diff}</td>
                    <td class="tabular" style="font-weight:800;color:var(--accent-emerald-text);">${r.pts}</td>
                    <td>
                      <div class="form-dots">
                        ${r.form.map((f) => `<span class="form-dot ${f}">${f === 'W' ? 'ف' : f === 'D' ? 'ت' : 'خ'}</span>`).join('')}
                      </div>
                    </td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>

      <aside class="sidebar-column">
        <div class="side-widget">
          <div class="side-widget-header">
            <h2 class="side-widget-title">ترتيب الهدافين (${escapeHtml(current.leagueName)})</h2>
          </div>
          ${current.scorers
            .map(
              (s, i) => `
            <div class="player-list-row">
              <div>
                <strong class="tabular">#${i + 1}</strong> ${escapeHtml(s.player)}
                <span class="league-country-tag" style="display:block;">${escapeHtml(s.team)}</span>
              </div>
              <div style="text-align:end;">
                <span class="mini-badge lineup-ready tabular">${s.goals} هدف</span>
                <span class="league-country-tag tabular" style="display:block;margin-top:2px;">${s.assists} صناعة</span>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </aside>
    </div>
  `;
}

// ============================================================================
// View 5: Predictions & Leaderboard
// ============================================================================

function renderPredictionsView() {
  const upcoming = dataEngine
    .getMatches()
    .filter((m) => m.status === 'NS' || m.status === '1H' || m.status === '2H')
    .slice(0, 8);
  const leaders = communityEngine.getLeaderboard();

  appMain.innerHTML = `
    <div class="view-header-bar">
      <div>
        <h1 class="page-title-h1" id="main-view-heading">مسابقة توقعات المباريات ولوحة المتصدرين</h1>
        <p class="page-subtitle">توقّع نتائج المباريات القادمة واجمع النقاط لتتصدر جدول خبراء الكرة في المجتمع</p>
      </div>
    </div>

    <div class="predictions-grid">
      <div>
        ${upcoming
          .map((m) => {
            const existing = communityEngine.getPrediction(m.id);
            const meta = translateLeagueMeta(m.leagueId);
            const kickoffStr = formatMatchTime(m.kickoffUtc, state.prefs.timezone, state.prefs.use24h);
            return `
              <form class="prediction-match-card prediction-form" data-match-id="${escapeHtml(m.id)}">
                <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.8rem;color:var(--text-muted);">
                  <span>${meta.flag} ${escapeHtml(meta.name)}</span>
                  <span class="tabular">${escapeHtml(formatDateArabic(m.dateKey))} · ${escapeHtml(kickoffStr)}</span>
                </div>
                <div class="prediction-inputs-row">
                  <div style="display:flex;align-items:center;justify-content:flex-end;gap:8px;">
                    <strong>${escapeHtml(m.home.name)}</strong>
                    ${renderTeamBadge(m.home, 28)}
                    <input type="number" min="0" max="20" class="pred-score-input tabular" name="homeGoals" value="${existing ? existing.homeGoals : 1}" />
                  </div>
                  <span style="font-weight:800;color:var(--text-muted);">-</span>
                  <div style="display:flex;align-items:center;justify-content:flex-start;gap:8px;">
                    <input type="number" min="0" max="20" class="pred-score-input tabular" name="awayGoals" value="${existing ? existing.awayGoals : 1}" />
                    ${renderTeamBadge(m.away, 28)}
                    <strong>${escapeHtml(m.away.name)}</strong>
                  </div>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span class="mini-badge ${existing ? 'lineup-ready' : ''}">
                    ${existing ? `✓ تم حفظ توقعك: ${existing.homeGoals} - ${existing.awayGoals}` : '+10 نقاط عند تسجيل التوقع'}
                  </span>
                  <button type="submit" class="primary-btn" style="height:34px;">${existing ? 'تعديل التوقع' : 'تأكيد التوقع'}</button>
                </div>
              </form>
            `;
          })
          .join('')}
      </div>

      <aside class="sidebar-column">
        <div class="side-widget">
          <div class="side-widget-header">
            <h2 class="side-widget-title">لوحة شرف التوقعات 🏆</h2>
          </div>
          ${leaders
            .map(
              (u, i) => `
            <div class="player-list-row">
              <button type="button" class="post-author-btn" data-action="open-fan-profile" data-author-id="${escapeHtml(u.id)}">
                <strong class="tabular" style="color:var(--amber);">#${i + 1}</strong>
                <span>
                  <strong style="display:block;font-size:0.86rem;">${escapeHtml(u.name)}</strong>
                  <span class="league-country-tag">${escapeHtml(u.badge)}</span>
                </span>
              </button>
              <span class="mini-badge lineup-ready tabular">${u.points} نقطة</span>
            </div>
          `
            )
            .join('')}
        </div>
      </aside>
    </div>
  `;
}

// ============================================================================
// View 6: Interactive Tactical Lineup Builder
// ============================================================================

function renderLineupBuilderView() {
  const clubOptions = [
    { key: 'ahly', label: 'الأهلي المصري' },
    { key: 'zamalek', label: 'الزمالك' },
    { key: 'hilal', label: 'الهلال السعودي' },
    { key: 'nassr', label: 'النصر السعودي' },
    { key: 'realmadrid', label: 'ريال مدريد' },
    { key: 'barcelona', label: 'برشلونة' },
    { key: 'liverpool', label: 'ليفربول' },
    { key: 'mancity', label: 'مانشستر سيتي' },
  ];

  const slots = FORMATION_SLOTS[state.builder.formation] || FORMATION_SLOTS['4-3-3'];
  const selIdx = state.builder.selectedIndex;
  const selPlayer = state.builder.players[selIdx] || { num: 10, name: 'لاعب' };
  const savedList = communityEngine.getSavedLineups();

  appMain.innerHTML = `
    <div class="view-header-bar">
      <div>
        <h1 class="page-title-h1" id="main-view-heading">أداة بناء التشكيلة التكتيكية</h1>
        <p class="page-subtitle">اختر فريقك المفضل، عدّل الخطة وأسماء اللاعبين، ثم انشرها مباشرة في مجتمع الجماهير</p>
      </div>
    </div>

    <div class="builder-layout">
      <div class="builder-controls-card">
        <div class="settings-row">
          <label for="builder-club-select">النادي الأساسي:</label>
          <select id="builder-club-select" class="sort-select" style="height:38px;">
            ${clubOptions.map((c) => `<option value="${c.key}" ${state.builder.clubKey === c.key ? 'selected' : ''}>${c.label}</option>`).join('')}
          </select>
        </div>

        <div class="settings-row">
          <label for="builder-formation-select">الخطة التكتيكية:</label>
          <select id="builder-formation-select" class="sort-select" style="height:38px;">
            ${Object.keys(FORMATION_SLOTS).map((f) => `<option value="${f}" ${state.builder.formation === f ? 'selected' : ''}>${f}</option>`).join('')}
          </select>
        </div>

        <div class="settings-row">
          <label for="builder-color-input">لون القميص:</label>
          <input type="color" id="builder-color-input" value="${escapeHtml(state.builder.kitColor)}" style="width:100%;height:38px;border:1px solid var(--border-subtle);border-radius:8px;background:var(--bg-elevated);" />
        </div>

        <hr style="border:0;border-top:1px solid var(--border-subtle);margin:4px 0;">

        <div class="settings-row">
          <label for="builder-player-name">تعديل اللاعب المحدد (<span id="builder-pos-label">${escapeHtml(slots[selIdx]?.pos || '')}</span>):</label>
          <div style="display:flex;gap:8px;">
            <input type="number" id="builder-player-num" min="1" max="99" class="pred-score-input tabular" style="width:62px;height:38px;" value="${selPlayer.num}" />
            <input type="text" id="builder-player-name" class="input-field" style="min-width:0;" value="${escapeHtml(selPlayer.name)}" />
          </div>
          <small style="color:var(--text-muted);">اضغط على أي لاعب فوق الملعب لتعديل اسمه ورقمه فوراً.</small>
        </div>

        <button type="button" class="secondary-btn" id="builder-save-btn">💾 حفظ في تشكيلاتي</button>
        <button type="button" class="primary-btn" id="builder-share-comm-btn">📣 نشر التشكيلة في المجتمع</button>

        ${
          savedList.length > 0
            ? `
          <div style="margin-top:8px;">
            <strong style="font-size:0.84rem;display:block;margin-bottom:6px;">التشكيلات المحفوظة (${savedList.length}):</strong>
            ${savedList
              .slice(0, 3)
              .map((s) => `<div class="mini-badge" style="margin:2px;">${escapeHtml(s.clubName)} (${escapeHtml(s.formation)})</div>`)
              .join('')}
          </div>
        `
            : ''
        }
      </div>

      <div class="builder-pitch-card">
        <svg class="pitch-lines-svg" viewBox="0 0 600 800" preserveAspectRatio="none" aria-hidden="true">
          <rect x="20" y="20" width="560" height="760" fill="none" stroke="rgba(255,255,255,0.36)" stroke-width="3" />
          <line x1="20" y1="400" x2="580" y2="400" stroke="rgba(255,255,255,0.36)" stroke-width="3" />
          <circle cx="300" cy="400" r="65" fill="none" stroke="rgba(255,255,255,0.36)" stroke-width="3" />
          <rect x="140" y="650" width="320" height="130" fill="none" stroke="rgba(255,255,255,0.36)" stroke-width="3" />
          <rect x="140" y="20" width="320" height="130" fill="none" stroke="rgba(255,255,255,0.36)" stroke-width="3" />
        </svg>

        ${slots
          .map((slot, idx) => {
            const p = state.builder.players[idx] || { num: idx + 1, name: 'لاعب' };
            // Vertical pitch: GK at bottom (y=88%), attackers at top (y=16%)
            const topPct = 98 - slot.x;
            const leftPct = slot.y;
            const isSelected = idx === selIdx;
            return `
              <button
                type="button"
                class="pitch-player-node"
                data-action="select-builder-slot"
                data-idx="${idx}"
                style="left:${leftPct}%;top:${topPct}%;border:none;background:transparent;padding:0;width:96px;"
              >
                <span
                  class="player-jersey-circle tabular"
                  style="width:42px;height:42px;font-size:0.9rem;background:${escapeHtml(state.builder.kitColor)};${isSelected ? 'outline:3px solid #facc15;outline-offset:2px;' : ''}"
                >${p.num}</span>
                <span class="player-pitch-name" style="font-size:0.75rem;">${escapeHtml(p.name)}</span>
              </button>
            `;
          })
          .join('')}
      </div>
    </div>
  `;
}

// ============================================================================
// Settings Modal (Timezone, 12/24h, Hidden Leagues, Simulator, API-Football Key)
// ============================================================================

function openSettingsModal() {
  const hiddenList = state.prefs.hiddenLeagues;
  settingsBody.innerHTML = `
    <div style="padding:18px;">
      <div class="settings-row">
        <label for="cfg-timezone">المنطقة الزمنية:</label>
        <select id="cfg-timezone" class="sort-select" style="height:38px;">
          ${TIMEZONES.map((tz) => `<option value="${tz.id}" ${state.prefs.timezone === tz.id ? 'selected' : ''}>${escapeHtml(tz.label)}</option>`).join('')}
        </select>
      </div>

      <div class="settings-row">
        <label for="cfg-time-format">صيغة الوقت:</label>
        <select id="cfg-time-format" class="sort-select" style="height:38px;">
          <option value="12" ${!state.prefs.use24h ? 'selected' : ''}>12 ساعة (صباحاً / مساءً)</option>
          <option value="24" ${state.prefs.use24h ? 'selected' : ''}>24 ساعة</option>
        </select>
      </div>

      <div class="settings-row">
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
          <input type="checkbox" id="cfg-sim-toggle" ${state.prefs.simulatorEnabled ? 'checked' : ''} />
          <span>تفعيل محاكي البث المباشر التلقائي (أهداف وإنذارات ونزول التشكيلات تلقائياً)</span>
        </label>
      </div>

      <div class="settings-row">
        <label for="cfg-apifootball-key">مفتاح API-Football الاختياري (لجلب +1,200 بطولة مباشرة بحسابك):</label>
        <input
          type="password"
          id="cfg-apifootball-key"
          class="input-field"
          placeholder="اتركه فارغاً لاستخدام التغذية المفتوحة المجانية + المحاكي"
          value="${escapeHtml(state.prefs.apiFootballKey || '')}"
        />
        <small style="color:var(--text-muted);">يحفظ في متصفحك فقط ولا يُرسل لأي طرف ثالث.</small>
      </div>

      <div class="settings-row">
        <label>البطولات المخفية (${hiddenList.length}):</label>
        ${
          hiddenList.length === 0
            ? '<span style="font-size:0.84rem;color:var(--text-muted);">لا توجد بطولات مخفية حالياً.</span>'
            : `<div style="display:flex;flex-wrap:wrap;gap:6px;">
                ${hiddenList
                  .map((id) => {
                    const meta = translateLeagueMeta(id);
                    return `<button type="button" class="league-action-btn" data-action="unhide-league" data-league-id="${escapeHtml(id)}">إعادة إظهار: ${escapeHtml(meta.name)}</button>`;
                  })
                  .join('')}
              </div>`
        }
      </div>

      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px;">
        <button type="button" class="primary-btn" id="cfg-save-btn">حفظ الإعدادات وتطبيقها</button>
      </div>
    </div>
  `;
  settingsModal.classList.remove('hidden');
}

// ============================================================================
// Global Search Dropdown
// ============================================================================

const searchInput = document.getElementById('global-search-input');
const searchDropdown = document.getElementById('search-dropdown');

function updateSearchDropdown(raw) {
  const q = String(raw || '').trim().toLowerCase();
  if (!q) {
    searchDropdown.classList.add('hidden');
    return;
  }

  const matches = dataEngine
    .getMatches()
    .filter((m) => `${m.home.name} ${m.home.enName} ${m.away.name} ${m.away.enName}`.toLowerCase().includes(q))
    .slice(0, 5);

  const leagues = Object.values(LEAGUES_META)
    .filter((l) => l.name.toLowerCase().includes(q) || l.country.toLowerCase().includes(q))
    .slice(0, 4);

  if (matches.length === 0 && leagues.length === 0) {
    searchDropdown.innerHTML = '<div class="search-section-label">لا توجد نتائج مطابقة</div>';
  } else {
    searchDropdown.innerHTML = `
      ${
        matches.length > 0
          ? `<div class="search-section-label">المباريات</div>
             ${matches
               .map(
                 (m) => `
               <button type="button" class="search-item" data-action="open-match" data-match-id="${escapeHtml(m.id)}">
                 <span>${escapeHtml(m.home.name)} × ${escapeHtml(m.away.name)}</span>
                 <span class="search-item-sub">${escapeHtml(translateLeagueMeta(m.leagueId).name)}</span>
               </button>
             `
               )
               .join('')}`
          : ''
      }
      ${
        leagues.length > 0
          ? `<div class="search-section-label">البطولات</div>
             ${leagues
               .map(
                 (l) => `
               <button type="button" class="search-item" data-action="search-filter-text" data-query="${escapeHtml(l.name)}">
                 <span>${l.flag} ${escapeHtml(l.name)}</span>
                 <span class="search-item-sub">${escapeHtml(l.country)}</span>
               </button>
             `
               )
               .join('')}`
          : ''
      }
    `;
  }
  searchDropdown.classList.remove('hidden');
}

// ============================================================================
// Event Listeners & Delegation
// ============================================================================

document.addEventListener('click', (e) => {
  const navTarget = e.target.closest('[data-nav]');
  if (navTarget) {
    e.preventDefault();
    if (navTarget.dataset.closeMc) matchCenterModal.classList.add('hidden');
    setActiveTab(navTarget.dataset.nav);
    return;
  }

  const quickSearch = e.target.closest('[data-quick-search]');
  if (quickSearch) {
    state.searchQuery = quickSearch.dataset.quickSearch || '';
    if (searchInput) searchInput.value = state.searchQuery;
    setActiveTab('matches');
    return;
  }

  const actionEl = e.target.closest('[data-action]');
  if (actionEl) {
    if (actionEl.dataset.stopProp) e.stopPropagation();
    const act = actionEl.dataset.action;

    if (act === 'open-match') {
      if (actionEl.dataset.closeVp) {
        videoPlayerBody.innerHTML = '';
        videoPlayerModal.classList.add('hidden');
      }
      searchDropdown?.classList.add('hidden');
      openMatchCenter(actionEl.dataset.matchId);
      return;
    }

    if (act === 'play-video') {
      openVideoPlayer(actionEl.dataset.videoId);
      return;
    }

    if (act === 'select-date') {
      state.selectedDate = actionEl.dataset.date;
      state.searchQuery = '';
      if (searchInput) searchInput.value = '';
      dataEngine.syncAllFeeds(state.selectedDate);
      renderMatchesView();
      return;
    }

    if (act === 'status-filter') {
      state.statusFilter = actionEl.dataset.val;
      renderMatchesView();
      return;
    }

    if (act === 'region-filter') {
      state.regionFilter = actionEl.dataset.val;
      renderMatchesView();
      return;
    }

    if (act === 'pin-league') {
      const lid = actionEl.dataset.leagueId;
      if (state.prefs.pinnedLeagues.includes(lid)) {
        state.prefs.pinnedLeagues = state.prefs.pinnedLeagues.filter((x) => x !== lid);
      } else {
        state.prefs.pinnedLeagues.push(lid);
      }
      savePrefs();
      renderMatchesView();
      return;
    }

    if (act === 'hide-league') {
      const lid = actionEl.dataset.leagueId;
      if (!state.prefs.hiddenLeagues.includes(lid)) {
        state.prefs.hiddenLeagues.push(lid);
        savePrefs();
        renderMatchesView();
      }
      return;
    }

    if (act === 'unhide-league') {
      const lid = actionEl.dataset.leagueId;
      state.prefs.hiddenLeagues = state.prefs.hiddenLeagues.filter((x) => x !== lid);
      savePrefs();
      openSettingsModal();
      if (state.activeTab === 'matches') renderMatchesView();
      return;
    }

    if (act === 'toggle-fav-match') {
      const h = actionEl.dataset.home;
      const a = actionEl.dataset.away;
      if (state.prefs.favoriteTeams.includes(h) || state.prefs.favoriteTeams.includes(a)) {
        state.prefs.favoriteTeams = state.prefs.favoriteTeams.filter((t) => t !== h && t !== a);
      } else {
        state.prefs.favoriteTeams.push(h);
      }
      savePrefs();
      renderMatchesView();
      return;
    }

    if (act === 'mc-tab') {
      state.openMatchTab = actionEl.dataset.tab;
      renderMatchCenterModal();
      return;
    }

    if (act === 'vote-poll') {
      communityEngine.votePoll(actionEl.dataset.pollId, actionEl.dataset.optionId);
      renderCurrentView();
      return;
    }

    if (act === 'vote-motm') {
      communityEngine.voteMotm(actionEl.dataset.matchId, actionEl.dataset.player);
      renderMatchCenterModal();
      return;
    }

    if (act === 'hl-filter') {
      state.highlightsLeagueFilter = actionEl.dataset.val;
      renderHighlightsView();
      return;
    }

    if (act === 'comm-tag') {
      state.communityTagFilter = actionEl.dataset.val;
      renderCommunityView();
      return;
    }

    if (act === 'like-post') {
      communityEngine.toggleLikePost(actionEl.dataset.postId);
      renderCommunityView();
      return;
    }

    if (act === 'toggle-replies') {
      const pid = actionEl.dataset.postId;
      state.openRepliesForPost[pid] = !state.openRepliesForPost[pid];
      renderCommunityView();
      return;
    }

    if (act === 'report-post') {
      const hidden = communityEngine.reportPost(actionEl.dataset.postId);
      showToast({
        title: hidden ? 'تم إخفاء المشاركة تلقائياً' : 'تم تسجيل البلاغ',
        body: hidden
          ? 'تم إخفاء المحتوى لتجاوزه الحد المسموح من البلاغات.'
          : 'شكراً لمساهمتك في الحفاظ على مجتمع رياضي محترم.',
      });
      renderCommunityView();
      return;
    }

    if (act === 'open-fan-profile') {
      openFanProfileModal(actionEl.dataset.authorId);
      return;
    }

    if (act === 'standings-league') {
      state.standingsLeagueId = actionEl.dataset.val;
      renderStandingsView();
      return;
    }

    if (act === 'select-builder-slot') {
      state.builder.selectedIndex = Number(actionEl.dataset.idx);
      renderLineupBuilderView();
      return;
    }

    if (act === 'search-filter-text') {
      state.searchQuery = actionEl.dataset.query || '';
      if (searchInput) searchInput.value = state.searchQuery;
      searchDropdown?.classList.add('hidden');
      setActiveTab('matches');
      return;
    }
  }

  if (e.target.id === 'reset-matches-filters-btn') {
    state.selectedDate = getDateKeyOffset(0);
    state.statusFilter = 'all';
    state.regionFilter = 'all';
    state.sortBy = 'league';
    state.searchQuery = '';
    if (searchInput) searchInput.value = '';
    renderMatchesView();
  } else if (e.target.id === 'manual-sync-btn') {
    dataEngine.syncAllFeeds(state.selectedDate);
    showToast({ title: 'جاري المزامنة الفورية', body: 'يتم الآن جلب أحدث النتائج والتشكيلات من المصادر الحية.' });
  } else if (e.target.id === 'builder-save-btn') {
    const clubLabel = document.getElementById('builder-club-select')?.selectedOptions?.[0]?.text || 'فريقي';
    communityEngine.saveCustomLineup({
      clubName: clubLabel,
      formation: state.builder.formation,
      players: state.builder.players.map((p) => `${p.num} ${p.name}`),
    });
    showToast({ title: 'تم حفظ التشكيلة', body: `تم حفظ تشكيلة ${clubLabel} (${state.builder.formation}) بنجاح.` });
    renderLineupBuilderView();
  } else if (e.target.id === 'builder-share-comm-btn') {
    const clubLabel = document.getElementById('builder-club-select')?.selectedOptions?.[0]?.text || 'فريقي';
    const res = communityEngine.addPost(
      `شاركتكم تشكيلتي المقترحة لنادي ${clubLabel} بخطة ${state.builder.formation}. ما تقييمكم لها؟`,
      'تشكيلات الأعضاء',
      {
        clubName: clubLabel,
        formation: state.builder.formation,
        players: state.builder.players.map((p) => p.name),
      }
    );
    if (res.ok) {
      showToast({ title: 'تم النشر في المجتمع!', body: 'ظهرت تشكيلتك الآن في ساحة الجماهير العامة.' });
      setActiveTab('community');
    }
  } else if (e.target.id === 'cfg-save-btn') {
    state.prefs.timezone = document.getElementById('cfg-timezone')?.value || 'Africa/Cairo';
    state.prefs.use24h = document.getElementById('cfg-time-format')?.value === '24';
    state.prefs.simulatorEnabled = Boolean(document.getElementById('cfg-sim-toggle')?.checked);
    state.prefs.apiFootballKey = document.getElementById('cfg-apifootball-key')?.value?.trim() || '';
    savePrefs();
    applyThemeAndHeaderMeta();
    settingsModal.classList.add('hidden');
    if (state.prefs.apiFootballKey) {
      dataEngine.syncAllFeeds(state.selectedDate);
    }
    renderCurrentView();
    showToast({ title: 'تم حفظ الإعدادات', body: 'تم تحديث التوقيت الزمني وإعدادات المزامنة بنجاح.' });
  }

  if (!e.target.closest('#global-search-wrap')) {
    searchDropdown?.classList.add('hidden');
  }
});

document.addEventListener('change', (e) => {
  if (e.target.id === 'date-picker-input') {
    state.selectedDate = e.target.value || getDateKeyOffset(0);
    dataEngine.syncAllFeeds(state.selectedDate);
    renderMatchesView();
  } else if (e.target.id === 'sort-matches-select') {
    state.sortBy = e.target.value;
    renderMatchesView();
  } else if (e.target.dataset.action === 'rate-player') {
    const { matchId, side, num } = e.target.dataset;
    if (e.target.value) {
      communityEngine.ratePlayer(matchId, side, Number(num), Number(e.target.value));
      renderMatchCenterModal();
    }
  } else if (e.target.id === 'builder-club-select') {
    initBuilderFromClub(e.target.value);
    renderLineupBuilderView();
  } else if (e.target.id === 'builder-formation-select') {
    state.builder.formation = e.target.value;
    renderLineupBuilderView();
  } else if (e.target.id === 'builder-color-input') {
    state.builder.kitColor = e.target.value;
    renderLineupBuilderView();
  }
});

document.addEventListener('input', (e) => {
  if (e.target.id === 'global-search-input') {
    state.searchQuery = e.target.value;
    updateSearchDropdown(state.searchQuery);
    if (state.activeTab === 'matches') renderMatchesView();
  } else if (e.target.id === 'builder-player-name' || e.target.id === 'builder-player-num') {
    const idx = state.builder.selectedIndex;
    if (state.builder.players[idx]) {
      const nameVal = document.getElementById('builder-player-name')?.value ?? '';
      const numVal = Number(document.getElementById('builder-player-num')?.value || 1);
      state.builder.players[idx] = { num: numVal, name: nameVal };
      const node = document.querySelector(`[data-action="select-builder-slot"][data-idx="${idx}"]`);
      if (node) {
        const jersey = node.querySelector('.player-jersey-circle');
        const label = node.querySelector('.player-pitch-name');
        if (jersey) jersey.textContent = String(numVal);
        if (label) label.textContent = nameVal || 'لاعب';
      }
    }
  }
});

document.addEventListener('submit', (e) => {
  if (e.target.id === 'yt-automatch-form') {
    e.preventDefault();
    const urlVal = document.getElementById('yt-url-input')?.value;
    const titleVal = document.getElementById('yt-title-input')?.value;
    const fb = document.getElementById('yt-match-feedback');
    const res = dataEngine.autoMatchYouTubeVideo({ urlOrId: urlVal, title: titleVal });
    if (!res.ok) {
      if (fb) {
        fb.className = 'moderation-error';
        fb.textContent = res.error;
      }
    } else {
      showToast({
        title: 'تم جلب فيديو يوتيوب وربطه!',
        body: res.matchedMatch
          ? `تم الربط تلقائياً بمباراة ${res.matchedMatch.home.name} × ${res.matchedMatch.away.name}`
          : 'تمت إضافة الملخص إلى قسم ملخصات يوتيوب.',
        matchId: res.matchedMatch?.id || null,
      });
      renderHighlightsView();
    }
  } else if (e.target.id === 'community-post-form') {
    e.preventDefault();
    const txt = document.getElementById('community-post-text')?.value;
    const tag = document.getElementById('community-post-tag')?.value;
    const errBox = document.getElementById('community-post-error');
    const res = communityEngine.addPost(txt, tag);
    if (!res.ok) {
      if (errBox) {
        errBox.textContent = res.reason;
        errBox.classList.remove('hidden');
      }
    } else {
      renderCommunityView();
    }
  } else if (e.target.classList.contains('reply-form')) {
    e.preventDefault();
    const pid = e.target.dataset.postId;
    const input = e.target.querySelector('input');
    const res = communityEngine.addReply(pid, input?.value);
    if (!res.ok) {
      showToast({ title: 'تنبيه الحماية التلقائية', body: res.reason });
    } else {
      renderCommunityView();
    }
  } else if (e.target.id === 'mc-comment-form') {
    e.preventDefault();
    const mid = e.target.dataset.matchId;
    const input = document.getElementById('mc-comment-input');
    const errBox = document.getElementById('mc-comment-error');
    const res = communityEngine.addMatchComment(mid, input?.value);
    if (!res.ok) {
      if (errBox) {
        errBox.textContent = res.reason;
        errBox.classList.remove('hidden');
      }
    } else {
      renderMatchCenterModal();
    }
  } else if (e.target.classList.contains('prediction-form')) {
    e.preventDefault();
    const mid = e.target.dataset.matchId;
    const h = e.target.querySelector('[name="homeGoals"]')?.value;
    const a = e.target.querySelector('[name="awayGoals"]')?.value;
    communityEngine.savePrediction(mid, h, a);
    showToast({ title: 'تم حفظ التوقع!', body: `تم تسجيل توقعك (${h} - ${a}) بنجاح.` });
    renderPredictionsView();
  }
});

// Header Controls & Modal Closers
document.getElementById('theme-toggle-btn')?.addEventListener('click', () => {
  state.prefs.theme = state.prefs.theme === 'dark' ? 'light' : 'dark';
  savePrefs();
  applyThemeAndHeaderMeta();
});

document.getElementById('alerts-toggle-btn')?.addEventListener('click', async () => {
  if (!state.prefs.alertsEnabled && 'Notification' in window && Notification.permission === 'default') {
    try {
      await Notification.requestPermission();
    } catch {
      // ignore
    }
  }
  state.prefs.alertsEnabled = !state.prefs.alertsEnabled;
  savePrefs();
  applyThemeAndHeaderMeta();
  showToast({
    title: state.prefs.alertsEnabled ? 'تم تفعيل تنبيهات المباريات' : 'تم إيقاف التنبيهات',
    body: state.prefs.alertsEnabled
      ? 'سيصلك إشعار فوري عند تسجيل هدف أو إعلان التشكيل الرسمي.'
      : 'لن تظهر إشعارات المتصفح حالياً.',
  });
});

document.getElementById('settings-open-btn')?.addEventListener('click', openSettingsModal);
document.getElementById('sync-status-badge')?.addEventListener('click', openSettingsModal);

document.getElementById('mc-close-btn')?.addEventListener('click', () => {
  state.openMatchId = null;
  matchCenterModal.classList.add('hidden');
});

document.getElementById('vp-close-btn')?.addEventListener('click', () => {
  videoPlayerBody.innerHTML = '';
  videoPlayerModal.classList.add('hidden');
});

document.getElementById('fp-close-btn')?.addEventListener('click', () => {
  fanProfileModal.classList.add('hidden');
});

document.getElementById('settings-close-btn')?.addEventListener('click', () => {
  settingsModal.classList.add('hidden');
});

[matchCenterModal, videoPlayerModal, fanProfileModal, settingsModal].forEach((backdrop) => {
  backdrop?.addEventListener('click', (e) => {
    if (e.target === backdrop) {
      if (backdrop === videoPlayerModal) videoPlayerBody.innerHTML = '';
      if (backdrop === matchCenterModal) state.openMatchId = null;
      backdrop.classList.add('hidden');
    }
  });
});

// Keyboard accessibility for match rows & Esc
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    state.openMatchId = null;
    videoPlayerBody.innerHTML = '';
    [matchCenterModal, videoPlayerModal, fanProfileModal, settingsModal].forEach((m) => m?.classList.add('hidden'));
  } else if (e.key === 'Enter' && e.target.classList?.contains('match-row')) {
    openMatchCenter(e.target.dataset.matchId);
  }
});

// ============================================================================
// Initialize Application & Live Engine
// ============================================================================

applyThemeAndHeaderMeta();

const initialHash = window.location.hash.replace('#', '');
if (TAB_HASHES.includes(initialHash)) {
  state.activeTab = initialHash;
}

dataEngine.init(
  {
    onMatchesUpdated: () => {
      // Do not interrupt user typing in an input or textarea
      const activeTag = document.activeElement?.tagName;
      const typing = activeTag === 'INPUT' || activeTag === 'TEXTAREA';
      if (!typing && state.activeTab === 'matches') {
        renderMatchesView();
      }
      if (!typing && state.openMatchId && !matchCenterModal.classList.contains('hidden')) {
        if (state.openMatchTab !== 'community') {
          renderMatchCenterModal();
        }
      }
    },
    onLiveEvent: (ev) => {
      showToast(ev);
      sendBrowserNotification(ev.title, ev.body);
    },
    onSyncStatusChange: (syncState) => {
      const txt = document.getElementById('sync-status-text');
      if (txt) {
        txt.textContent = syncState.isSyncing ? 'جاري المزامنة...' : 'تحديث تلقائي';
      }
    },
  },
  () => state.prefs
);

setActiveTab(state.activeTab, false);
