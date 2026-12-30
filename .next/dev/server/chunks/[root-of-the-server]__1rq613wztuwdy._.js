module.exports=["[project]/src/app/api/analyze-video/route.ts [app-route] (ecmascript)",((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "GET",
    ()=>GET,
    "POST",
    ()=>POST
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$youtube$2d$transcript$2f$dist$2f$esm$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/youtube-transcript/dist/esm/index.js [app-route] (ecmascript)");
;
;
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || '';
const OPENROUTER_BASE = 'https://openrouter.ai/api/v1';
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
function stripQuestion(q) {
    return {
        id: q.id,
        question: q.question,
        options: q.options,
        source: q.source,
        marks: q.marks,
        importance: q.importance
    };
}
/**
 * Server-side cache of analyses keyed by "topic::examType" (lowercased).
 * The full questions (with answers) live ONLY here. POST looks answers up in
 * this map — the client never receives correctIndex until it submits a guess.
 * Same trade-off as the Map in /api/questions: per-process only.
 */ const analysisCache = new Map();
const cacheKey = (topic, examType)=>`${topic.trim().toLowerCase()}::${examType.trim().toLowerCase()}`;
// --- YouTube search scraping (same approach as /api/search) ---
async function youtubeSearch(topic) {
    try {
        await fetch('https://www.youtube.com/', {
            headers: {
                'User-Agent': UA,
                'Accept-Language': 'en-US,en;q=0.9'
            }
        });
        const r = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(topic)}`, {
            headers: {
                'User-Agent': UA,
                'Accept-Language': 'en-US,en;q=0.9',
                'Cookie': '__Secure-YNID=; GPS=; YSC=; VISITOR_PRIVACY_METADATA=; __Secure-ROLLOUT_TOKEN='
            }
        });
        const html = await r.text();
        const match = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
        if (!match) return [];
        let data;
        try {
            data = JSON.parse(match[1]);
        } catch  {
            return [];
        }
        const results = [];
        const walk = (obj)=>{
            if (!obj || typeof obj !== 'object') return;
            if ('videoRenderer' in obj) {
                const vr = obj.videoRenderer;
                const title = (vr.title?.runs || []).map((r)=>r.text).join('');
                const channel = vr.ownerText?.simpleText || vr.ownerText?.runs?.map((r)=>r.text).join('') || 'Unknown';
                const duration = vr.lengthText?.simpleText || '';
                const views = vr.viewCountText?.simpleText || '';
                const videoId = vr.videoId;
                if (videoId) results.push({
                    id: videoId,
                    title,
                    channel,
                    duration,
                    views,
                    url: `https://www.youtube.com/watch?v=${videoId}`
                });
            }
            for(const key in obj)if (typeof obj[key] === 'object' && obj[key] !== null) walk(obj[key]);
            if (Array.isArray(obj)) for (const item of obj)walk(item);
        };
        walk(data);
        return results;
    } catch (e) {
        console.error('YouTube search error:', e);
        return [];
    }
}
/** "12:34" | "1:02:03" -> seconds; returns 0 for live/missing durations. */ function durationToSeconds(d) {
    if (!d || !/^\d+(:\d{2}){1,2}$/.test(d)) return 0;
    const parts = d.split(':').map(Number);
    return parts.length === 3 ? parts[0] * 3600 + parts[1] * 60 + parts[2] : parts[0] * 60 + parts[1];
}
/**
 * Pick the best lecture candidate: search results for a topic often surface
 * Shorts (< 60s), which make poor transcripts. Prefer the first video that is
 * at least 5 minutes long; fall back to the first result.
 */ function pickLectureVideo(videos) {
    return videos.find((v)=>durationToSeconds(v.duration) >= 300) || videos[0] || null;
}
/** English captions first, then auto-detect any available track. */ async function fetchTranscript(videoId) {
    // Try multiple language configs — YouTube uses language suffixes differently
    const attempts = [
        {
            lang: 'en'
        },
        {
            lang: 'en-US'
        },
        {
            lang: 'hi'
        },
        {
            lang: 'bn'
        },
        {}
    ];
    for (const cfg of attempts){
        try {
            const resp = await __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$youtube$2d$transcript$2f$dist$2f$esm$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["YoutubeTranscript"].fetchTranscript(videoId, cfg);
            const text = (resp || []).map((r)=>r.text).join(' ').replace(/\s+/g, ' ').trim();
            if (text) return text.slice(0, 25000);
        } catch (e) {
            console.error(`Transcript fetch error (lang=${cfg.lang ?? 'default'}):`, e);
        }
    }
    return '';
}
async function callOpenRouter(messages, maxTokens = 6000) {
    const models = [
        process.env.NOTES_MODEL || 'openai/gpt-4o-mini',
        'meta-llama/llama-3.2-3b-instruct'
    ];
    for (const model of models){
        try {
            const r = await fetch(`${OPENROUTER_BASE}/chat/completions`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
                    'Content-Type': 'application/json',
                    'HTTP-Referer': 'https://eggsam-ai.vercel.app',
                    'X-Title': 'Eggsam AI'
                },
                body: JSON.stringify({
                    model,
                    max_tokens: maxTokens,
                    temperature: 0.4,
                    messages
                })
            });
            if (r.ok) {
                const j = await r.json();
                const content = j.choices?.[0]?.message?.content || '';
                if (content) return content;
            } else {
                console.error(`OpenRouter error (${model}):`, r.status, (await r.text()).slice(0, 300));
            }
        } catch (e) {
            console.error(`OpenRouter fetch error (${model}):`, e);
        }
    }
    return '';
}
/** Parse, validate and id-assign the LLM's questions. Bad items are dropped. */ function sanitizeQuestions(rawQuestions) {
    return rawQuestions.filter((q)=>q && typeof q.question === 'string' && Array.isArray(q.options) && q.options.length === 4 && q.options.every((o)=>typeof o === 'string')).map((q, i)=>({
            id: String(i + 1),
            question: q.question,
            options: q.options,
            correctIndex: Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < 4 ? q.correctIndex : 0,
            explanation: typeof q.explanation === 'string' ? q.explanation : '',
            source: typeof q.source === 'string' ? q.source : 'Video Lecture Transcript',
            marks: [
                2,
                4,
                5
            ].includes(q.marks) ? q.marks : 4,
            importance: [
                'High',
                'Medium',
                'Critical'
            ].includes(q.importance) ? q.importance : 'High'
        }));
}
async function runAnalysis(topic, examType) {
    // 1. Find a lecture video for the topic
    const videos = await youtubeSearch(topic);
    const topVideo = pickLectureVideo(videos);
    // 2. Fetch transcript (best effort)
    let transcript = '';
    if (topVideo) transcript = await fetchTranscript(topVideo.id);
    // 3. Build LLM prompt
    const systemPrompt = `You are Eggsam AI, an expert exam-prep tutor for Indian students (JEE, NEET, CBSE, UPSC, GATE). You analyze a YouTube lecture transcript and produce high-quality study material.

You MUST respond with ONLY valid JSON, no markdown fences, no preamble. Exact shape:
{
  "notes": "Markdown string with comprehensive revision notes derived from the video lecture",
  "questions": [
    {
      "question": "...",
      "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
      "correctIndex": 0,
      "explanation": "...",
      "source": "Video Lecture Transcript",
      "marks": 4,
      "importance": "High"
    }
  ]
}

Notes requirements:
- Markdown formatted, comprehensive, exam-focused.
- Sections: Overview, Core Concepts, Key Formulae/Facts, Exam Patterns, Worked Example, Common Mistakes, Quick Revision Checklist.
- Base content on the transcript; do not hallucinate unrelated facts.

Questions requirements:
- 4-6 MCQs, each with exactly 4 options labeled A)-D).
- correctIndex 0-3.
- marks: 2, 4, or 5. importance: High/Medium/Critical.
- Varied styles: conceptual, numerical, application.`;
    const userPrompt = `Topic: ${topic}
Exam Type: ${examType}
${topVideo ? `Video Title: ${topVideo.title}\nVideo Channel: ${topVideo.channel}\n` : ''}
${transcript ? `Video Transcript (partial):\n${transcript}\n` : 'No transcript available — generate from your knowledge of this topic and typical Indian exam patterns.'}

Generate comprehensive study notes and 4-6 exam-style PYQs based on the video lecture content. Return ONLY the JSON object.`;
    let notes = '';
    let questions = [];
    let source = 'OpenRouter LLM (video transcript analysis)';
    if (OPENROUTER_API_KEY) {
        const raw = await callOpenRouter([
            {
                role: 'system',
                content: systemPrompt
            },
            {
                role: 'user',
                content: userPrompt
            }
        ]);
        if (raw) {
            let jsonText = raw.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
            // Some models wrap prose around the JSON — grab the outermost {...} block.
            const first = jsonText.indexOf('{');
            const last = jsonText.lastIndexOf('}');
            if (first !== -1 && last > first) jsonText = jsonText.slice(first, last + 1);
            try {
                const parsed = JSON.parse(jsonText);
                notes = typeof parsed.notes === 'string' ? parsed.notes : '';
                questions = sanitizeQuestions(Array.isArray(parsed.questions) ? parsed.questions : []);
            } catch (e) {
                console.error('Failed to parse LLM JSON:', e);
            }
        }
    }
    // Fallback if the LLM failed or no API key: raw transcript excerpt as notes.
    if (!notes) {
        notes = `## Study Notes: ${topic}\n\n${transcript ? transcript.slice(0, 1500) : 'No transcript available.'}\n\n---\n*Generated by Eggsam AI*`;
        source = transcript ? 'Transcript fallback (LLM unavailable)' : 'Metadata fallback (no transcript, no LLM)';
    }
    return {
        topic,
        examType,
        video: topVideo ? {
            id: topVideo.id,
            title: topVideo.title,
            channel: topVideo.channel,
            url: topVideo.url
        } : null,
        transcriptAvailable: !!transcript,
        transcriptLength: transcript.length,
        notes,
        questions,
        source
    };
}
async function GET(request) {
    try {
        const { searchParams } = new URL(request.url);
        const topic = searchParams.get('topic') || '';
        const examType = searchParams.get('examType') || 'JEE / NEET';
        if (!topic.trim()) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: 'Topic required'
            }, {
                status: 400
            });
        }
        const key = cacheKey(topic, examType);
        let analysis = analysisCache.get(key);
        if (!analysis) {
            analysis = await runAnalysis(topic, examType);
            analysisCache.set(key, analysis);
        }
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            topic,
            examType,
            video: analysis.video,
            transcriptAvailable: analysis.transcriptAvailable,
            transcriptLength: analysis.transcriptLength,
            notes: analysis.notes,
            questions: analysis.questions.map(stripQuestion),
            source: analysis.source
        });
    } catch (e) {
        console.error('Analyze-video API error:', e);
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
        const { topic, examType, questionId, selectedOption } = body;
        if (!topic || !questionId || !selectedOption) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: 'topic, questionId, and selectedOption required'
            }, {
                status: 400
            });
        }
        const key = cacheKey(topic, examType || 'JEE / NEET');
        const analysis = analysisCache.get(key);
        if (!analysis) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: 'No video analysis found for this topic — run the analysis again from the search page.'
            }, {
                status: 404
            });
        }
        const q = analysis.questions.find((qq)=>qq.id === questionId);
        if (!q) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: 'Question not found'
            }, {
                status: 404
            });
        }
        const selectedIndex = q.options.indexOf(selectedOption);
        if (selectedIndex === -1) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: 'selectedOption must be one of the question options'
            }, {
                status: 400
            });
        }
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            questionId: q.id,
            question: q.question,
            selectedOption,
            selectedIndex,
            isCorrect: selectedIndex === q.correctIndex,
            correctAnswer: q.options[q.correctIndex],
            explanation: q.explanation,
            marks: q.marks,
            importance: q.importance,
            showedAnswer: true
        });
    } catch (e) {
        console.error('Analyze-video POST error:', e);
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            error: 'Internal server error'
        }, {
            status: 500
        });
    }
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

//# sourceMappingURL=%5Broot-of-the-server%5D__1rq613wztuwdy._.js.map