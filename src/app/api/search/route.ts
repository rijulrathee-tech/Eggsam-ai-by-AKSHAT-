import { NextResponse } from 'next/server';

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

// Scrape YouTube search results from ytInitialData embedded in HTML
async function youtubeSearch(topic: string): Promise<Array<{ id: string; title: string; channel: string; duration: string; views: string; url: string; thumbnail: string }>> {
  try {
    // Step 1: Warm up cookies by fetching YouTube homepage
    await fetch('https://www.youtube.com/', {
      headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' },
    });

    // Step 2: Search page
    const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(topic)}`;
    const r = await fetch(searchUrl, {
      headers: {
        'User-Agent': UA,
        'Accept-Language': 'en-US,en;q=0.9',
        'Cookie': '__Secure-YNID=; GPS=; YSC=; VISITOR_PRIVACY_METADATA=; __Secure-ROLLOUT_TOKEN=',
      },
    });

    const html = await r.text();

    // Parse ytInitialData from embedded JSON
    const match = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
    if (!match) return [];

    let data: any;
    try {
      data = JSON.parse(match[1]);
    } catch {
      return [];
    }

    const results: Array<{ id: string; title: string; channel: string; duration: string; views: string; url: string; thumbnail: string }> = [];

    function walk(obj: any) {
      if (!obj || typeof obj !== 'object') return;
      if ('videoRenderer' in obj) {
        const vr = obj.videoRenderer;
        const titleRuns = vr.title?.runs || [];
        const title = titleRuns.map((r: any) => r.text).join('');
        const channel = (vr.ownerText?.simpleText || vr.ownerText?.runs?.map((r: any) => r.text).join('')) || 'Unknown';
        const dur = vr.lengthText?.simpleText || '';
        const views = vr.viewCountText?.simpleText || '';
        const videoId = vr.videoId;
        if (videoId) {
          // Extract thumbnail URL from videoRenderer.thumbnail.thumbnails array
          let thumbnail = '';
          if (vr.thumbnail && vr.thumbnail.thumbnails && vr.thumbnail.thumbnails.length > 0) {
            // Get the highest quality thumbnail available
            const thumb = vr.thumbnail.thumbnails[vr.thumbnail.thumbnails.length - 1];
            thumbnail = thumb.url || '';
          }
          results.push({
            id: videoId,
            title,
            channel,
            duration: dur,
            views,
            url: `https://www.youtube.com/watch?v=${videoId}`,
            thumbnail,
          });
        }
      }
      // Recurse into all values
      for (const key in obj) {
        if (typeof obj[key] === 'object' && obj[key] !== null) walk(obj[key]);
      }
      // Recurse into arrays
      if (Array.isArray(obj)) {
        for (const item of obj) walk(item);
      }
    }

    walk(data);

    return results;
  } catch (e) {
    console.error('YouTube search error:', e);
    return [];
  }
}

// Web results: Wikipedia API (reliable) with DuckDuckGo as secondary.
// DuckDuckGo frequently returns a captcha/anomaly page from datacenter IPs,
// so Wikipedia is the primary source and we never depend on DDG alone.
async function webSearch(topic: string): Promise<Array<{ title: string; snippet: string; url: string; source: string }>> {
  const results: Array<{ title: string; snippet: string; url: string; source: string }> = [];

  // Primary: Wikipedia search API
  try {
    const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(topic)}&format=json&srlimit=5`;
    const r = await fetch(wikiUrl, {
      headers: {
        'User-Agent': 'EggsamAI/1.0 (educational exam prep app)',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    if (r.ok) {
      const j = await r.json();
      for (const item of (j.query?.search || []) as any[]) {
        results.push({
          title: item.title,
          snippet: (item.snippet || '').replace(/<[^>]+>/g, ''),
          url: `https://en.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/ /g, '_'))}`,
          source: 'Wikipedia',
        });
      }
    }
  } catch (e) {
    console.error('Wikipedia search error:', e);
  }

  // Secondary: DuckDuckGo lite (skip if it returns an anomaly page)
  try {
    const searchUrl = `https://lite.duckduckgo.com/lite/?q=${encodeURIComponent(topic)}`;
    const r = await fetch(searchUrl, {
      headers: {
        'User-Agent': UA,
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    if (r.ok) {
      const html = await r.text();
      // Only parse if we got actual results (not an anomaly page)
      if (!/anomaly|captcha/i.test(html)) {
        const links = [...html.matchAll(/<a[^>]+class="result-link"[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)];
        const snippets = [...html.matchAll(/class="result-snippet"[^>]*>([\s\S]*?)<\/a>/g)];
        for (let i = 0; i < links.length && i < 5; i++) {
          const url = links[i][1];
          const title = links[i][2].replace(/<[^>]+>/g, '').trim();
          const snippet = snippets[i]?.[1]?.replace(/<[^>]+>/g, '').trim() || '';
          if (title && url && !url.startsWith('//')) {
            results.push({
              title,
              snippet: snippet.slice(0, 300),
              url: url.startsWith('http') ? url : `https://${url.replace(/^\.?\//, '')}`,
              source: new URL(url).hostname.replace('www.', ''),
            });
          }
        }
      }
    }
  } catch (e) {
    console.error('DuckDuckGo search error:', e);
  }

  return results.slice(0, 8);
}

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const topic = searchParams.get('topic') || '';
    const examType = searchParams.get('examType') || 'JEE / NEET';

    if (!topic.trim()) {
      return NextResponse.json({ error: 'Topic required' }, { status: 400 });
    }

    // Run both searches in parallel (YouTube + web)
    const [youtubeResults, webResults] = await Promise.all([
      youtubeSearch(topic),
      webSearch(topic),
    ]);

    // Cap YouTube to a manageable number for the UI
    const topVideos = youtubeResults.slice(0, 10);

    return NextResponse.json({
      topic,
      examType,
      videoResults: topVideos.map(v => ({
        id: v.id,
        title: v.title,
        channel: v.channel,
        channelTitle: v.channel,
        thumbnail: v.thumbnail || `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
        duration: v.duration,
        views: v.views,
        relevanceScore: 95,
        url: v.url,
        embedUrl: `https://www.youtube.com/embed/${v.id}?rel=0&showinfo=0&controls=1`,
      })),
      webResults,
      // Backwards-compatible aliases
      youtube: topVideos,
      web: webResults,
    });
  } catch (e) {
    console.error('Search API error:', e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}