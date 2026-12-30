module.exports=[(()=>{"use strict";return["[project]/src/app/api/education-questions/route.ts [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "GET",
    ()=>GET
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$education$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/education.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$openrouter$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/openrouter.ts [app-route] (ecmascript)");
;
;
;
/**
 * Extract Q&A pairs from page text using improved heuristics.
 * Looks for question patterns and nearby answer content.
 */ function extractQA(text, source, url) {
    const lines = text.split(/\n+/).map((l)=>l.trim()).filter(Boolean);
    const results = [];
    // Pattern 1: Questions ending with ? followed by answer indicators
    for(let i = 0; i < lines.length; i++){
        const line = lines[i];
        if (line.endsWith('?') && line.length > 10) {
            let answer = '';
            // Look ahead for answer indicators
            for(let j = i + 1; j < Math.min(i + 8, lines.length); j++){
                const nxt = lines[j].toLowerCase();
                if (/(answer|solution|explanation|explain|solution:|answer:|explanation:)[\s:\-]/.test(nxt)) {
                    const after = lines[j].split(/[:\-]/).slice(1).join(':').trim();
                    answer = after || lines[j + 1] || '';
                    break;
                }
            }
            if (answer && answer.length > 10) {
                results.push({
                    question: line,
                    answer,
                    source,
                    url
                });
            }
        }
    }
    // Pattern 2: FAQ-style "Q: ... A: ..." or "Question: ... Answer: ..."
    const faqRegex = /(?:^|\n)\s*(?:Q(?:uestion)?|Q\.)\s*[:\-]?\s*([^\n?]+(?:\?|$))/gi;
    let match;
    while((match = faqRegex.exec(text)) !== null){
        const q = match[1].trim();
        // Find corresponding answer
        const afterMatch = text.slice(match.index + match[0].length);
        const ansMatch = afterMatch.match(/^(?:\s*\n)*\s*(?:A(?:nswer)?|A\.)\s*[:\-]?\s*([^\n]+)/i);
        if (ansMatch && ansMatch[1].trim().length > 10) {
            results.push({
                question: q,
                answer: ansMatch[1].trim(),
                source,
                url
            });
        }
    }
    return results;
}
/**
 * Generate high-quality questions using LLM as fallback when web scraping fails
 */ async function generateQuestionsWithLLM(topic) {
    const apiKeys = process.env.OPENROUTER_API_KEYS || process.env.OPENROUTER_API_KEY;
    if (!apiKeys) return [];
    try {
        const systemPrompt = `You are an expert Indian exam question setter for JEE, NEET, CBSE, UPSC, GATE. Generate 5-8 high-quality practice questions with detailed solutions for the given topic. Focus on question types that actually appear in Indian exams.

Output JSON only with this structure:
{
  "questions": [
    {
      "question": "Full question text",
      "answer": "Detailed step-by-step solution/explanation",
      "source": "AI Generated (Curated)",
      "url": ""
    }
  ]
}

Question types to include:
- Numerical problems (with complete working)
- Derivation/conceptual questions
- Assertion-reason style
- Multiple choice (but include full explanation)
- Case-based/application questions

All questions must be relevant to Indian exam patterns (JEE/NEET/CBSE/UPSC/GATE).`;
        const userPrompt = `Topic: ${topic}

Generate 6-8 diverse practice questions with complete solutions. Make them exam-appropriate for Indian competitive/board exams.`;
        const result = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$openrouter$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["callOpenRouter"])([
            {
                role: 'system',
                content: systemPrompt
            },
            {
                role: 'user',
                content: userPrompt
            }
        ], {
            model: process.env.NOTES_MODEL || 'openai/gpt-4o-mini',
            maxTokens: 4096,
            temperature: 0.5
        });
        if (!result) return [];
        // Parse JSON from response
        const jsonMatch = result.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            return parsed.questions || [];
        }
        return [];
    } catch (e) {
        console.error('LLM question generation error:', e);
        return [];
    }
}
async function GET(request) {
    try {
        const { searchParams } = new URL(request.url);
        const topic = searchParams.get('topic')?.trim() ?? '';
        if (!topic) return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: 'Topic required'
        }, {
            status: 400
        });
        // 1. Search education sites for relevant pages
        const sites = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$education$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["searchEducation"])(topic);
        const all = [];
        for (const site of sites.slice(0, 8)){
            try {
                const pageText = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$education$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["fetchPageText"])(site.url);
                if (!pageText || pageText.length < 500) continue;
                // Check if we got a CAPTCHA/anomaly page
                if (/anomaly|captcha|botnet|challenge/i.test(pageText)) {
                    console.log(`Skipping ${site.url} - CAPTCHA detected`);
                    continue;
                }
                const qas = extractQA(pageText, site.source, site.url);
                all.push(...qas);
            } catch (e) {
                console.error(`Failed to fetch ${site.url}:`, e);
            }
        }
        // Deduplicate by question text
        const seen = new Set();
        let unique = all.filter((q)=>{
            const key = q.question.toLowerCase().trim();
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });
        // 2. If we got fewer than 3 questions from web, supplement with LLM-generated
        if (unique.length < 3) {
            console.log(`Only ${unique.length} questions from web, generating with LLM...`);
            const llmQuestions = await generateQuestionsWithLLM(topic);
            for (const q of llmQuestions){
                const key = q.question.toLowerCase().trim();
                if (!seen.has(key)) {
                    seen.add(key);
                    unique.push(q);
                }
            }
        }
        // 3. If still empty, provide a fallback message
        if (unique.length === 0) {
            unique = [
                {
                    question: `No auto-extracted questions found for "${topic}". Try the AI Tutor chat or generate questions from the Questions tab.`,
                    answer: 'The education-site scraper may be blocked by CAPTCHA. Use the Questions tab (which uses LLM generation) or ask the AI Tutor for practice problems.',
                    source: 'System',
                    url: ''
                }
            ];
        }
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            topic,
            questions: unique.slice(0, 15)
        });
    } catch (e) {
        console.error('Education questions API error:', e);
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: 'Internal server error'
        }, {
            status: 500
        });
    }
}
}),"[project]/src/lib/education.ts [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "fetchPageText",
    ()=>fetchPageText,
    "jsonError",
    ()=>jsonError,
    "searchEducation",
    ()=>searchEducation
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/server.js [app-route] (ecmascript)");
;
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
/**
 * Search DuckDuckGo Lite via POST form body (works when GET is rate-limited).
 * Returns a small list of {title, snippet, url} pairs.
 */ async function duckDuckGoSearch(query) {
    try {
        const r = await fetch('https://lite.duckduckgo.com/lite/', {
            method: 'POST',
            headers: {
                'User-Agent': UA,
                'Accept-Language': 'en-US,en;q=0.9',
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: new URLSearchParams({
                q: query
            })
        });
        if (!r.ok) return [];
        const html = await r.text();
        // Anomaly / captcha page check
        if (/anomaly|captcha/i.test(html)) return [];
        // Each result is: <a rel='nofollow' class='result-link' href='...'>title</a>
        // followed by <td class='result-snippet'>snippet</td> (or similar layout).
        const resultRegex = /<a[^>]+class="result-link"[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g;
        const snippetRegex = /class="result-snippet"[^>]*>([\s\S]*?)<\/td>/g;
        const links = [
            ...html.matchAll(resultRegex)
        ];
        const snippets = [
            ...html.matchAll(snippetRegex)
        ];
        const results = [];
        for(let i = 0; i < links.length && i < 10; i++){
            const url = links[i][1];
            const title = links[i][2].replace(/<[^>]+>/g, '').trim();
            const snippet = snippets[i]?.[1]?.replace(/<[^>]+>/g, '').trim() || '';
            if (title && url && !url.startsWith('//') && !url.startsWith('#')) {
                results.push({
                    title,
                    snippet: snippet.slice(0, 400),
                    url: url.startsWith('http') ? url : `https://${url.replace(/^\.?\//, '')}`,
                    source: new URL(url).hostname.replace('www.', '')
                });
            }
        }
        return results;
    } catch (e) {
        console.error('DuckDuckGo search error:', e);
        return [];
    }
}
async function searchEducation(topic) {
    const t = topic.trim();
    const queries = [
        `site:ncert.nic.in ${t} questions`,
        `${t} NCERT textbook questions solutions`,
        `${t} site:vedantu.com`,
        `${t} site:byjus.com`,
        `${t} site:toppr.com`,
        `${t} important questions with solutions`
    ];
    const all = [];
    const seen = new Set();
    for (const q of queries){
        const results = await duckDuckGoSearch(q);
        for (const r of results){
            if (!seen.has(r.url)) {
                seen.add(r.url);
                all.push(r);
            }
        }
        if (all.length >= 20) break;
    }
    return all.slice(0, 20);
}
async function fetchPageText(url) {
    try {
        const r = await fetch(url, {
            headers: {
                'User-Agent': UA,
                'Accept-Language': 'en-US,en;q=0.9'
            },
            redirect: 'follow',
            cache: 'no-store'
        });
        if (!r.ok) return '';
        const text = await r.text();
        // Remove scripts/styles, then tags
        const clean = text.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
        return clean.slice(0, 12000);
    } catch (e) {
        console.error('Page fetch error:', url, e);
        return '';
    }
}
function jsonError(message, status = 500) {
    return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
        error: message
    }, {
        status
    });
}
}),"[project]/src/lib/openrouter.ts [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "callOpenRouter",
    ()=>callOpenRouter,
    "currentKeyLabel",
    ()=>currentKeyLabel,
    "keyCount",
    ()=>keyCount
]);
/**
 * Shared OpenRouter client with API-key rotation.
 *
 * Reads keys from OPENROUTER_API_KEYS (comma-separated) in .env.local, falling
 * back to OPENROUTER_API_KEY if set. On a 429 / credit-limit / 400 (model not
 * available on key) response it advances to the next key and retries once, so
 * adding more keys is a one-line env var change — no code edits.
 *
 * All route files should import callOpenRouter from here instead of fetching
 * OpenRouter inline.
 */ const rawKeys = process.env.OPENROUTER_API_KEYS || process.env.OPENROUTER_API_KEY || '';
// Split on commas, trim whitespace, drop empties.
const KEYS = rawKeys.split(',').map((k)=>k.trim()).filter(Boolean);
const OPENROUTER_BASE = 'https://openrouter.ai/api/v1';
let currentKeyIndex = 0;
/** Rotate to the next available key; returns true if a next key exists. */ function rotateKey() {
    if (KEYS.length <= 1) return false;
    currentKeyIndex = (currentKeyIndex + 1) % KEYS.length;
    return true;
}
function currentKey() {
    return KEYS[currentKeyIndex] || '';
}
function keyCount() {
    return KEYS.length;
}
function currentKeyLabel() {
    const k = currentKey();
    return k ? `key-${currentKeyIndex + 1} (…${k.slice(-4)})` : '(none configured)';
}
async function callOpenRouter(messages, options = {}) {
    const { model = 'openai/gpt-4o-mini', maxTokens = 4096, temperature = 0.4 } = options;
    if (!KEYS.length) {
        console.error('OpenRouter: no API keys configured (set OPENROUTER_API_KEY or OPENROUTER_API_KEYS)');
        return '';
    }
    // Try each key at most once (one full rotation + initial attempt).
    const attempts = KEYS.length;
    for(let attempt = 0; attempt < attempts; attempt++){
        const key = currentKey();
        try {
            const r = await fetch(`${OPENROUTER_BASE}/chat/completions`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${key}`,
                    'Content-Type': 'application/json',
                    'HTTP-Referer': 'https://eggsam-ai.vercel.app',
                    'X-Title': 'Eggsam AI'
                },
                body: JSON.stringify({
                    model,
                    max_tokens: maxTokens,
                    temperature,
                    messages
                })
            });
            if (r.ok) {
                const j = await r.json();
                const content = j.choices?.[0]?.message?.content || '';
                if (content) return content;
            // Empty content — treat as failure and try next key.
            } else {
                const errTxt = await r.text();
                console.error(`OpenRouter error (${currentKeyLabel()}, attempt ${attempt + 1}/${attempts}):`, r.status, errTxt.slice(0, 300));
                // 429 (rate limit / credit exhausted) or 400 (model not available on
                // this key) -> rotate and retry. Other statuses are unlikely to
                // improve on another key, but we rotate anyway to be safe.
                if (r.status === 429 || r.status === 400 || r.status === 401 || r.status === 403) {
                    if (rotateKey()) continue;
                    break;
                }
                break;
            }
        } catch (e) {
            console.error(`OpenRouter fetch error (${currentKeyLabel()}):`, e);
            if (rotateKey()) continue;
            break;
        }
        // If we got here without returning or breaking, rotate and try the next key.
        if (rotateKey()) continue;
        break;
    }
    return '';
}
})]})(),"[externals]/crypto [external] (crypto, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("crypto", () => require("crypto"));

module.exports = mod;
}),"[externals]/next/dist/compiled/@opentelemetry/api [external] (next/dist/compiled/@opentelemetry/api, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/compiled/@opentelemetry/api", () => require("next/dist/compiled/@opentelemetry/api"));

module.exports = mod;
}),"[externals]/next/dist/compiled/next-server/app-page-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-page-turbo.runtime.dev.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js"));

module.exports = mod;
}),"[externals]/next/dist/compiled/next-server/app-route-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-route-turbo.runtime.dev.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js"));

module.exports = mod;
}),"[externals]/next/dist/server/app-render/action-async-storage.external.js [external] (next/dist/server/app-render/action-async-storage.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/action-async-storage.external.js", () => require("next/dist/server/app-render/action-async-storage.external.js"));

module.exports = mod;
}),"[externals]/next/dist/server/app-render/after-task-async-storage.external.js [external] (next/dist/server/app-render/after-task-async-storage.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/after-task-async-storage.external.js", () => require("next/dist/server/app-render/after-task-async-storage.external.js"));

module.exports = mod;
}),"[externals]/next/dist/server/app-render/work-async-storage.external.js [external] (next/dist/server/app-render/work-async-storage.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/work-async-storage.external.js", () => require("next/dist/server/app-render/work-async-storage.external.js"));

module.exports = mod;
}),"[externals]/next/dist/server/app-render/work-unit-async-storage.external.js [external] (next/dist/server/app-render/work-unit-async-storage.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/app-render/work-unit-async-storage.external.js", () => require("next/dist/server/app-render/work-unit-async-storage.external.js"));

module.exports = mod;
}),"[externals]/next/dist/server/runtime-reacts.external.js [external] (next/dist/server/runtime-reacts.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/server/runtime-reacts.external.js", () => require("next/dist/server/runtime-reacts.external.js"));

module.exports = mod;
}),"[externals]/next/dist/shared/lib/no-fallback-error.external.js [external] (next/dist/shared/lib/no-fallback-error.external.js, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("next/dist/shared/lib/no-fallback-error.external.js", () => require("next/dist/shared/lib/no-fallback-error.external.js"));

module.exports = mod;
}),"[externals]/node:stream [external] (node:stream, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("node:stream", () => require("node:stream"));

module.exports = mod;
}),"[externals]/path [external] (path, cjs)",((__turbopack_context__, module, exports) => {

var mod = __turbopack_context__.x("path", () => require("path"));

module.exports = mod;
})];

//# sourceMappingURL=%5Broot-of-the-server%5D__05vegp6h2ez38._.js.map