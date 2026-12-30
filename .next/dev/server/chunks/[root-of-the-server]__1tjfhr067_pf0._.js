module.exports=["[project]/src/app/api/notes/route.ts [app-route] (ecmascript)",((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "GET",
    ()=>GET
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$openrouter$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/openrouter.ts [app-route] (ecmascript)");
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
        temperature: 0.4
    });
}
async function generateExamNotesWithLLM(topic, wikipediaExtract) {
    if (!process.env.OPENROUTER_API_KEYS && !process.env.OPENROUTER_API_KEY) return null;
    const systemPrompt = `You are Eggsam AI, a senior academic tutor and exam-prep specialist for Indian students (JEE Main/Advanced, NEET, CBSE Class 10/12, UPSC, GATE, state board exams). You write comprehensive, exam-focused study notes — not short summaries. Your notes are the single resource a student would keep open while revising.

Guidelines:
- Write in clear, simple English. Add the Hindi term in parentheses only for commonly used Indian-context terms (e.g., "electric field (vibhushan kshitij)"). Do not force Hindi everywhere.
- Use clean Markdown: # / ## headers, bullet points, numbered steps, and a table for formula lists when it helps readability.
- Be thorough and detailed: define every key term precisely, state the conditions/assumptions of each law or formula, and show how it is applied.
- For formula-based topics, include a compact formula table (formula | what each symbol means | SI unit | when to use it) and one fully worked numerical example with all steps and units.
- For theory/polity/history topics, include timeline or structure, key provisions, important figures/dates, and how exam questions are typically framed.
- Include an "Indian Exam Patterns & Weightage" section: typical marks, which boards/exams ask it, frequent question types (derivation, numerical, assertion-reason, case-based), and a short preparation strategy.
- Include "Common Mistakes & Shortcuts/Tricks" and a "Quick Revision Checklist" at the end.
- Accuracy matters: do not invent facts. If the Wikipedia reference is partial, fill gaps from reliable knowledge but keep everything correct and exam-relevant.
- Prioritize depth over brevity: a student should be able to revise the whole topic from this document alone.
- Return ONLY the notes in Markdown, no preamble or closing commentary.`;
    const userPrompt = `Topic: ${topic}

Reference material from Wikipedia (use as a factual base; rewrite for exam study, do not copy encyclopedia style):
${wikipediaExtract || '(No reference material available — generate from your knowledge, keeping it accurate for Indian exam syllabi.)'}

Write COMPLETE, DETAILED study notes for this topic suitable for a student preparing for Indian competitive and board exams. The notes must be self-contained: a student should be able to learn and revise the entire topic from them.

Include these sections (adapt the naming if the topic is not formula-based, e.g., for history/polity use equivalent structure):
1. Overview & Why It Matters — 1-2 sentence framing plus why exams test it.
2. Core Concepts & Key Definitions — define every important term precisely; include key distinctions between similar concepts (e.g., X vs Y).
3. Important Formulae / Laws / Key Facts — with a compact table (formula/rule | meaning of symbols | unit/condition | when to use) and a short note on the conditions or assumptions for each.
4. Indian Exam Patterns & Weightage — typical marks, which exams/boards ask it, frequent question types (derivation, numerical, assertion-reason, case-based), and a 2-3 line preparation strategy.
5. Worked Example / Step-by-Step Approach — one fully solved example (numerical or derivation or conceptual application) with every step, substitution, unit, and final answer, plus a note on how to approach similar exam questions.
6. Common Mistakes & Shortcuts/Tricks — 4-6 specific pitfalls students make and the trick or shortcut to avoid/master it.
7. Quick Revision Checklist — a bullet checklist of the must-know items a student should be able to do before the exam.

Aim for depth and completeness. Use Markdown formatting (headers, bullets, bold for key terms, tables where useful). Do not pad with filler; every line should add exam value. Return only the notes.`;
    const result = await callOpenRouter(systemPrompt, userPrompt);
    return result && result.length > 500 ? result : null;
}
// Fallback structured notes when no LLM key or LLM fails
function generateExamNotes(topic, wikipediaExtract) {
    return `## Comprehensive Study Notes: ${topic}

### 1. Core Definition & Conceptual Overview
${wikipediaExtract || `This is a fundamental concept in Indian exam syllabi. For ${topic}, students should focus on understanding the core principles, important formulae, and typical numerical patterns seen in JEE/NEET/CBSE examinations.`}

### 2. Key Formulae & Laws (Indian Exam Focus)
- **Primary governing equations**: Derived from first principles as covered in NCERT and standard Indian textbooks
- **Dimensional analysis**: Always verify units before numerical calculations — a common exam requirement
- **Conservation laws**: Total energy/momentum invariance under standard boundary conditions

### 3. Indian Exam Patterns & Weightage
- **Typical weightage**: 4-8% in JEE Main/Advanced, NEET, CBSE Board examinations
- **Frequent question types**: Derivation-based, numerical application, conceptual multiple choice
- **Common pitfalls**: Sign conventions, unit consistency, boundary condition handling

### 4. Solved Example Approach (Step-by-Step)
1. **Given Data**: Identify all parameters provided in the question
2. **Formula Selection**: Choose the direct formula or integrate from first principles
3. **Calculation**: Simplify using standard approximation tricks for fast calculation
4. **Verification**: Check dimensional consistency and reasonableness of result

### 5. Quick Revision Checklist
- [ ] Core definition and governing principles
- [ ] All key formulae memorized with variable meanings
- [ ] Dimensional analysis check procedure
- [ ] 2-3 solved numerical examples practiced
- [ ] Common exam trick questions reviewed

---
*Generated by Eggsam AI for ${topic} • Prioritizing JEE/NEET/CBSE exam preparation • Always verify with your NCERT textbook and standard reference guides*
`;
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
        // Fetch Wikipedia summary
        const wikipediaExtract = await fetchWikipediaSummary(topic);
        // Try LLM-generated exam notes first
        let notes = null;
        let source = 'Wikipedia + structured fallback';
        notes = await generateExamNotesWithLLM(topic, wikipediaExtract);
        if (notes) source = 'OpenRouter LLM (exam-focused notes)';
        const finalNotes = notes || generateExamNotes(topic, wikipediaExtract);
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            topic,
            notes: finalNotes,
            source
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
}),"[project]/src/lib/openrouter.ts [app-route] (ecmascript)",((__turbopack_context__) => {
"use strict";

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

//# sourceMappingURL=%5Broot-of-the-server%5D__1tjfhr067_pf0._.js.map