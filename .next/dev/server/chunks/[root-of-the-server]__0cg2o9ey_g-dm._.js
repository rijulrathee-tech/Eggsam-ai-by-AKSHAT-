module.exports=["[project]/src/app/api/chat/route.ts [app-route] (ecmascript)",((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "GET",
    ()=>GET,
    "POST",
    ()=>POST
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/server.js [app-route] (ecmascript)");
// Tutor chat service using OpenRouter API (with real LLM, via shared key-rotating client)
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$openrouter$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/openrouter.ts [app-route] (ecmascript)");
;
;
async function callOpenRouter(messages) {
    // Shared client handles key rotation + model fallback internally.
    const content = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$openrouter$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["callOpenRouter"])(messages, {
        model: 'meta-llama/llama-3.2-3b-instruct',
        maxTokens: 1024,
        temperature: 0.7
    });
    if (content) return content;
    return '';
}
function buildTutorSystemPrompt(topic) {
    return `You are Eggsam AI Tutor, a friendly exam preparation assistant for Indian students (JEE, NEET, CBSE, UPSC, etc.).

The current study topic is: "${topic}".

Guidelines:
1. Speak naturally and encouragingly. Use a mix of Hindi/English (Hinglish) when it feels natural, but keep explanations clear and accurate.
2. For numerical problems, show step-by-step reasoning with formulas, substitutions, and final answers. Use proper units.
3. For concept explanations, use analogies and real-life examples. Tie concepts to exam question patterns where relevant.
4. Keep responses focused and not overly long — the user asked something specific; answer it well, then offer to go deeper.
5. If the user asks for a shortcut/trick, provide a memorable one with an example.
6. Do not invent facts. If unsure about a specific fact, say so and suggest verifying with NCERT/standard textbooks.
7. Always end by asking if the user wants practice problems or a deeper explanation.`;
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
        const initialMsg = `Namaste! I am your Eggsam AI Tutor. I've analyzed content for **${topic}**. What would you like to master first? You can ask me to explain concepts, solve numericals, or quiz you!`;
        const hasKey = typeof process.env.OPENROUTER_API_KEYS !== 'undefined' || typeof process.env.OPENROUTER_API_KEY !== 'undefined';
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            topic,
            initialMessage: initialMsg,
            source: hasKey ? 'OpenRouter LLM' : 'Rule-based tutor'
        });
    } catch (e) {
        console.error('Chat GET error:', e);
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: 'Internal server error'
        }, {
            status: 500
        });
    }
}
async function POST(request) {
    try {
        const body = await request.json();
        const { topic, message } = body;
        if (!topic || !message) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: 'Topic and message required'
            }, {
                status: 400
            });
        }
        const messages = [
            {
                role: 'system',
                content: buildTutorSystemPrompt(topic)
            },
            {
                role: 'user',
                content: message
            }
        ];
        const hasKey = typeof process.env.OPENROUTER_API_KEYS !== 'undefined' || typeof process.env.OPENROUTER_API_KEY !== 'undefined';
        if (!hasKey) {
            // Fallback to context-aware rule-based responses when no API key
            const lastUserMsg = message.toLowerCase();
            if (lastUserMsg.includes('numerical') || lastUserMsg.includes('solve')) {
                return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                    topic,
                    response: `To solve numerical problems on ${topic} efficiently, always start by:
1. Writing down all given values in SI units
2. Identifying the core governing principle or formula
3. Checking dimensional consistency before calculating
4. Substituting values step-by-step, showing all work

Would you like a step-by-step practice problem with a numerical on this topic?`
                });
            }
            if (lastUserMsg.includes('trick') || lastUserMsg.includes('easy') || lastUserMsg.includes('shortcut')) {
                return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                    topic,
                    response: `Here's a popular Indian coaching shortcut for ${topic}: Look for symmetry in the problem setup first — many JEE/NEET questions are designed so that cancellation terms emerge naturally. Identify which quantities remain constant and which vary, then apply the relevant conservation law. This often saves 2-3 precious seconds in the exam!

Would you like another shortcut or a different type of help?`
                });
            }
            if (lastUserMsg.includes('explain') || lastUserMsg.includes('concept')) {
                return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                    topic,
                    response: `Here's a conceptual explanation for ${topic}: The core principle involves understanding the governing equation and its derivation. In Indian exam contexts, examiners typically test: the fundamental equation, how to apply it in numericals, common edge cases, and dimensional analysis. Practice 3-5 numerical problems daily to master this.

Would you like me to explain a specific concept in more detail, or practice a numerical problem with you?`
                });
            }
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                topic,
                response: `Namaste! I'm your Eggsam AI Tutor. I notice you're asking about: "${message}".

For Indian exam preparation, here's how I can help you: 1) Concept explanation, 2) Numerical problems with step-by-step solutions, 3) Quiz questions, 4) Exam strategies/shortcuts.

What would you like to focus on right now?`
            });
        }
        const tutorResponse = await callOpenRouter(messages);
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            topic,
            response: tutorResponse,
            source: 'OpenRouter LLM'
        });
    } catch (e) {
        console.error('Chat POST error:', e);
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

//# sourceMappingURL=%5Broot-of-the-server%5D__0cg2o9ey_g-dm._.js.map