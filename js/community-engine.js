// ============================================================================
// Safe Public Football Community Engine — Strictly NO Private Messages (No DMs)
// Features: Auto-Moderation, Public Posts, Live Polls, Match Comments,
// Fan Player Ratings, Match Predictions Leaderboard, and Shared Tactical Lineups
// ============================================================================

const STORAGE_KEY = 'ys_live_community_v1';

export const FAN_PROFILES = {
  'fan-ahmed': {
    id: 'fan-ahmed',
    name: 'أحمد المصري',
    handle: '@ahmed_tactics',
    club: 'الأهلي',
    badge: 'محلل تكتيكي',
    points: 420,
    bio: 'مهتم بتحليل خطط اللعب في الدوري المصري ودوري أبطال أفريقيا.',
  },
  'fan-saud': {
    id: 'fan-saud',
    name: 'سعود الهلالي',
    handle: '@saud_roshn',
    club: 'الهلال',
    badge: 'ملك التوقعات',
    points: 515,
    bio: 'متابع شغوف بدوري روشن السعودي ودوري أبطال آسيا للنخبة.',
  },
  'fan-youssef': {
    id: 'fan-youssef',
    name: 'يوسف المدريدي',
    handle: '@youssef_ucl',
    club: 'ريال مدريد',
    badge: 'ناشط متميز',
    points: 360,
    bio: 'تحليلات الليغا ودوري أبطال أوروبا لحظة بلحظة.',
  },
  'fan-me': {
    id: 'fan-me',
    name: 'أنت (عضو المنصة)',
    handle: '@pro_supporter',
    club: 'الأهلي',
    badge: 'عضو مؤسس',
    points: 190,
    bio: 'مشارك في غرف المباريات المباشرة ومسابقة التوقعات.',
  },
};

const BANNED_PROFANITY = [
  'غبي', 'حمار', 'كلب', 'تافه', 'قذر', 'وسخ', 'احمق', 'حقير', 'منحط', 'شتم', 'سافل',
];

const CONTACT_DM_PATTERNS = [
  /\b(?:\+?20|01[0125]\d{8}|05\d{8}|\d{10,14})\b/,
  /(?:wa\.me|whatsapp|t\.me|telegram|dm\s*me|واتساب|واتس|تيليجرام|تليجرام|راسلني\s*خاص|تعال\s*خاص|ابعت\s*خاص|على\s*الخاص)/i,
];

function createInitialState() {
  return {
    posts: [
      {
        id: 'post-1',
        authorId: 'fan-ahmed',
        tag: 'الدوري المصري',
        text: 'توازن خط وسط الأهلي بوجود مروان عطية وإمام عاشور منح الفريق سيطرة كاملة في الثلث الأخير. ما رأيكم في أداء وسام أبو علي حتى الآن؟',
        createdAt: 'منذ 18 دقيقة',
        likes: 34,
        likedByMe: false,
        reports: 0,
        replies: [
          {
            id: 'rep-1',
            authorId: 'fan-youssef',
            text: 'تحركات وسام أبو علي بدون كرة ممتازة جداً وتفتح المساحات للأجنحة.',
            createdAt: 'منذ 11 دقيقة',
          },
        ],
      },
      {
        id: 'post-2',
        authorId: 'fan-saud',
        tag: 'دوري روشن',
        text: 'كلاسيكو الهلال والاتحاد اليوم قمة فنية حقيقية؛ ضغط عالٍ من الطرفين وسرعة التحول الهجومي ستحسم النتيجة في الشوط الثاني.',
        createdAt: 'منذ 35 دقيقة',
        likes: 49,
        likedByMe: false,
        reports: 0,
        replies: [],
      },
      {
        id: 'post-3',
        authorId: 'fan-youssef',
        tag: 'تشكيلات الأعضاء',
        text: 'تشكيلتي المقترحة لريال مدريد في المباريات الكبيرة بالضغط العالي:',
        createdAt: 'منذ ساعة',
        likes: 27,
        likedByMe: false,
        reports: 0,
        lineupAttachment: {
          clubName: 'ريال مدريد',
          formation: '4-3-3',
          players: ['كورتوا', 'أرنولد', 'ميليتاو', 'روديغر', 'ميندي', 'تشواميني', 'فالفيردي', 'بيلينغهام', 'رودريغو', 'مبابي', 'فينيسيوس'],
        },
        replies: [],
      },
    ],
    polls: [
      {
        id: 'poll-1',
        question: 'من سيفوز بلقب دوري أبطال أوروبا هذا الموسم؟',
        votedOptionId: null,
        options: [
          { id: 'opt-1', label: 'ريال مدريد', votes: 142 },
          { id: 'opt-2', label: 'ليفربول', votes: 118 },
          { id: 'opt-3', label: 'برشلونة', votes: 96 },
          { id: 'opt-4', label: 'بايرن ميونخ / مانشستر سيتي', votes: 64 },
        ],
      },
      {
        id: 'poll-2',
        question: 'ما أفضل دوري عربي متابعةً هذا الموسم من حيث المنافسة؟',
        votedOptionId: null,
        options: [
          { id: 'opt-a', label: 'دوري روشن السعودي', votes: 184 },
          { id: 'opt-b', label: 'الدوري المصري الممتاز', votes: 179 },
          { id: 'opt-c', label: 'الدوري المغربي الاحترافي', votes: 73 },
        ],
      },
    ],
    matchComments: {
      'm-egy-ahly-zamalek-live': [
        { id: 'mc-1', authorId: 'fan-ahmed', text: 'هدف إمام عاشور عالمي! التمرير السريع في العمق صنع الفارق.', createdAt: 'الدقيقة 60' },
        { id: 'mc-2', authorId: 'fan-saud', text: 'مباراة مفتوحة وممتعة جداً، زيزو أخطر لاعب في الزمالك.', createdAt: 'الدقيقة 64' },
      ],
      'm-ksa-hilal-ittihad': [
        { id: 'mc-3', authorId: 'fan-saud', text: 'عرضيات كانسيلو لميتروفيتش سلاح فتاك في الكرات العالية.', createdAt: 'الدقيقة 22' },
      ],
    },
    fanRatings: {}, // { `${matchId}:${side}:${playerNum}`: { sum, count, myRating } }
    motmVotes: {}, // { matchId: { [playerName]: count, myVote } }
    predictions: {}, // { matchId: { homeGoals, awayGoals, submittedAt } }
    savedLineups: [],
  };
}

class CommunityEngine {
  constructor() {
    this.state = this.loadState();
  }

  loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return { ...createInitialState(), ...parsed };
      }
    } catch {
      // ignore storage errors
    }
    return createInitialState();
  }

  saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // ignore quota errors
    }
  }

  moderateContent(text) {
    const clean = String(text || '').trim();
    if (clean.length < 3) {
      return { ok: false, reason: 'المحتوى قصير جداً، اكتب 3 أحرف على الأقل.' };
    }
    if (clean.length > 500) {
      return { ok: false, reason: 'الحد الأقصى للنص 500 حرف.' };
    }
    for (const word of BANNED_PROFANITY) {
      if (clean.includes(word)) {
        return { ok: false, reason: 'تم حجب المشاركة تلقائياً لاحتوائها على ألفاظ غير لائقة حفاظاً على احترام المجتمع.' };
      }
    }
    for (const pattern of CONTACT_DM_PATTERNS) {
      if (pattern.test(clean)) {
        return {
          ok: false,
          reason: 'سياسة المجتمع الآمن: يُمنع نشر أرقام الهواتف أو طلب المراسلة الخاصة (واتساب/تيليجرام/خاص).',
        };
      }
    }
    return { ok: true };
  }

  getPosts(tagFilter = 'الكل') {
    const visible = this.state.posts.filter((p) => (p.reports || 0) < 3);
    if (tagFilter === 'الكل') return visible;
    return visible.filter((p) => p.tag === tagFilter);
  }

  addPost(text, tag = 'نقاش عام', lineupAttachment = null) {
    const mod = this.moderateContent(text);
    if (!mod.ok) return mod;

    const newPost = {
      id: `post-${Date.now()}`,
      authorId: 'fan-me',
      tag,
      text: text.trim(),
      createdAt: 'الآن',
      likes: 0,
      likedByMe: false,
      reports: 0,
      lineupAttachment,
      replies: [],
    };
    this.state.posts.unshift(newPost);
    FAN_PROFILES['fan-me'].points += 5;
    this.saveState();
    return { ok: true, post: newPost };
  }

  toggleLikePost(postId) {
    const post = this.state.posts.find((p) => p.id === postId);
    if (!post) return;
    post.likedByMe = !post.likedByMe;
    post.likes += post.likedByMe ? 1 : -1;
    this.saveState();
  }

  addReply(postId, text) {
    const mod = this.moderateContent(text);
    if (!mod.ok) return mod;
    const post = this.state.posts.find((p) => p.id === postId);
    if (!post) return { ok: false, reason: 'المنشور غير موجود.' };
    post.replies.push({
      id: `rep-${Date.now()}`,
      authorId: 'fan-me',
      text: text.trim(),
      createdAt: 'الآن',
    });
    this.saveState();
    return { ok: true };
  }

  reportPost(postId) {
    const post = this.state.posts.find((p) => p.id === postId);
    if (!post) return false;
    post.reports = (post.reports || 0) + 1;
    this.saveState();
    return post.reports >= 3;
  }

  getPolls() {
    return this.state.polls;
  }

  votePoll(pollId, optionId) {
    const poll = this.state.polls.find((p) => p.id === pollId);
    if (!poll || poll.votedOptionId === optionId) return;
    if (poll.votedOptionId) {
      const prev = poll.options.find((o) => o.id === poll.votedOptionId);
      if (prev && prev.votes > 0) prev.votes -= 1;
    }
    const target = poll.options.find((o) => o.id === optionId);
    if (target) {
      target.votes += 1;
      poll.votedOptionId = optionId;
      this.saveState();
    }
  }

  getMatchComments(matchId) {
    return this.state.matchComments[matchId] || [];
  }

  addMatchComment(matchId, text) {
    const mod = this.moderateContent(text);
    if (!mod.ok) return mod;
    if (!this.state.matchComments[matchId]) {
      this.state.matchComments[matchId] = [];
    }
    this.state.matchComments[matchId].unshift({
      id: `mc-${Date.now()}`,
      authorId: 'fan-me',
      text: text.trim(),
      createdAt: 'الآن',
    });
    FAN_PROFILES['fan-me'].points += 2;
    this.saveState();
    return { ok: true };
  }

  getPlayerRating(matchId, side, num, baseRating) {
    const key = `${matchId}:${side}:${num}`;
    const entry = this.state.fanRatings[key];
    if (!entry) return { avg: baseRating || 7.2, myRating: null, count: 14 };
    const totalSum = (baseRating || 7.2) * 14 + entry.sum;
    const totalCount = 14 + entry.count;
    return {
      avg: Number((totalSum / totalCount).toFixed(1)),
      myRating: entry.myRating,
      count: totalCount,
    };
  }

  ratePlayer(matchId, side, num, ratingValue) {
    const val = Math.max(1, Math.min(10, Number(ratingValue)));
    const key = `${matchId}:${side}:${num}`;
    const current = this.state.fanRatings[key] || { sum: 0, count: 0, myRating: null };
    if (current.myRating !== null) {
      current.sum = current.sum - current.myRating + val;
    } else {
      current.sum += val;
      current.count += 1;
    }
    current.myRating = val;
    this.state.fanRatings[key] = current;
    this.saveState();
  }

  getMotmData(matchId, starters = []) {
    if (!this.state.motmVotes[matchId]) {
      const seed = {};
      starters.slice(0, 4).forEach((p, idx) => {
        seed[p.name] = 28 - idx * 6;
      });
      this.state.motmVotes[matchId] = { counts: seed, myVote: null };
    }
    return this.state.motmVotes[matchId];
  }

  voteMotm(matchId, playerName) {
    const entry = this.getMotmData(matchId);
    if (entry.myVote && entry.counts[entry.myVote] > 0) {
      entry.counts[entry.myVote] -= 1;
    }
    entry.counts[playerName] = (entry.counts[playerName] || 0) + 1;
    entry.myVote = playerName;
    this.saveState();
  }

  getPrediction(matchId) {
    return this.state.predictions[matchId] || null;
  }

  savePrediction(matchId, homeGoals, awayGoals) {
    const h = Math.max(0, Math.min(20, parseInt(homeGoals, 10) || 0));
    const a = Math.max(0, Math.min(20, parseInt(awayGoals, 10) || 0));
    const isNew = !this.state.predictions[matchId];
    this.state.predictions[matchId] = {
      homeGoals: h,
      awayGoals: a,
      submittedAt: new Date().toISOString(),
    };
    if (isNew) {
      FAN_PROFILES['fan-me'].points += 10;
    }
    this.saveState();
    return this.state.predictions[matchId];
  }

  getLeaderboard() {
    const list = Object.values(FAN_PROFILES).map((p) => ({ ...p }));
    return list.sort((a, b) => b.points - a.points);
  }

  getSavedLineups() {
    return this.state.savedLineups;
  }

  saveCustomLineup(lineupObj) {
    this.state.savedLineups.unshift({
      ...lineupObj,
      id: `cl-${Date.now()}`,
      savedAt: 'الآن',
    });
    this.saveState();
  }

  getFanProfile(authorId) {
    return FAN_PROFILES[authorId] || FAN_PROFILES['fan-me'];
  }

  getPostsByAuthor(authorId) {
    return this.state.posts.filter((p) => p.authorId === authorId && (p.reports || 0) < 3);
  }
}

export const communityEngine = new CommunityEngine();
