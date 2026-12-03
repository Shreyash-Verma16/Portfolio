// Vercel Serverless Function: /api/analytics
// Authenticates and fetches real YouTube and Instagram analytics server-side.
// Never exposes credentials to frontend code and never returns mock/sample fallback data.

import { applyApiSecurityHeaders, enforceRateLimit, sanitizeSecrets } from './_security.js';

const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';
const YOUTUBE_ANALYTICS_BASE = 'https://youtubeanalytics.googleapis.com/v2';
const GOOGLE_OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const FACEBOOK_GRAPH_BASE = 'https://graph.facebook.com/v21.0';
const INSTAGRAM_GRAPH_BASE = 'https://graph.instagram.com/v21.0';
const DEFAULT_YT_CHANNEL_ID = 'UC-n2JCyBM5b61_gSOdsQ3sA';

function toNumberOrNull(value) {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function sanitizeErrorMessage(message) {
  return sanitizeSecrets(message);
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(9000)
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const apiMsg = data?.error?.message || data?.error_description || `HTTP ${response.status}`;
    const err = new Error(sanitizeErrorMessage(apiMsg));
    err.statusCode = response.status;
    throw err;
  }

  return data;
}

async function fetchYouTubeOAuthAccessToken(clientId, clientSecret, refreshToken) {
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: 'refresh_token'
  });

  const tokenData = await fetchJson(GOOGLE_OAUTH_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString()
  });

  return tokenData?.access_token || null;
}

async function fetchYouTubeAnalyticsSeries(accessToken, days = 30) {
  const endDate = new Date().toISOString().slice(0, 10);
  const startDt = new Date();
  startDt.setUTCDate(startDt.getUTCDate() - (days - 1));
  const startDate = startDt.toISOString().slice(0, 10);

  const params = new URLSearchParams({
    ids: 'channel==MINE',
    startDate,
    endDate,
    metrics: 'views,subscribersGained,likes,comments,shares',
    dimensions: 'day',
    sort: 'day'
  });

  const report = await fetchJson(`${YOUTUBE_ANALYTICS_BASE}/reports?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });

  if (!Array.isArray(report?.rows)) return [];

  return report.rows.map((row) => {
    const views = toNumberOrNull(row[1]) ?? 0;
    const growth = toNumberOrNull(row[2]) ?? 0;
    const likes = toNumberOrNull(row[3]) ?? 0;
    const comments = toNumberOrNull(row[4]) ?? 0;
    const shares = toNumberOrNull(row[5]) ?? 0;
    return {
      date: String(row[0]),
      label: String(row[0]),
      views,
      growth,
      engagement: likes + comments + shares
    };
  });
}

async function getYouTubeData() {
  const apiKey = (process.env.YOUTUBE_API_KEY || process.env.YT_KEY || '').trim();
  const channelId = (process.env.YOUTUBE_CHANNEL_ID || process.env.YT_CHANNEL || DEFAULT_YT_CHANNEL_ID).trim();

  const oauthClientId = (process.env.YOUTUBE_CLIENT_ID || '').trim();
  const oauthClientSecret = (process.env.YOUTUBE_CLIENT_SECRET || '').trim();
  const oauthRefreshToken = (process.env.YOUTUBE_REFRESH_TOKEN || '').trim();

  if (!apiKey) {
    return {
      status: 'missing_credentials',
      error: 'YOUTUBE_API_KEY is not configured on the server.',
      requiredEnv: ['YOUTUBE_API_KEY'],
      profile: { name: null, handle: null, url: null, avatar: null },
      metrics: {
        channelName: null,
        totalViews: null,
        totalSubscribers: null,
        totalVideos: null,
        latestVideoViews: null,
        latestVideoTitle: null,
        latestVideoDate: null
      },
      series: [],
      seriesSource: null
    };
  }

  try {
    const channelUrl = `${YOUTUBE_API_BASE}/channels?part=snippet,statistics,contentDetails&id=${encodeURIComponent(channelId)}&key=${encodeURIComponent(apiKey)}`;
    const channelRes = await fetchJson(channelUrl);
    const channel = Array.isArray(channelRes?.items) ? channelRes.items[0] : null;

    if (!channel) {
      return {
        status: 'error',
        error: 'YouTube channel not found for configured YOUTUBE_CHANNEL_ID.',
        profile: { name: null, handle: null, url: null, avatar: null },
        metrics: {
          channelName: null,
          totalViews: null,
          totalSubscribers: null,
          totalVideos: null,
          latestVideoViews: null,
          latestVideoTitle: null,
          latestVideoDate: null
        },
        series: [],
        seriesSource: null
      };
    }

    const snippet = channel.snippet || {};
    const stats = channel.statistics || {};
    const uploadsPlaylistId = channel.contentDetails?.relatedPlaylists?.uploads || null;

    let latestVideoViews = null;
    let latestVideoTitle = null;
    let latestVideoDate = null;
    let latestVideos = [];
    let videoSeries = [];

    if (uploadsPlaylistId) {
      const playlistUrl = `${YOUTUBE_API_BASE}/playlistItems?part=contentDetails&playlistId=${encodeURIComponent(uploadsPlaylistId)}&maxResults=25&key=${encodeURIComponent(apiKey)}`;
      const playlistRes = await fetchJson(playlistUrl);
      const videoIds = (playlistRes?.items || [])
        .map((item) => item?.contentDetails?.videoId)
        .filter(Boolean);

      if (videoIds.length > 0) {
        const videosUrl = `${YOUTUBE_API_BASE}/videos?part=snippet,statistics&id=${encodeURIComponent(videoIds.join(','))}&key=${encodeURIComponent(apiKey)}`;
        const videosRes = await fetchJson(videosUrl);
        const videos = Array.isArray(videosRes?.items) ? videosRes.items : [];

        if (videos.length > 0) {
          latestVideoViews = toNumberOrNull(videos[0]?.statistics?.viewCount);
          latestVideoTitle = videos[0]?.snippet?.title || null;
          latestVideoDate = videos[0]?.snippet?.publishedAt ? String(videos[0].snippet.publishedAt).slice(0, 10) : null;
          latestVideos = videos.slice(0, 2).map((v) => ({
            id: v?.id || null,
            url: v?.id ? `https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}` : null,
            thumbnail:
              v?.snippet?.thumbnails?.maxres?.url ||
              v?.snippet?.thumbnails?.high?.url ||
              v?.snippet?.thumbnails?.medium?.url ||
              v?.snippet?.thumbnails?.default?.url ||
              null
          }));

          videoSeries = [...videos].reverse().map((v) => {
            const views = toNumberOrNull(v?.statistics?.viewCount) ?? 0;
            const likes = toNumberOrNull(v?.statistics?.likeCount) ?? 0;
            const comments = toNumberOrNull(v?.statistics?.commentCount) ?? 0;
            const publishedAt = v?.snippet?.publishedAt ? String(v.snippet.publishedAt).slice(0, 10) : '';
            const shortTitle = String(v?.snippet?.title || 'Video').slice(0, 42);
            return {
              date: publishedAt,
              label: publishedAt || shortTitle,
              title: shortTitle,
              views,
              growth: likes + comments,
              likes,
              comments
            };
          });
        }
      }
    }

    let analyticsSeries = [];
    let seriesSource = 'youtube_data_api_recent_videos';
    const notes = [];

    if (oauthClientId && oauthClientSecret && oauthRefreshToken) {
      try {
        const oauthToken = await fetchYouTubeOAuthAccessToken(oauthClientId, oauthClientSecret, oauthRefreshToken);
        if (oauthToken) {
          analyticsSeries = await fetchYouTubeAnalyticsSeries(oauthToken, 90);
          if (analyticsSeries.length > 0) {
            seriesSource = 'youtube_analytics_api_daily';
          }
        }
      } catch (analyticsErr) {
        notes.push(`YouTube Analytics OAuth error: ${sanitizeErrorMessage(analyticsErr.message)}`);
      }
    } else {
      notes.push('Showing per-video Views & Engagement from YouTube Data API v3. Add OAuth credentials for daily subscriber time-series.');
    }

    const customHandle = snippet.customUrl ? (snippet.customUrl.startsWith('@') ? snippet.customUrl : `@${snippet.customUrl}`) : null;

    return {
      status: 'ok',
      error: null,
      notes,
      profile: {
        name: snippet.title || null,
        handle: customHandle,
        url: `https://www.youtube.com/channel/${channelId}`,
        avatar: snippet.thumbnails?.medium?.url || snippet.thumbnails?.default?.url || null
      },
      metrics: {
        channelName: snippet.title || null,
        totalViews: toNumberOrNull(stats.viewCount),
        totalSubscribers: stats.hiddenSubscriberCount ? null : toNumberOrNull(stats.subscriberCount),
        totalVideos: toNumberOrNull(stats.videoCount),
        latestVideoViews,
        latestVideoTitle,
        latestVideoDate
      },
      latestVideos,
      series: analyticsSeries.length > 0 ? analyticsSeries : videoSeries,
      seriesSource
    };
  } catch (err) {
    return {
      status: 'error',
      error: sanitizeErrorMessage(err.message),
      profile: { name: null, handle: null, url: null, avatar: null },
      metrics: {
        channelName: null,
        totalViews: null,
        totalSubscribers: null,
        totalVideos: null,
        latestVideoViews: null,
        latestVideoTitle: null,
        latestVideoDate: null
      },
      series: [],
      seriesSource: null
    };
  }
}

async function getInstagramData() {
  const accessToken = (process.env.INSTAGRAM_ACCESS_TOKEN || '').trim();
  const explicitUserId = (process.env.INSTAGRAM_USER_ID || process.env.INSTAGRAM_IG_USER_ID || '').trim();

  if (!accessToken) {
    return {
      status: 'missing_credentials',
      error: 'INSTAGRAM_ACCESS_TOKEN is not configured on the server.',
      requiredEnv: ['INSTAGRAM_ACCESS_TOKEN'],
      profile: { username: null, url: null, avatar: null },
      metrics: {
        username: null,
        totalViews: null,
        totalFollowers: null,
        totalReels: null,
        latestReelViews: null,
        latestReelTitle: null,
        latestReelDate: null
      },
      series: [],
      seriesSource: null
    };
  }

  const isInstagramLoginToken = accessToken.startsWith('IGAA');
  const graphBase = isInstagramLoginToken ? INSTAGRAM_GRAPH_BASE : FACEBOOK_GRAPH_BASE;
  const igHeaders = { Authorization: `Bearer ${accessToken}` };

  try {
    let igProfile = null;
    let igUserId = explicitUserId;

    if (isInstagramLoginToken) {
      const target = igUserId || 'me';
      igProfile = await fetchJson(
        `${INSTAGRAM_GRAPH_BASE}/${encodeURIComponent(target)}?fields=id,user_id,username,name,profile_picture_url,followers_count,media_count`,
        { headers: igHeaders }
      );
      igUserId = igProfile?.user_id || igProfile?.id || igUserId;
    } else {
      if (!igUserId) {
        const accountsRes = await fetchJson(
          `${FACEBOOK_GRAPH_BASE}/me/accounts?fields=id,name,instagram_business_account{id,username,name,profile_picture_url,followers_count,media_count}`,
          { headers: igHeaders }
        );
        const pageWithIg = Array.isArray(accountsRes?.data)
          ? accountsRes.data.find((p) => p?.instagram_business_account?.id)
          : null;

        if (!pageWithIg) {
          return {
            status: 'missing_permissions',
            error: 'Meta token is missing pages_show_list / Page selection or your Instagram Creator account is not linked to a Facebook Page.',
            requiredEnv: ['INSTAGRAM_USER_ID (or regenerate token with pages_show_list + pages_read_engagement, or use an Instagram Login IGAA token)'],
            profile: { username: null, url: null, avatar: null },
            metrics: {
              username: null,
              totalViews: null,
              totalFollowers: null,
              totalReels: null,
              latestReelViews: null,
              latestReelTitle: null,
              latestReelDate: null
            },
            series: [],
            seriesSource: null
          };
        }

        igProfile = pageWithIg.instagram_business_account;
        igUserId = igProfile.id;
      } else {
        // Explicit INSTAGRAM_USER_ID provided: skip /me/accounts and query /{igUserId} directly
        igProfile = await fetchJson(
          `${FACEBOOK_GRAPH_BASE}/${encodeURIComponent(igUserId)}?fields=id,username,followers_count,media_count`,
          { headers: igHeaders }
        );
      }
    }

    const mediaRes = await fetchJson(
      `${graphBase}/${encodeURIComponent(igUserId)}/media?fields=id,caption,media_type,media_product_type,permalink,thumbnail_url,media_url,timestamp,like_count,comments_count&limit=25`,
      { headers: igHeaders }
    );
    const mediaItems = Array.isArray(mediaRes?.data) ? mediaRes.data : [];
    const reels = mediaItems.filter((m) => m.media_product_type === 'REELS' || m.media_type === 'VIDEO');

    let latestReelViews = null;
    let latestReelTitle = null;
    let latestReelDate = null;
    let latestReel = null;

    if (reels.length > 0) {
      latestReelTitle = reels[0]?.caption ? String(reels[0].caption).split('\n')[0].slice(0, 60) : 'Latest Reel';
      latestReelDate = reels[0]?.timestamp ? String(reels[0].timestamp).slice(0, 10) : null;
      latestReel = {
        id: reels[0]?.id || null,
        url: reels[0]?.permalink || null,
        thumbnail: reels[0]?.thumbnail_url || reels[0]?.media_url || null
      };
      try {
        const mediaInsights = await fetchJson(
          `${graphBase}/${encodeURIComponent(reels[0].id)}/insights?metric=views`,
          { headers: igHeaders }
        );
        const viewsObj = (mediaInsights?.data || []).find((m) => m.name === 'views');
        latestReelViews = toNumberOrNull(viewsObj?.values?.[0]?.value);
      } catch {
        latestReelViews = null;
      }
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const sinceSec = nowSec - 28 * 24 * 60 * 60;
    let totalViews = null;
    let series = [];
    const notes = [];

    try {
      const [insightsRes, totalViewsRes] = await Promise.all([
        fetchJson(
          `${graphBase}/${encodeURIComponent(igUserId)}/insights?metric=reach&period=day&metric_type=time_series&since=${sinceSec}&until=${nowSec}`,
          { headers: igHeaders }
        ),
        fetchJson(
          `${graphBase}/${encodeURIComponent(igUserId)}/insights?metric=views&period=day&metric_type=total_value&since=${sinceSec}&until=${nowSec}`,
          { headers: igHeaders }
        ).catch(() => null)
      ]);

      const byDate = new Map();
      let viewsSum = 0;
      let hasViews = false;

      for (const metricObj of insightsRes?.data || []) {
        for (const pt of metricObj.values || []) {
          const dateKey = String(pt.end_time || '').slice(0, 10);
          if (!dateKey) continue;
          if (!byDate.has(dateKey)) {
            byDate.set(dateKey, { date: dateKey, label: dateKey, views: 0, growth: 0, likes: 0, comments: 0, shares: 0 });
          }
          const row = byDate.get(dateKey);
          const val = toNumberOrNull(pt.value) ?? 0;
          if (metricObj.name === 'reach' || metricObj.name === 'views') {
            row.views = val;
            viewsSum += val;
            hasViews = true;
          }
        }
      }

      const tvVal = toNumberOrNull(totalViewsRes?.data?.[0]?.total_value?.value);
      if (tvVal !== null) {
        totalViews = tvVal;
      } else if (hasViews) {
        totalViews = viewsSum;
      }
      series = Array.from(byDate.values())
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((row) => ({ ...row, growth: row.growth || (row.likes + row.comments + row.shares) }));
    } catch (insightsErr) {
      notes.push(`Instagram Insights unavailable: ${sanitizeErrorMessage(insightsErr.message)}`);
    }

    const usernameHandle = igProfile?.username ? `@${igProfile.username}` : null;

    return {
      status: 'ok',
      error: null,
      notes,
      profile: {
        name: igProfile?.name || usernameHandle,
        username: usernameHandle,
        url: igProfile?.username ? `https://www.instagram.com/${igProfile.username}/` : null,
        avatar: igProfile?.profile_picture_url || null
      },
      metrics: {
        username: usernameHandle,
        totalViews,
        totalFollowers: toNumberOrNull(igProfile?.followers_count),
        totalReels: reels.length > 0 ? reels.length : toNumberOrNull(igProfile?.media_count),
        latestReelViews,
        latestReelTitle,
        latestReelDate
      },
      latestReel,
      series,
      seriesSource: series.length > 0 ? 'instagram_graph_api_insights' : null
    };
  } catch (err) {
    const cleanErr = sanitizeErrorMessage(err.message);
    const notes = [];
    if (/api access blocked|cannot call api for app/i.test(cleanErr)) {
      notes.push('Meta rejected this token with OAuthException code 200 ("API access blocked"). Check Meta for Developers app status/roles, or generate a fresh IGAA/EAA token.');
    }
    return {
      status: 'error',
      error: cleanErr,
      notes,
      profile: { username: null, url: null, avatar: null },
      metrics: {
        username: null,
        totalViews: null,
        totalFollowers: null,
        totalReels: null,
        latestReelViews: null,
        latestReelTitle: null,
        latestReelDate: null
      },
      series: [],
      seriesSource: null
    };
  }
}

export default async function handler(req, res) {
  const originAllowed = applyApiSecurityHeaders(req, res, 'GET,OPTIONS');
  if (!originAllowed) {
    return res.status(403).json({ error: 'Origin not allowed.' });
  }
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed. Use GET.' });

  if (!enforceRateLimit(req, res, { prefix: 'analytics', max: 30, windowMs: 60_000 })) {
    return res.status(429).json({ error: 'Too many requests. Please try again shortly.' });
  }

  const [youtube, instagram] = await Promise.all([
    getYouTubeData(),
    getInstagramData()
  ]);

  return res.status(200).json({
    syncedAt: new Date().toISOString(),
    youtube,
    instagram
  });
}
