/**
 * Production Background Sync Worker (Node.js 22+)
 * 1) 15-second delta polling for all live matches from API-Football
 * 2) 75-minute pre-match automatic lineup watcher
 * 3) Zero-quota YouTube RSS monitor + YouTube Data API v3 embeddable verification
 *
 * Environment Variables:
 *   API_FOOTBALL_KEY=...
 *   YOUTUBE_API_KEY=...
 */

const API_FOOTBALL_KEY = process.env.API_FOOTBALL_KEY || '';
const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY || '';

const WHITELISTED_CHANNELS = [
  { channelId: 'UCs3i_y4f7-c3q7T4l3dZ1Xw', name: 'Kora Plus' },
  { channelId: 'UC4hG_p3nB5j8S_uQ3o2tGmw', name: 'Thmanyah Sports' },
  { channelId: 'UCJ5v_MCY6GNUBTO8-D3XoAg', name: 'beIN SPORTS' },
];

export async function syncLiveFixtures() {
  if (!API_FOOTBALL_KEY) {
    console.log('[sync] API_FOOTBALL_KEY not set — skipping live poll.');
    return [];
  }

  const res = await fetch('https://v3.football.api-sports.io/fixtures?live=all', {
    headers: { 'x-apisports-key': API_FOOTBALL_KEY },
  });
  if (!res.ok) throw new Error(`API-Football live error: ${res.status}`);
  const data = await res.json();
  const liveFixtures = data?.response || [];
  console.log(`[sync] Pulled ${liveFixtures.length} live matches in 1 API call.`);
  return liveFixtures;
}

export async function syncUpcomingLineups(upcomingFixtureIds = []) {
  if (!API_FOOTBALL_KEY || upcomingFixtureIds.length === 0) return [];
  const results = [];

  for (const fixtureId of upcomingFixtureIds) {
    const res = await fetch(`https://v3.football.api-sports.io/fixtures/lineups?fixture=${fixtureId}`, {
      headers: { 'x-apisports-key': API_FOOTBALL_KEY },
    });
    if (!res.ok) continue;
    const json = await res.json();
    if (Array.isArray(json?.response) && json.response.length === 2) {
      results.push({ fixtureId, lineups: json.response });
    }
  }
  console.log(`[lineups] Confirmed lineups for ${results.length} fixtures.`);
  return results;
}

export async function pollYouTubeChannelsRss() {
  const discovered = [];
  for (const ch of WHITELISTED_CHANNELS) {
    try {
      const rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${ch.channelId}`;
      const res = await fetch(rssUrl);
      if (!res.ok) continue;
      const xml = await res.text();
      const entryRegex = /<yt:videoId>([^<]+)<\/yt:videoId>[\s\S]*?<title>([^<]+)<\/title>/g;
      let match;
      while ((match = entryRegex.exec(xml)) !== null) {
        discovered.push({
          videoId: match[1],
          title: match[2],
          channelName: ch.name,
        });
      }
    } catch (err) {
      console.warn(`[youtube-rss] Error polling ${ch.name}:`, err.message);
    }
  }

  if (YOUTUBE_API_KEY && discovered.length > 0) {
    const ids = discovered.slice(0, 25).map((v) => v.videoId).join(',');
    const verifyRes = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?part=status,contentDetails&id=${ids}&key=${YOUTUBE_API_KEY}`
    );
    if (verifyRes.ok) {
      const verifyJson = await verifyRes.json();
      const embeddableIds = new Set(
        (verifyJson.items || []).filter((it) => it.status?.embeddable).map((it) => it.id)
      );
      return discovered.filter((d) => embeddableIds.has(d.videoId));
    }
  }
  return discovered;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log('YS Live Sync Worker ready.');
  setInterval(() => {
    syncLiveFixtures().catch((e) => console.error(e.message));
  }, 15000);
  setInterval(() => {
    pollYouTubeChannelsRss().catch((e) => console.error(e.message));
  }, 300000);
}
