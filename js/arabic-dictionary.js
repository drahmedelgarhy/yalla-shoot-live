// ============================================================================
// Arabic Localization Dictionary, Timezone Formatting & Deterministic SVG Crests
// ============================================================================

export const LEAGUES_META = {
  'uefa.champions': {
    id: 'uefa.champions',
    name: 'دوري أبطال أوروبا',
    country: 'أوروبا',
    region: 'global',
    flag: '🇪🇺',
    importance: 100,
    espnSlug: 'uefa.champions',
  },
  'egy.1': {
    id: 'egy.1',
    name: 'الدوري المصري الممتاز',
    country: 'مصر',
    region: 'arab',
    flag: '🇪🇬',
    importance: 98,
    espnSlug: null,
  },
  'ksa.1': {
    id: 'ksa.1',
    name: 'دوري روشن السعودي',
    country: 'السعودية',
    region: 'arab',
    flag: '🇸🇦',
    importance: 97,
    espnSlug: 'ksa.1',
  },
  'eng.1': {
    id: 'eng.1',
    name: 'الدوري الإنجليزي الممتاز',
    country: 'إنجلترا',
    region: 'global',
    flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    importance: 96,
    espnSlug: 'eng.1',
  },
  'esp.1': {
    id: 'esp.1',
    name: 'الدوري الإسباني',
    country: 'إسبانيا',
    region: 'global',
    flag: '🇪🇸',
    importance: 95,
    espnSlug: 'esp.1',
  },
  'caf.champions': {
    id: 'caf.champions',
    name: 'دوري أبطال أفريقيا',
    country: 'أفريقيا',
    region: 'arab',
    flag: '🌍',
    importance: 94,
    espnSlug: 'caf.champions',
  },
  'afc.champions': {
    id: 'afc.champions',
    name: 'دوري أبطال آسيا للنخبة',
    country: 'آسيا',
    region: 'arab',
    flag: '🌏',
    importance: 93,
    espnSlug: 'afc.champions',
  },
  'ita.1': {
    id: 'ita.1',
    name: 'الدوري الإيطالي',
    country: 'إيطاليا',
    region: 'global',
    flag: '🇮🇹',
    importance: 90,
    espnSlug: 'ita.1',
  },
  'ger.1': {
    id: 'ger.1',
    name: 'الدوري الألماني',
    country: 'ألمانيا',
    region: 'global',
    flag: '🇩🇪',
    importance: 89,
    espnSlug: 'ger.1',
  },
  'mar.1': {
    id: 'mar.1',
    name: 'الدوري المغربي الاحترافي',
    country: 'المغرب',
    region: 'arab',
    flag: '🇲🇦',
    importance: 86,
    espnSlug: null,
  },
  'alg.1': {
    id: 'alg.1',
    name: 'الرابطة المحترفة الجزائرية الأولى',
    country: 'الجزائر',
    region: 'arab',
    flag: '🇩🇿',
    importance: 85,
    espnSlug: null,
  },
  'tun.1': {
    id: 'tun.1',
    name: 'الرابطة التونسية المحترفة',
    country: 'تونس',
    region: 'arab',
    flag: '🇹🇳',
    importance: 84,
    espnSlug: null,
  },
  'qat.1': {
    id: 'qat.1',
    name: 'دوري نجوم قطر',
    country: 'قطر',
    region: 'arab',
    flag: '🇶🇦',
    importance: 83,
    espnSlug: null,
  },
  'irq.1': {
    id: 'irq.1',
    name: 'دوري نجوم العراق',
    country: 'العراق',
    region: 'arab',
    flag: '🇮🇶',
    importance: 82,
    espnSlug: null,
  },
  'kuw.1': {
    id: 'kuw.1',
    name: 'الدوري الكويتي الممتاز',
    country: 'الكويت',
    region: 'arab',
    flag: '🇰🇼',
    importance: 80,
    espnSlug: null,
  },
  'sdn.1': {
    id: 'sdn.1',
    name: 'الدوري السوداني الممتاز',
    country: 'السودان',
    region: 'arab',
    flag: '🇸🇩',
    importance: 78,
    espnSlug: null,
  },
};

export const TEAM_TRANSLATIONS = {
  // Egypt
  'al ahly': { name: 'الأهلي', abbr: 'أهل', primary: '#c8102e', secondary: '#ffffff' },
  'al ahly sc': { name: 'الأهلي', abbr: 'أهل', primary: '#c8102e', secondary: '#ffffff' },
  'zamalek': { name: 'الزمالك', abbr: 'زمل', primary: '#ffffff', secondary: '#d71920' },
  'zamalek sc': { name: 'الزمالك', abbr: 'زمل', primary: '#ffffff', secondary: '#d71920' },
  'pyramids': { name: 'بيراميدز', abbr: 'بير', primary: '#1d4ed8', secondary: '#38bdf8' },
  'pyramids fc': { name: 'بيراميدز', abbr: 'بير', primary: '#1d4ed8', secondary: '#38bdf8' },
  'smouha': { name: 'سموحة', abbr: 'سمح', primary: '#0284c7', secondary: '#ffffff' },
  'al masry': { name: 'المصري البورسعيدي', abbr: 'مصر', primary: '#15803d', secondary: '#ffffff' },
  'ismaily': { name: 'الإسماعيلي', abbr: 'إسم', primary: '#eab308', secondary: '#1d4ed8' },
  'zed fc': { name: 'نادي زد', abbr: 'زد', primary: '#047857', secondary: '#fbbf24' },
  'bank al ahly': { name: 'البنك الأهلي', abbr: 'بنك', primary: '#ea580c', secondary: '#1e293b' },
  'petrojet': { name: 'بتروجيت', abbr: 'بتر', primary: '#dc2626', secondary: '#1e3a8a' },
  'ghazl el mahalla': { name: 'غزل المحلة', abbr: 'غزل', primary: '#0ea5e9', secondary: '#ffffff' },

  // Saudi Arabia
  'al hilal': { name: 'الهلال', abbr: 'هلل', primary: '#0047bb', secondary: '#ffffff' },
  'al-hilal': { name: 'الهلال', abbr: 'هلل', primary: '#0047bb', secondary: '#ffffff' },
  'al nassr': { name: 'النصر', abbr: 'نصر', primary: '#facc15', secondary: '#1e3a8a' },
  'al-nassr': { name: 'النصر', abbr: 'نصر', primary: '#facc15', secondary: '#1e3a8a' },
  'al ittihad': { name: 'الاتحاد', abbr: 'اتح', primary: '#f59e0b', secondary: '#111827' },
  'al-ittihad': { name: 'الاتحاد', abbr: 'اتح', primary: '#f59e0b', secondary: '#111827' },
  'al ahli': { name: 'الأهلي السعودي', abbr: 'أهل', primary: '#059669', secondary: '#ffffff' },
  'al-ahli': { name: 'الأهلي السعودي', abbr: 'أهل', primary: '#059669', secondary: '#ffffff' },
  'al qadsiah': { name: 'القادسية', abbr: 'قدس', primary: '#e11d48', secondary: '#facc15' },
  'al shabab': { name: 'الشباب', abbr: 'شبب', primary: '#334155', secondary: '#f8fafc' },
  'al ettifaq': { name: 'الاتفاق', abbr: 'اتف', primary: '#16a34a', secondary: '#dc2626' },
  'al fateh': { name: 'الفتح', abbr: 'فتح', primary: '#15803d', secondary: '#ffffff' },
  'al taawoun': { name: 'التعاون', abbr: 'تعو', primary: '#eab308', secondary: '#0284c7' },

  // Maghreb & Arab
  'mc alger': { name: 'مولودية الجزائر', abbr: 'مول', primary: '#16a34a', secondary: '#dc2626' },
  'cr belouizdad': { name: 'شباب بلوزداد', abbr: 'بلز', primary: '#dc2626', secondary: '#ffffff' },
  'usm alger': { name: 'اتحاد العاصمة', abbr: 'اتح', primary: '#b91c1c', secondary: '#111827' },
  'js kabylie': { name: 'شبيبة القبائل', abbr: 'قبئ', primary: '#eab308', secondary: '#15803d' },
  'raja casablanca': { name: 'الرجاء الرياضي', abbr: 'رجء', primary: '#15803d', secondary: '#ffffff' },
  'raja ca': { name: 'الرجاء الرياضي', abbr: 'رجء', primary: '#15803d', secondary: '#ffffff' },
  'wydad ac': { name: 'الوداد الرياضي', abbr: 'ودد', primary: '#dc2626', secondary: '#ffffff' },
  'far rabat': { name: 'الجيش الملكي', abbr: 'جيش', primary: '#111827', secondary: '#dc2626' },
  'rs berkane': { name: 'نهضة بركان', abbr: 'برك', primary: '#ea580c', secondary: '#111827' },
  'esperance de tunis': { name: 'الترجي التونسي', abbr: 'ترج', primary: '#dc2626', secondary: '#facc15' },
  'club africain': { name: 'النادي الإفريقي', abbr: 'إفر', primary: '#b91c1c', secondary: '#ffffff' },
  'etoile du sahel': { name: 'النجم الساحلي', abbr: 'نجم', primary: '#dc2626', secondary: '#ffffff' },
  'al shorta': { name: 'الشرطة', abbr: 'شرط', primary: '#16a34a', secondary: '#ffffff' },
  'al zawraa': { name: 'الزوراء', abbr: 'زور', primary: '#f8fafc', secondary: '#1e293b' },
  'al quwa al jawiya': { name: 'القوة الجوية', abbr: 'جوي', primary: '#0284c7', secondary: '#ffffff' },
  'kuwait sc': { name: 'الكويت', abbr: 'كوت', primary: '#f8fafc', secondary: '#1e293b' },
  'al arabi kuwait': { name: 'العربي الكويتي', abbr: 'عرب', primary: '#15803d', secondary: '#ffffff' },
  'al fahaheel': { name: 'الفحيحيل', abbr: 'فحح', primary: '#dc2626', secondary: '#ffffff' },
  'al sadd': { name: 'السد', abbr: 'سد', primary: '#f8fafc', secondary: '#111827' },
  'al rayyan': { name: 'الريان', abbr: 'رين', primary: '#dc2626', secondary: '#111827' },
  'al duhail': { name: 'الدحيل', abbr: 'دحل', primary: '#b91c1c', secondary: '#94a3b8' },
  'al merrikh': { name: 'المريخ', abbr: 'مرخ', primary: '#dc2626', secondary: '#facc15' },
  'al hilal omdurman': { name: 'الهلال السوداني', abbr: 'هلل', primary: '#0284c7', secondary: '#ffffff' },

  // Europe & Global
  'real madrid': { name: 'ريال مدريد', abbr: 'ريل', primary: '#f8fafc', secondary: '#ca8a04' },
  'barcelona': { name: 'برشلونة', abbr: 'برش', primary: '#1d4ed8', secondary: '#be123c' },
  'fc barcelona': { name: 'برشلونة', abbr: 'برش', primary: '#1d4ed8', secondary: '#be123c' },
  'atletico madrid': { name: 'أتلتيكو مدريد', abbr: 'أتل', primary: '#dc2626', secondary: '#1e3a8a' },
  'sevilla': { name: 'إشبيلية', abbr: 'إشب', primary: '#ffffff', secondary: '#dc2626' },
  'real betis': { name: 'ريال بيتيس', abbr: 'بيت', primary: '#16a34a', secondary: '#ffffff' },
  'espanyol': { name: 'إسبانيول', abbr: 'إسب', primary: '#0284c7', secondary: '#ffffff' },
  'celta vigo': { name: 'سيلتا فيغو', abbr: 'سيل', primary: '#38bdf8', secondary: '#ffffff' },
  'liverpool': { name: 'ليفربول', abbr: 'ليفر', primary: '#c8102e', secondary: '#ffffff' },
  'manchester city': { name: 'مانشستر سيتي', abbr: 'سيتي', primary: '#38bdf8', secondary: '#1e3a8a' },
  'manchester united': { name: 'مانشستر يونايتد', abbr: 'يونا', primary: '#da291c', secondary: '#facc15' },
  'arsenal': { name: 'أرسنال', abbr: 'أرس', primary: '#ef0107', secondary: '#ffffff' },
  'chelsea': { name: 'تشيلسي', abbr: 'تشل', primary: '#034694', secondary: '#ffffff' },
  'tottenham hotspur': { name: 'توتنهام', abbr: 'توت', primary: '#f8fafc', secondary: '#132257' },
  'newcastle united': { name: 'نيوكاسل يونايتد', abbr: 'نيو', primary: '#111827', secondary: '#ffffff' },
  'aston villa': { name: 'أستون فيلا', abbr: 'فيل', primary: '#670e36', secondary: '#95bfe5' },
  'leeds united': { name: 'ليدز يونايتد', abbr: 'ليد', primary: '#f8fafc', secondary: '#1d4ed8' },
  'juventus': { name: 'يوفنتوس', abbr: 'يوف', primary: '#111827', secondary: '#ffffff' },
  'inter': { name: 'إنتر ميلان', abbr: 'إنت', primary: '#0068a8', secondary: '#111827' },
  'internazionale': { name: 'إنتر ميلان', abbr: 'إنت', primary: '#0068a8', secondary: '#111827' },
  'ac milan': { name: 'ميلان', abbr: 'ميل', primary: '#dc2626', secondary: '#111827' },
  'napoli': { name: 'نابولي', abbr: 'ناب', primary: '#0284c7', secondary: '#ffffff' },
  'atalanta': { name: 'أتالانتا', abbr: 'أتا', primary: '#1d4ed8', secondary: '#111827' },
  'as roma': { name: 'روما', abbr: 'روم', primary: '#881337', secondary: '#f59e0b' },
  'bayern munich': { name: 'بايرن ميونخ', abbr: 'باير', primary: '#dc052d', secondary: '#ffffff' },
  'borussia dortmund': { name: 'بوروسيا دورتموند', abbr: 'دور', primary: '#facc15', secondary: '#111827' },
  'bayer leverkusen': { name: 'باير ليفركوزن', abbr: 'ليف', primary: '#dc2626', secondary: '#111827' },
  'paris saint-germain': { name: 'باريس سان جيرمان', abbr: 'باري', primary: '#004170', secondary: '#da291c' },
  'benfica': { name: 'بنفيكا', abbr: 'بنف', primary: '#dc2626', secondary: '#ffffff' },
};

export const TIMEZONES = [
  { id: 'auto', label: 'تلقائي (توقيت جهازك)', short: 'تلقائي' },
  { id: 'Africa/Cairo', label: 'القاهرة (GMT+2/+3)', short: 'القاهرة' },
  { id: 'Asia/Riyadh', label: 'الرياض / مكة المكرمة (GMT+3)', short: 'الرياض' },
  { id: 'Asia/Dubai', label: 'دبي / أبوظبي (GMT+4)', short: 'دبي' },
  { id: 'Africa/Casablanca', label: 'الدار البيضاء / الجزائر / تونس (GMT+1)', short: 'المغرب العربي' },
  { id: 'UTC', label: 'التوقيت العالمي (UTC)', short: 'UTC' },
];

export function translateTeamName(rawName) {
  if (!rawName) return 'فريق';
  const normalized = String(rawName).trim().toLowerCase();
  if (TEAM_TRANSLATIONS[normalized]) {
    return TEAM_TRANSLATIONS[normalized].name;
  }
  for (const [key, val] of Object.entries(TEAM_TRANSLATIONS)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return val.name;
    }
  }
  return rawName;
}

export function getTeamVisualMeta(rawName, fallbackAbbr) {
  const normalized = String(rawName || '').trim().toLowerCase();
  if (TEAM_TRANSLATIONS[normalized]) {
    return TEAM_TRANSLATIONS[normalized];
  }
  for (const [key, val] of Object.entries(TEAM_TRANSLATIONS)) {
    if (normalized.includes(key)) {
      return val;
    }
  }
  // Deterministic color hash from name
  let hash = 0;
  for (let i = 0; i < normalized.length; i += 1) {
    hash = normalized.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash) % 360;
  const cleanText = String(rawName || 'FC').replace(/[^a-zA-Z\u0600-\u06FF]/g, '');
  const abbr = fallbackAbbr || cleanText.slice(0, 3) || 'نادي';
  return {
    name: rawName,
    abbr,
    primary: `hsl(${hue}, 62%, 40%)`,
    secondary: '#ffffff',
  };
}

export function translateLeagueMeta(slug, fallbackName) {
  if (slug && LEAGUES_META[slug]) return LEAGUES_META[slug];
  return {
    id: slug || 'other',
    name: fallbackName || 'بطولة دولية',
    country: 'دولي',
    region: 'global',
    flag: '⚽',
    importance: 70,
  };
}

export function renderTeamBadge(team, size = 28) {
  const meta = getTeamVisualMeta(team?.enName || team?.name, team?.abbr);
  const primary = team?.primary || meta.primary;
  const secondary = team?.secondary || meta.secondary;
  const abbr = (team?.abbr || meta.abbr || 'نادي').slice(0, 3);
  const textFill = primary.toLowerCase() === '#ffffff' || primary.toLowerCase() === '#f8fafc' ? '#0f172a' : '#ffffff';

  const svgMarkup = `
    <svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true">
      <path d="M18 3 L31 8 V18 C31 25.5 25.5 31 18 33.5 C10.5 31 5 25.5 5 18 V8 Z" fill="${primary}" stroke="${secondary}" stroke-width="2.2"/>
      <text x="18" y="21.5" text-anchor="middle" fill="${textFill}" font-family="Cairo, sans-serif" font-size="9.5" font-weight="800">${escapeHtml(abbr)}</text>
    </svg>
  `;

  if (team?.logoUrl) {
    return `
      <span class="team-crest" style="width:${size}px;height:${size}px">
        <img
          src="${escapeHtml(team.logoUrl)}"
          alt="${escapeHtml(team.name)}"
          loading="lazy"
          onerror="this.style.display='none';if(this.nextElementSibling){this.nextElementSibling.style.display='inline-flex';}"
        />
        <span style="display:none;align-items:center;justify-content:center;">${svgMarkup}</span>
      </span>
    `;
  }

  return `<span class="team-crest" style="width:${size}px;height:${size}px">${svgMarkup}</span>`;
}

export function resolveTimezone(tzSetting) {
  if (!tzSetting || tzSetting === 'auto') {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Cairo';
    } catch {
      return 'Africa/Cairo';
    }
  }
  return tzSetting;
}

export function getTimezoneShortLabel(tzSetting) {
  const found = TIMEZONES.find((t) => t.id === tzSetting);
  if (found) return found.short;
  return 'القاهرة';
}

export function formatMatchTime(isoUtc, tzSetting = 'Africa/Cairo', use24h = false) {
  try {
    const dt = new Date(isoUtc);
    const tz = resolveTimezone(tzSetting);
    return new Intl.DateTimeFormat('ar-EG', {
      timeZone: tz,
      hour: '2-digit',
      minute: '2-digit',
      hour12: !use24h,
    }).format(dt);
  } catch {
    return '20:00';
  }
}

export function formatDateArabic(dateKey) {
  try {
    const [y, m, d] = dateKey.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    return new Intl.DateTimeFormat('ar-EG', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(dt);
  } catch {
    return dateKey;
  }
}

export function getDateKeyOffset(offsetDays = 0) {
  const now = new Date();
  now.setDate(now.getDate() + offsetDays);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function makeIsoOnDate(dateKey, utcHour, utcMinute = 0) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, utcHour, utcMinute, 0)).toISOString();
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
