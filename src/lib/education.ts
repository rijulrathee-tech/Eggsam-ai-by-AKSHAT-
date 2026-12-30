import { NextResponse } from 'next/server';

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

export interface WebResult {
  title: string;
  snippet: string;
  url: string;
  source: string;
}

/**
 * Search DuckDuckGo Lite via POST form body (works when GET is rate-limited).
 * Returns a small list of {title, snippet, url} pairs.
 */
async function duckDuckGoSearch(query: string): Promise<WebResult[]> {
  try {
    const r = await fetch('https://lite.duckduckgo.com/lite/', {
      method: 'POST',
      headers: {
        'User-Agent': UA,
        'Accept-Language': 'en-US,en;q=0.9',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ q: query }),
    });

    if (!r.ok) return [];

    const html = await r.text();
    // Anomaly / captcha page check
    if (/anomaly|captcha/i.test(html)) return [];

    // Each result is: <a rel='nofollow' class='result-link' href='...'>title</a>
    // followed by <td class='result-snippet'>snippet</td> (or similar layout).
    const resultRegex = /<a[^>]+class="result-link"[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g;
    const snippetRegex = /class="result-snippet"[^>]*>([\s\S]*?)<\/td>/g;

    const links = [...html.matchAll(resultRegex)];
    const snippets = [...html.matchAll(snippetRegex)];

    const results: WebResult[] = [];
    for (let i = 0; i < links.length && i < 10; i++) {
      const url = links[i][1];
      const title = links[i][2].replace(/<[^>]+>/g, '').trim();
      const snippet = snippets[i]?.[1]?.replace(/<[^>]+>/g, '').trim() || '';
      if (title && url && !url.startsWith('//') && !url.startsWith('#')) {
        results.push({
          title,
          snippet: snippet.slice(0, 400),
          url: url.startsWith('http') ? url : `https://${url.replace(/^\.?\//, '')}`,
          source: new URL(url).hostname.replace('www.', ''),
        });
      }
    }
    return results;
  } catch (e) {
    console.error('DuckDuckGo search error:', e);
    return [];
  }
}

/**
 * Query a set of education sites for the topic. Uses site: filters so we get
 * NCERT / Vedantu / Byju's / Toppr / Toppr-style results first, then a
 * broader education query as a fallback.
 */
export async function searchEducation(topic: string): Promise<WebResult[]> {
  const t = topic.trim();
  const queries = [
    `site:ncert.nic.in ${t} questions`,
    `${t} NCERT textbook questions solutions`,
    `${t} site:vedantu.com`,
    `${t} site:byjus.com`,
    `${t} site:toppr.com`,
    `${t} important questions with solutions`,
  ];

  const all: WebResult[] = [];
  const seen = new Set<string>();
  for (const q of queries) {
    const results = await duckDuckGoSearch(q);
    for (const r of results) {
      if (!seen.has(r.url)) {
        seen.add(r.url);
        all.push(r);
      }
    }
    if (all.length >= 20) break;
  }
  return all.slice(0, 20);
}

/** Fetch a page and strip HTML to plain text (bounded size). */
export async function fetchPageText(url: string): Promise<string> {
  try {
    const r = await fetch(url, {
      headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' },
      redirect: 'follow',
      cache: 'no-store',
    });
    if (!r.ok) return '';
    const text = await r.text();
    // Remove scripts/styles, then tags
    const clean = text
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, ' ')
      .trim();
    return clean.slice(0, 12000);
  } catch (e) {
    console.error('Page fetch error:', url, e);
    return '';
  }
}

export function jsonError(message: string, status = 500) {
  return NextResponse.json({ error: message }, { status });
}