module.exports=[(()=>{"use strict";return["[project]/src/app/api/notes/route.ts [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "GET",
    ()=>GET
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$openrouter$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/openrouter.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$education$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/education.ts [app-route] (ecmascript)");
;
;
;
const OPENROUTER_BASE = 'https://openrouter.ai/api/v1';
// Fetch Wikipedia summary for topic-based notes
async function fetchWikipediaSummary(topic) {
    try {
        const url = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&exintro=1&format=json&redirects=1&titles=${encodeURIComponent(topic)}`;
        const r = await fetch(url, {
            headers: {
                'User-Agent': 'EggsamAI/1.0 (educational exam prep app)',
                'Accept-Language': 'en-US,en;q=0.9'
            }
        });
        const j = await r.json();
        const pages = j.query?.pages || {};
        const p = Object.values(pages)[0];
        if (p?.extract && !p.missing) {
            return p.extract.slice(0, 3000);
        }
        return '';
    } catch (e) {
        console.error('Wikipedia fetch error:', e);
        return '';
    }
}
// Search multiple educational sources for comprehensive coverage
async function searchMultipleSources(topic) {
    const allResults = [];
    const seenUrls = new Set();
    // 1. Wikipedia search
    try {
        const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(topic)}&format=json&srlimit=5`;
        const r = await fetch(wikiUrl, {
            headers: {
                'User-Agent': 'EggsamAI/1.0',
                'Accept-Language': 'en-US,en;q=0.9'
            }
        });
        if (r.ok) {
            const j = await r.json();
            for (const item of j.query?.search || []){
                const url = `https://en.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/ /g, '_'))}`;
                if (!seenUrls.has(url)) {
                    seenUrls.add(url);
                    allResults.push({
                        title: item.title,
                        snippet: (item.snippet || '').replace(/<[^>]+>/g, ''),
                        url,
                        source: 'Wikipedia'
                    });
                }
            }
        }
    } catch (e) {
        console.error('Wikipedia search error:', e);
    }
    // 2. Education sites (NCERT, Vedantu, BYJU's, Toppr, Khan Academy, Physics Wallah)
    try {
        const eduResults = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$education$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["searchEducation"])(topic);
        for (const r of eduResults){
            if (!seenUrls.has(r.url)) {
                seenUrls.add(r.url);
                allResults.push(r);
            }
        }
    } catch (e) {
        console.error('Education search error:', e);
    }
    // 3. Additional search for Indian exam content
    const extraQueries = [
        `${topic} JEE NEET important questions`,
        `${topic} NCERT solutions`,
        `${topic} formula derivation`,
        `${topic} previous year questions`
    ];
    for (const query of extraQueries){
        try {
            const r = await fetch(`https://lite.duckduckgo.com/lite/?q=${encodeURIComponent(query)}`, {
                headers: {
                    'User-Agent': 'Mozilla/5.0',
                    'Accept-Language': 'en-US,en;q=0.9'
                }
            });
            if (r.ok) {
                const html = await r.text();
                if (!/anomaly|captcha/i.test(html)) {
                    const links = [
                        ...html.matchAll(/<a[^>]+class="result-link"[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)
                    ];
                    const snippets = [
                        ...html.matchAll(/class="result-snippet"[^>]*>([\s\S]*?)<\/a>/g)
                    ];
                    for(let i = 0; i < links.length && i < 3; i++){
                        const url = links[i][1];
                        const title = links[i][2].replace(/<[^>]+>/g, '').trim();
                        const snippet = snippets[i]?.[1]?.replace(/<[^>]+>/g, '').trim() || '';
                        if (title && url && !url.startsWith('//') && !seenUrls.has(url)) {
                            seenUrls.add(url);
                            allResults.push({
                                title,
                                snippet: snippet.slice(0, 300),
                                url: url.startsWith('http') ? url : `https://${url.replace(/^\.?\//, '')}`,
                                source: new URL(url).hostname.replace('www.', '')
                            });
                        }
                    }
                }
            }
        } catch (e) {
            console.error('Extra search error:', e);
        }
    }
    return allResults.slice(0, 12); // Limit to top 12 sources
}
// Fetch and extract clean text from multiple sources
async function fetchSourceContent(sources) {
    const results = [];
    for (const src of sources.slice(0, 8)){
        try {
            const text = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$education$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["fetchPageText"])(src.url);
            if (text && text.length > 200) {
                results.push({
                    source: src.source,
                    title: src.title,
                    url: src.url,
                    content: text.slice(0, 8000)
                });
            }
        } catch (e) {
            console.error(`Failed to fetch ${src.url}:`, e);
        }
    }
    return results;
}
async function callOpenRouter(systemPrompt, userPrompt) {
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$openrouter$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["callOpenRouter"])([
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
        maxTokens: 8192,
        temperature: 0.3
    });
}
async function generateComprehensiveNotesWithLLM(topic, sourceMaterials, wikipediaExtract) {
    if (!process.env.OPENROUTER_API_KEYS && !process.env.OPENROUTER_API_KEY) return null;
    const sourcesText = sourceMaterials.map((s)=>`=== SOURCE: ${s.source} (${s.url}) ===\n${s.title}\n${s.content}`).join('\n\n');
    const systemPrompt = `You are Eggsam AI, a senior academic tutor and exam-prep specialist for Indian students (JEE Main/Advanced, NEET, CBSE Class 10/12, UPSC, GATE, state board exams). You write comprehensive, exam-focused study notes — not short summaries. Your notes are the single resource a student would keep open while revising.

Guidelines:
- Write in clear, simple ENGLISH ONLY. Do not include Hindi, Marathi, or any other Indian language terms unless it's a universally recognized proper noun (like "UPSC", "JEE", "NCERT"). If you must include a Hindi term for clarity, write it as "term (English translation)" — never force local language.
- Use clean Markdown: # / ## headers, bullet points, numbered steps, and a table for formula lists when it helps readability.
- Be thorough and detailed: define every key term precisely, state the conditions/assumptions of each law or formula, and show how it is applied.
- For formula-based topics, include a compact formula table (formula | what each symbol means | SI unit | when to use it) and one fully worked numerical example with all steps and units.
- For theory/polity/history topics, include timeline or structure, key provisions, important figures/dates, and how exam questions are typically framed.
- Include an "Indian Exam Patterns & Weightage" section: typical marks, which boards/exams ask it, frequent question types (derivation, numerical, assertion-reason, case-based), and a short preparation strategy.
- Include "Common Mistakes & Shortcuts/Tricks" and a "Quick Revision Checklist" at the end.
- SYNTHESIZE from multiple sources: compare, cross-verify, and combine the best explanations. Resolve contradictions by stating the standard exam convention.
- Accuracy matters: do not invent facts. If sources are partial, fill gaps from reliable knowledge but keep everything correct and exam-relevant.
- Prioritize depth over brevity: a student should be able to revise the whole topic from this document alone.
- Return ONLY the notes in Markdown, no preamble or closing commentary.`;
    const userPrompt = `Topic: ${topic}

Reference materials from multiple educational sources (synthesize the best content, cross-verify facts, combine explanations):

${sourcesText}

${wikipediaExtract ? `Wikipedia Summary (factual base):\n${wikipediaExtract}\n` : ''}

Write COMPLETE, DETAILED, EXAM-FOCUSED study notes for "${topic}" suitable for a student preparing for Indian competitive and board exams (JEE/NEET/CBSE/UPSC/GATE). The notes must be self-contained: a student should be able to learn and revise the entire topic from them alone.

Include these sections (adapt the naming if the topic is not formula-based, e.g., for history/polity use equivalent structure):
1. Overview & Why It Matters — 1-2 sentence framing plus why exams test it.
2. Core Concepts & Key Definitions — define every important term precisely; include key distinctions between similar concepts (e.g., X vs Y).
3. Important Formulae / Laws / Key Facts — with a compact table (formula/rule | meaning of symbols | unit/condition | when to use) and a short note on the conditions or assumptions for each.
4. Indian Exam Patterns & Weightage — typical marks, which exams/boards ask it, frequent question types (derivation, numerical, assertion-reason, case-based), and a 2-3 line preparation strategy.
5. Worked Example / Step-by-Step Approach — one fully solved example (numerical or derivation or conceptual application) with every step, substitution, unit, and final answer, plus a note on how to approach similar exam questions.
6. Common Mistakes & Shortcuts/Tricks — 4-6 specific pitfalls students make and the trick or shortcut to avoid/master it.
7. Quick Revision Checklist — a bullet checklist of the must-know items a student should be able to do before the exam.

Aim for depth and completeness. Use Markdown formatting (headers, bullets, bold for key terms, tables where useful). Do not pad with filler; every line should add exam value. Return only the notes in ENGLISH ONLY.`;
    const result = await callOpenRouter(systemPrompt, userPrompt);
    return result && result.length > 800 ? result : null;
}
// Fallback structured notes when no LLM key or LLM fails
function generateExamNotes(topic, wikipediaExtract) {
    const fallbackText = 'This is a fundamental concept in Indian exam syllabi. For ' + topic + ', students should focus on understanding the core principles, important formulae, and typical numerical patterns seen in JEE/NEET/CBSE examinations.';
    return '## Comprehensive Study Notes: ' + topic + '\n\n' + '### 1. Core Definition & Conceptual Overview\n' + (wikipediaExtract || fallbackText) + '\n\n' + '### 2. Key Formulae & Laws (Indian Exam Focus)\n' + '- **Primary governing equations**: Derived from first principles as covered in NCERT and standard Indian textbooks\n' + '- **Dimensional analysis**: Always verify units before numerical calculations — a common exam requirement\n' + '- **Conservation laws**: Total energy/momentum invariance under standard boundary conditions\n\n' + '### 3. Indian Exam Patterns & Weightage\n' + '- **Typical weightage**: 4-8% in JEE Main/Advanced, NEET, CBSE Board examinations\n' + '- **Frequent question types**: Derivation-based, numerical application, conceptual multiple choice\n' + '- **Common pitfalls**: Sign conventions, unit consistency, boundary condition handling\n\n' + '### 4. Solved Example Approach (Step-by-Step)\n' + '1. **Given Data**: Identify all parameters provided in the question\n' + '2. **Formula Selection**: Choose the direct formula or integrate from first principles\n' + '3. **Calculation**: Simplify using standard approximation tricks for fast calculation\n' + '4. **Verification**: Check dimensional consistency and reasonableness of result\n\n' + '### 5. Quick Revision Checklist\n' + '- [ ] Core definition and governing principles\n' + '- [ ] All key formulae memorized with variable meanings\n' + '- [ ] Dimensional analysis check procedure\n' + '- [ ] 2-3 solved numerical examples practiced\n' + '- [ ] Common exam trick questions reviewed\n\n' + '---\n' + '*Generated by Eggsam AI for ' + topic + ' • Prioritizing JEE/NEET/CBSE/UPSC/GATE exam preparation • Always verify with your NCERT textbook and standard reference guides*\n';
}
async function GET(request) {
    try {
        const { searchParams } = new URL(request.url);
        const topic = searchParams.get('topic') || '';
        if (!topic.trim()) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: 'Topic required'
            }, {
                status: 400
            });
        }
        // 1. Fetch Wikipedia summary (factual base)
        const wikipediaExtract = await fetchWikipediaSummary(topic);
        // 2. Search multiple educational sources
        const sources = await searchMultipleSources(topic);
        // 3. Fetch content from top sources
        const sourceMaterials = await fetchSourceContent(sources);
        // 4. Try LLM-generated comprehensive notes
        let notes = null;
        let source = 'Wikipedia + multi-source fallback';
        notes = await generateComprehensiveNotesWithLLM(topic, sourceMaterials, wikipediaExtract);
        if (notes) {
            source = `OpenRouter LLM (synthesized from ${sourceMaterials.length} sources + Wikipedia)`;
        }
        const finalNotes = notes || generateExamNotes(topic, wikipediaExtract);
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            topic,
            notes: finalNotes,
            source,
            sourcesUsed: sourceMaterials.map((s)=>({
                    source: s.source,
                    title: s.title,
                    url: s.url
                }))
        });
    } catch (e) {
        console.error('Notes API error:', e);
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

//# sourceMappingURL=%5Broot-of-the-server%5D__214z13t0_asgc._.js.map