/**
 * YouTube Service
 * Handles playlist URL validation, ID extraction, duration formatting,
 * and YouTube Data API v3 interactions with mock capability for offline development and testing.
 */

const ALLOWED_YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be'
]);

/**
 * Safely extracts and validates a YouTube Playlist ID from a URL or raw ID string.
 * Guards against SSRF and non-YouTube URLs.
 * @param {string} input - User-provided URL or playlist ID
 * @returns {string|null} - Validated playlist ID or null if invalid
 */
const extractPlaylistId = (input) => {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();

  // If directly provided as a valid playlist ID string (e.g., PL..., UU..., FL..., RD..., OLAK...)
  if (/^(PL|UU|FL|RD|OLAK)[a-zA-Z0-9_-]{10,64}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const url = new URL(trimmed);
    const hostname = url.hostname.toLowerCase().replace(/^www\./, '');

    // Ensure hostname is YouTube
    const isYouTube = ALLOWED_YOUTUBE_HOSTS.has(hostname) || hostname.endsWith('.youtube.com');
    if (!isYouTube) {
      return null;
    }

    // Extract 'list' query parameter
    const listId = url.searchParams.get('list');
    if (listId && /^[a-zA-Z0-9_-]{10,64}$/.test(listId)) {
      return listId;
    }

    return null;
  } catch (err) {
    // Not a valid URL and not a direct ID
    return null;
  }
};

/**
 * Safely extracts and validates a YouTube Video ID from watch, youtu.be, embed, or shorts URLs.
 * @param {string} input
 * @returns {string|null}
 */
const extractVideoId = (input) => {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const url = new URL(trimmed);
    const hostname = url.hostname.toLowerCase().replace(/^www\./, '');
    const isYouTube = ALLOWED_YOUTUBE_HOSTS.has(hostname) || hostname.endsWith('.youtube.com');
    if (!isYouTube) return null;

    if (hostname === 'youtu.be') {
      const id = url.pathname.replace(/^\/+/, '').split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    const vParam = url.searchParams.get('v');
    if (vParam) {
      const cleanV = vParam.trim().slice(0, 11);
      if (/^[a-zA-Z0-9_-]{11}$/.test(cleanV)) {
        return cleanV;
      }
    }

    const pathMatch = url.pathname.match(/^\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{11})/);
    if (pathMatch) {
      return pathMatch[1];
    }

    return null;
  } catch (_) {
    return null;
  }
};

/**
 * Parses an ISO 8601 duration string (e.g. 'PT1H15M33S') into total seconds and a formatted string.
 * @param {string} isoDuration
 * @returns {{ seconds: number, formatted: string }}
 */
const parseDuration = (isoDuration) => {
  if (!isoDuration || typeof isoDuration !== 'string') {
    return { seconds: 0, formatted: '00:00' };
  }

  const regex = /P(?:(\d+)D)?T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/;
  const matches = isoDuration.match(regex);

  if (!matches) {
    return { seconds: 0, formatted: '00:00' };
  }

  const days = parseInt(matches[1] || '0', 10);
  const hours = parseInt(matches[2] || '0', 10);
  const minutes = parseInt(matches[3] || '0', 10);
  const seconds = parseInt(matches[4] || '0', 10);

  const totalSeconds = days * 86400 + hours * 3600 + minutes * 60 + seconds;

  let formatted = '';
  if (hours > 0 || days > 0) {
    const totalHours = days * 24 + hours;
    formatted = `${totalHours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  } else {
    formatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  return { seconds: totalSeconds, formatted };
};

/**
 * Generates realistic mock course and lesson metadata for testing and offline/mock operation.
 * @param {string} playlistId
 * @returns {Object}
 */
const generateMockPlaylist = (playlistId) => {
  const mockLessons = [
    {
      videoId: 'bMknfKXIFA8',
      title: '01 - React 18 Fundamentals & Core Architecture',
      description: 'Understanding components, JSX rendering, and the Virtual DOM lifecycle.',
      thumbnailUrl: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=480&q=80',
      position: 1,
      durationSeconds: 1245,
      durationFormatted: '20:45'
    },
    {
      videoId: 'W6NZfCO5SIk',
      title: '02 - Modern JavaScript & TypeScript for Full-Stack Developers',
      description: 'Deep dive into closures, async/await, event loop, and strict TypeScript types.',
      thumbnailUrl: 'https://images.unsplash.com/photo-1579468118864-1b9ea3c0db4a?w=480&q=80',
      position: 2,
      durationSeconds: 1890,
      durationFormatted: '31:30'
    },
    {
      videoId: 'kJQP7kiw5Fk',
      title: '03 - Node.js Event Loop, Streams & Express Backend Mastery',
      description: 'Building robust RESTful APIs, middleware architecture, and non-blocking I/O.',
      thumbnailUrl: 'https://images.unsplash.com/photo-1627398242454-45a1465c2479?w=480&q=80',
      position: 3,
      durationSeconds: 2410,
      durationFormatted: '40:10'
    },
    {
      videoId: 'fBNz5xF-Kx4',
      title: '04 - Relational & NoSQL Database Design (MongoDB & PostgreSQL)',
      description: 'Designing normalized schemas, compound indexes, and aggregation pipelines.',
      thumbnailUrl: 'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?w=480&q=80',
      position: 4,
      durationSeconds: 1980,
      durationFormatted: '33:00'
    },
    {
      videoId: 'M576WGiDBdQ',
      title: '05 - System Design Principles: Caching, Load Balancing & CDN',
      description: 'High-level architecture design for scalable engineering systems and interviews.',
      thumbnailUrl: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=480&q=80',
      position: 5,
      durationSeconds: 2750,
      durationFormatted: '45:50'
    },
    {
      videoId: '71a22836780',
      title: '06 - Production Deployment: Docker Containers & CI/CD Pipelines',
      description: 'Containerizing full-stack web applications and orchestrating automated deployments.',
      thumbnailUrl: 'https://images.unsplash.com/photo-1607799279861-4dd421887fb3?w=480&q=80',
      position: 6,
      durationSeconds: 1620,
      durationFormatted: '27:00'
    }
  ];

  return {
    playlistId,
    title: 'Full Stack Engineering & System Design Mastery',
    description: 'Comprehensive curriculum covering modern frontend engineering, scalable Node.js backend services, database optimization, and cloud architecture.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&q=80',
    channelTitle: 'CareerPilot AI Academy',
    channelId: 'UC_careerpilot_mock_channel',
    lessons: mockLessons
  };
};

/**
 * Fetches playlist metadata and videos using YouTube Data API v3.
 * Supports pagination, batch duration lookups, and mock mode fallback.
 * @param {string} playlistId
 * @returns {Promise<Object>}
 */
const fetchPlaylistData = async (playlistId) => {
  const apiKey = process.env.YOUTUBE_API_KEY;
  const isMockAi = process.env.MOCK_AI === 'true';

  // If no API key configured or mock key, use mock generator
  if (!apiKey || apiKey === 'mock_key' || apiKey === 'your_youtube_data_api_key' || isMockAi) {
    console.log(`[YouTube Service] Using mock playlist provider for ID: ${playlistId}`);
    return generateMockPlaylist(playlistId);
  }

  const timeoutMs = 12000;

  // 1. Fetch Playlist Details
  const playlistEndpoint = `https://www.googleapis.com/youtube/v3/playlists?part=snippet,contentDetails&id=${encodeURIComponent(playlistId)}&key=${encodeURIComponent(apiKey)}`;
  
  let playlistRes;
  try {
    playlistRes = await fetch(playlistEndpoint, { signal: AbortSignal.timeout(timeoutMs) });
  } catch (networkErr) {
    throw new Error(`Failed to connect to YouTube API: ${networkErr.message}`);
  }

  if (!playlistRes.ok) {
    if (playlistRes.status === 403) {
      const errBody = await playlistRes.json().catch(() => ({}));
      const reason = errBody?.error?.errors?.[0]?.reason || 'quotaExceeded';
      if (reason === 'quotaExceeded') {
        throw new Error('YouTube Data API quota exceeded. Please try again later or check your API key quota.');
      }
      throw new Error(`YouTube API forbidden: ${errBody?.error?.message || 'Access denied'}`);
    }
    if (playlistRes.status === 404) {
      throw new Error('YouTube playlist not found. Ensure the URL is correct and the playlist is public.');
    }
    throw new Error(`YouTube API responded with status ${playlistRes.status}`);
  }

  const playlistData = await playlistRes.json();
  if (!playlistData.items || playlistData.items.length === 0) {
    throw new Error('Playlist not found or is private/unlisted. CareerPilot AI currently supports public playlists.');
  }

  const playlistItem = playlistData.items[0];
  const playlistSnippet = playlistItem.snippet;
  const courseTitle = playlistSnippet.title || 'Untitled Course';
  const courseDescription = playlistSnippet.description || '';
  const channelTitle = playlistSnippet.channelTitle || 'Unknown Channel';
  const channelId = playlistSnippet.channelId || '';
  const thumbnailUrl =
    playlistSnippet.thumbnails?.maxres?.url ||
    playlistSnippet.thumbnails?.standard?.url ||
    playlistSnippet.thumbnails?.high?.url ||
    playlistSnippet.thumbnails?.medium?.url ||
    playlistSnippet.thumbnails?.default?.url ||
    '';

  // 2. Fetch Playlist Items with Pagination (max 150 items for safety)
  const items = [];
  let nextPageToken = '';
  const MAX_PLAYLIST_ITEMS = 150;

  do {
    const pageParam = nextPageToken ? `&pageToken=${encodeURIComponent(nextPageToken)}` : '';
    const itemsEndpoint = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet,contentDetails&playlistId=${encodeURIComponent(playlistId)}&maxResults=50${pageParam}&key=${encodeURIComponent(apiKey)}`;

    const itemsRes = await fetch(itemsEndpoint, { signal: AbortSignal.timeout(timeoutMs) });
    if (!itemsRes.ok) {
      throw new Error(`Failed to fetch playlist items: HTTP ${itemsRes.status}`);
    }

    const itemsData = await itemsRes.json();
    if (itemsData.items && itemsData.items.length > 0) {
      items.push(...itemsData.items);
    }
    nextPageToken = itemsData.nextPageToken || '';
  } while (nextPageToken && items.length < MAX_PLAYLIST_ITEMS);

  if (items.length === 0) {
    throw new Error('This YouTube playlist does not contain any accessible videos.');
  }

  // 3. Filter accessible video items & extract video IDs
  const validItems = items.filter((item) => {
    const title = item.snippet?.title || '';
    const videoId = item.contentDetails?.videoId || item.snippet?.resourceId?.videoId;
    return videoId && title !== 'Private video' && title !== 'Deleted video';
  });

  if (validItems.length === 0) {
    throw new Error('No accessible or public videos were found in this playlist.');
  }

  const videoIds = validItems.map(
    (item) => item.contentDetails?.videoId || item.snippet?.resourceId?.videoId
  );

  // 4. Batch fetch video durations from Videos endpoint (in chunks of 50)
  const durationMap = new Map();
  for (let i = 0; i < videoIds.length; i += 50) {
    const chunk = videoIds.slice(i, i + 50);
    const videosEndpoint = `https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=${encodeURIComponent(chunk.join(','))}&key=${encodeURIComponent(apiKey)}`;
    try {
      const vRes = await fetch(videosEndpoint, { signal: AbortSignal.timeout(timeoutMs) });
      if (vRes.ok) {
        const vData = await vRes.json();
        if (vData.items) {
          vData.items.forEach((v) => {
            durationMap.set(v.id, v.contentDetails?.duration);
          });
        }
      }
    } catch (e) {
      console.warn('[YouTube Service] Could not fetch batch video durations:', e.message);
    }
  }

  // 5. Build structured lessons array
  const lessons = validItems.map((item, index) => {
    const videoId = item.contentDetails?.videoId || item.snippet?.resourceId?.videoId;
    const snippet = item.snippet || {};
    const thumb =
      snippet.thumbnails?.maxres?.url ||
      snippet.thumbnails?.standard?.url ||
      snippet.thumbnails?.high?.url ||
      snippet.thumbnails?.medium?.url ||
      snippet.thumbnails?.default?.url ||
      `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;

    const isoDur = durationMap.get(videoId);
    const { seconds: durationSeconds, formatted: durationFormatted } = parseDuration(isoDur);

    return {
      videoId,
      title: snippet.title || `Lesson ${index + 1}`,
      description: snippet.description || '',
      thumbnailUrl: thumb,
      position: index + 1,
      durationSeconds,
      durationFormatted
    };
  });

  return {
    playlistId,
    title: courseTitle,
    description: courseDescription,
    thumbnailUrl,
    channelTitle,
    channelId,
    lessons
  };
};

/**
 * Fetches metadata for a single YouTube video via YouTube Data API v3 or public oEmbed fallback.
 * @param {string} videoId
 * @returns {Promise<Object>}
 */
const fetchSingleVideoData = async (videoId) => {
  const apiKey = process.env.YOUTUBE_API_KEY;
  const isMockAi = process.env.MOCK_AI === 'true';
  const defaultThumb = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;

  if (apiKey && apiKey !== 'mock_key' && apiKey !== 'your_youtube_data_api_key' && !isMockAi) {
    const endpoint = `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=${encodeURIComponent(videoId)}&key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(endpoint, { signal: AbortSignal.timeout(12000) });
    if (res.ok) {
      const data = await res.json();
      const item = data.items?.[0];
      if (item) {
        const snippet = item.snippet || {};
        const thumb =
          snippet.thumbnails?.maxres?.url ||
          snippet.thumbnails?.standard?.url ||
          snippet.thumbnails?.high?.url ||
          snippet.thumbnails?.medium?.url ||
          defaultThumb;
        const { seconds: durationSeconds, formatted: durationFormatted } = parseDuration(
          item.contentDetails?.duration
        );
        const title = snippet.title || `YouTube Tutorial (${videoId})`;
        return {
          playlistId: `video_${videoId}`,
          title,
          description: snippet.description || '',
          thumbnailUrl: thumb,
          channelTitle: snippet.channelTitle || 'YouTube Creator',
          channelId: snippet.channelId || '',
          lessons: [
            {
              videoId,
              title,
              description: snippet.description || '',
              thumbnailUrl: thumb,
              position: 1,
              durationSeconds,
              durationFormatted
            }
          ]
        };
      }
    }
  }

  // Public oEmbed fallback (no API key required)
  let title = `YouTube Tutorial (${videoId})`;
  let channelTitle = 'YouTube';
  let thumbnailUrl = defaultThumb;

  if (process.env.NODE_ENV !== 'test') {
    try {
      const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`;
      const oRes = await fetch(oembedUrl, { signal: AbortSignal.timeout(5000) });
      if (oRes.ok) {
        const oData = await oRes.json();
        if (oData.title) title = oData.title;
        if (oData.author_name) channelTitle = oData.author_name;
        if (oData.thumbnail_url) thumbnailUrl = oData.thumbnail_url;
      }
    } catch (_) {
      // Offline / network fallback
    }
  }

  return {
    playlistId: `video_${videoId}`,
    title,
    description: 'Imported single YouTube tutorial video.',
    thumbnailUrl,
    channelTitle,
    channelId: '',
    lessons: [
      {
        videoId,
        title,
        description: `Watch and track progress for ${title}.`,
        thumbnailUrl,
        position: 1,
        durationSeconds: 1800,
        durationFormatted: '30:00'
      }
    ]
  };
};

module.exports = {
  extractPlaylistId,
  extractVideoId,
  parseDuration,
  fetchPlaylistData,
  fetchSingleVideoData,
  generateMockPlaylist
};
