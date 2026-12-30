module.exports=["[project]/src/app/api/education-questions/route.ts [app-route] (ecmascript)",((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "GET",
    ()=>GET
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$education$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/education.ts [app-route] (ecmascript)");
;
;
/**
 * Very naive extraction: look for lines ending with '?' then capture the following
 * lines up to a period or line break that contain keywords like "answer", "solution",
 * "explanation", "explain". This is best-effort and may return partial data.
 */ function extractQA(text) {
    const lines = text.split(/\n+/).map((l)=>l.trim()).filter(Boolean);
    const results = [];
    for(let i = 0; i < lines.length; i++){
        const line = lines[i];
        if (line.endsWith('?')) {
            let answer = '';
            // Look ahead a few lines for answer indicators
            for(let j = i + 1; j < Math.min(i + 6, lines.length); j++){
                const nxt = lines[j].toLowerCase();
                if (/(answer|solution|explain|explanation)[:\-]?/.test(nxt)) {
                    // Capture the rest of the line after the indicator
                    const after = lines[j].split(/[:\-]/).slice(1).join(':').trim();
                    answer = after || lines[j + 1] || '';
                    break;
                }
            }
            if (answer) {
                results.push({
                    question: line,
                    answer,
                    source: '',
                    url: ''
                });
            }
        }
    }
    return results;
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
        for (const site of sites){
            const pageText = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$education$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["fetchPageText"])(site.url);
            if (!pageText) continue;
            const qas = extractQA(pageText);
            for (const qa of qas){
                qa.source = site.source;
                qa.url = site.url;
                all.push(qa);
            }
        }
        // Deduplicate by question text (simple exact match)
        const seen = new Set();
        const unique = all.filter((q)=>{
            if (seen.has(q.question)) return false;
            seen.add(q.question);
            return true;
        });
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            topic,
            questions: unique.slice(0, 20)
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
"use strict";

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
}),"[externals]/crypto [external] (crypto, cjs)",((__turbopack_context__, module, exports) => {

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

//# sourceMappingURL=%5Broot-of-the-server%5D__1idrnu9e793rp._.js.map