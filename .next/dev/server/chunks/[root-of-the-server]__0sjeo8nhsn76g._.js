module.exports=["[project]/src/app/api/questions/route.ts [app-route] (ecmascript)",((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "GET",
    ()=>GET,
    "POST",
    ()=>POST
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/server.js [app-route] (ecmascript)");
;
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || '';
const OPENROUTER_BASE = 'https://openrouter.ai/api/v1';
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
// Topic-specific fallback bank with REAL correct answers (server-side only)
const INDIAN_EXAM_QUESTIONS = [
    {
        id: '1',
        question: 'What is the primary governing principle behind electromagnetic induction?',
        options: [
            'Conservation of angular momentum',
            'Faraday\'s law of induction: a changing magnetic flux induces an EMF',
            'Direct proportional linearity',
            'Zero-sum vector cancellation'
        ],
        correctIndex: 1,
        explanation: 'Faraday\'s law states that EMF is induced proportional to the rate of change of magnetic flux: EMF = -N(dΦ/dt). It is the foundational principle for transformers, generators, and inductors.',
        source: 'Curated Indian exam question bank',
        marks: 4,
        importance: 'Critical'
    },
    {
        id: '2',
        question: 'In the light-dependent reactions of photosynthesis, what is the primary electron donor?',
        options: [
            'Carbon dioxide',
            'Water',
            'Glucose',
            'Oxygen'
        ],
        correctIndex: 1,
        explanation: 'Water is split (photolysis) at Photosystem II, donating electrons to replace those excited by light. This also releases O₂ as a byproduct.',
        source: 'Curated Indian exam question bank',
        marks: 3,
        importance: 'High'
    },
    {
        id: '3',
        question: 'Article 21 of the Indian Constitution protects which of the following?',
        options: [
            'Freedom of speech and expression',
            'Protection of life and personal liberty',
            'Right to education',
            'Right to equality'
        ],
        correctIndex: 1,
        explanation: 'Article 21 guarantees that no person shall be deprived of life or personal liberty except according to procedure established by law. It is the most litigated fundamental right in India.',
        source: 'Curated Indian exam question bank',
        marks: 4,
        importance: 'High'
    },
    {
        id: '4',
        question: 'The definite integral ∫ₐᵇ f(x) dx represents which of the following?',
        options: [
            'The slope of f(x) at x',
            'The area under the curve y = f(x) from x=a to x=b',
            'The antiderivative of f(x)',
            'The maximum value of f(x) on [a,b]'
        ],
        correctIndex: 1,
        explanation: 'The definite integral computes the signed area under the curve between the limits a and b (Fundamental Theorem of Calculus links it to antiderivatives).',
        source: 'Curated Indian exam question bank',
        marks: 3,
        importance: 'High'
    },
    {
        id: '5',
        question: 'What is the SI unit of the electric field?',
        options: [
            'Newton (N)',
            'Volt per metre (V/m)',
            'Joule per coulomb (J/C)',
            'Ampere (A)'
        ],
        correctIndex: 1,
        explanation: 'Electric field E = F/q, so its unit is N/C. Since 1 V/m = 1 N/C, both are correct SI expressions; V/m is standard.',
        source: 'Curated Indian exam question bank',
        marks: 2,
        importance: 'Medium'
    },
    {
        id: '6',
        question: 'Which gas is the primary contributor to the enhanced greenhouse effect caused by human activity?',
        options: [
            'Oxygen (O₂)',
            'Nitrogen (N₂)',
            'Carbon dioxide (CO₂)',
            'Argon (Ar)'
        ],
        correctIndex: 2,
        explanation: 'CO₂ from fossil fuel combustion and deforestation is the largest long-lived contributor to human-driven radiative forcing.',
        source: 'Curated Indian exam question bank',
        marks: 2,
        importance: 'Medium'
    },
    {
        id: '7',
        question: 'According to Lenz\'s law, the direction of the induced current is such that it:',
        options: [
            'Aids the change in magnetic flux that produced it',
            'Opposes the change in magnetic flux that produced it',
            'Has no relation to the change in flux',
            'Always increases the magnetic flux'
        ],
        correctIndex: 1,
        explanation: 'Lenz\'s law is the negative sign in Faraday\'s law: the induced EMF/current opposes the change in magnetic flux, conserving energy. It is a consequence of energy conservation, not a separate effect.',
        source: 'Curated Indian exam question bank',
        marks: 4,
        importance: 'High'
    },
    {
        id: '8',
        question: 'A metal rod moves at constant velocity through a uniform magnetic field. An EMF is induced across the rod because:',
        options: [
            'The rod charges up due to friction with the field',
            'Charge carriers in the rod experience a magnetic force q(v × B)',
            'The magnetic field changes with time inside the rod',
            'The rod converts mechanical energy into heat by itself'
        ],
        correctIndex: 1,
        explanation: 'Motional EMF: when a conductor moves through a B-field, free charges experience q(v × B) and separate, producing EMF = Bℓv (for perpendicular motion). No time-varying field is needed.',
        source: 'Curated Indian exam question bank',
        marks: 5,
        importance: 'Critical'
    },
    {
        id: '9',
        question: 'The Calvin cycle (light-independent reactions) of photosynthesis takes place in the:',
        options: [
            'Stroma of the chloroplast',
            'Thylakoid membrane',
            'Inner mitochondrial membrane',
            'Cytoplasm'
        ],
        correctIndex: 0,
        explanation: 'The Calvin cycle uses ATP and NADPH from the light reactions to fix CO₂ into sugars, and it occurs in the stroma. The light reactions themselves occur in the thylakoid membranes.',
        source: 'Curated Indian exam question bank',
        marks: 4,
        importance: 'High'
    },
    {
        id: '10',
        question: 'The immediate carbohydrate product of the Calvin cycle that is used to build glucose is:',
        options: [
            'G3P (glyceraldehyde-3-phosphate)',
            'ATP',
            'NADPH',
            'RuBP'
        ],
        correctIndex: 0,
        explanation: 'Each turn of the Calvin cycle fixes one CO₂ and produces G3P; two G3P molecules combine to form glucose. RuBP is the CO₂ acceptor that is regenerated, not the product.',
        source: 'Curated Indian exam question bank',
        marks: 4,
        importance: 'High'
    }
];
const TOPIC_MAP = {
    'electromagnetic induction': 'electromagnetic induction',
    'electromagnetic induction jee': 'electromagnetic induction',
    'jee electromagnetic induction': 'electromagnetic induction',
    'photosynthesis': 'photosynthesis',
    'photosynthesis class 12': 'photosynthesis',
    'photosynthesis biology': 'photosynthesis',
    'fundamental rights': 'fundamental rights',
    'fundamental rights upsc': 'fundamental rights',
    'upsc fundamental rights': 'fundamental rights',
    'integral': 'integral',
    'integrals': 'integral',
    'class 12 maths integrals': 'integral',
    'integrals class 12': 'integral',
    'electric field': 'electric field',
    'electric field class 12': 'electric field',
    'greenhouse effect': 'greenhouse effect',
    'greenhouse gases': 'greenhouse effect',
    'class 12 physics': 'electromagnetic induction',
    'jee physics': 'electromagnetic induction',
    'class 12 biology': 'photosynthesis',
    'neet physics': 'electromagnetic induction'
};
const FALLBACK_BY_TOPIC = {
    'electromagnetic induction': INDIAN_EXAM_QUESTIONS.filter((q)=>[
            '1',
            '7',
            '8'
        ].includes(q.id)),
    'photosynthesis': INDIAN_EXAM_QUESTIONS.filter((q)=>[
            '2',
            '9',
            '10'
        ].includes(q.id)),
    'fundamental rights': INDIAN_EXAM_QUESTIONS.filter((q)=>[
            '3'
        ].includes(q.id)),
    'integral': INDIAN_EXAM_QUESTIONS.filter((q)=>[
            '4'
        ].includes(q.id)),
    'electric field': INDIAN_EXAM_QUESTIONS.filter((q)=>[
            '5'
        ].includes(q.id)),
    'greenhouse effect': INDIAN_EXAM_QUESTIONS.filter((q)=>[
            '6'
        ].includes(q.id))
};
/**
 * Concepts that count as on-topic for a given topic. Used instead of raw
 * keyword overlap because valid exam questions (e.g. Faraday's law,
 * motional EMF) rarely repeat the phrase "electromagnetic induction".
 */ const TOPIC_CONCEPTS = {
    'electromagnetic induction': [
        /induction|faraday|lenz|motional emf|flux|generator|transformer|electromotive|back emf|self induction|mutual induction/i
    ],
    'photosynthesis': [
        /photosynthesis|chloroplast|thylakoid|strom|lumen|light reaction|dark reaction|calvin cycle|rubisco|photolysis|photosystem|g3p|glucose|co2|carbon dioxide|atp|nadph|photorespiration|light-independent|light-dependent/i
    ],
    'fundamental rights': [
        /fundamental right|article|constitution|liberty|corps|lswa|first amendment|right to education|right to equality|rights/i
    ],
    'integral': [
        /integral|integration|definite integral|indefinite integral|area under|antiderivative|f(x)/i
    ],
    'electric field': [
        /electric field|electric force|coulomb|newton per coulomb|volt per meter|field line|point charge|capacitance/i
    ],
    'greenhouse effect': [
        /greenhouse|carbon dioxide|co2|co₂|radiat|radiative|forced|emission|troposphere|infrared|water vapor|methane/i
    ]
};
/** Drops LLM questions that clearly belong to a different topic. */ function filterQuestionsByTopic(topic, questions) {
    const key = topic.trim().toLowerCase();
    const concepts = TOPIC_CONCEPTS[key] ?? TOPIC_CONCEPTS[Object.keys(TOPIC_CONCEPTS).find((k)=>key.includes(k) || k.includes(key)) ?? ''];
    if (!concepts || concepts.length === 0) return questions;
    return questions.filter((q)=>concepts.some((re)=>re.test(q.question)));
}
function getFallbackQuestions(topic) {
    const topicLower = topic.trim().toLowerCase();
    const mapped = TOPIC_MAP[topicLower];
    if (mapped && FALLBACK_BY_TOPIC[mapped]) {
        return FALLBACK_BY_TOPIC[mapped];
    }
    // Generic fallback: first 3 bank questions
    return INDIAN_EXAM_QUESTIONS.slice(0, 3);
}
async function callOpenRouter(messages, maxTokens = 3072) {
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
                model: 'meta-llama/llama-3.2-3b-instruct',
                max_tokens: maxTokens,
                temperature: 0.7,
                messages
            })
        });
        if (!r.ok) {
            const errTxt = await r.text();
            console.error('OpenRouter error:', r.status, errTxt.slice(0, 300));
            return '';
        }
        const j = await r.json();
        return j.choices?.[0]?.message?.content || '';
    } catch (e) {
        console.error('OpenRouter fetch error:', e);
        return '';
    }
}
/**
 * Use a stronger model for question generation (better topic adherence),
 * falling back to llama-3.2-3b if the strong model isn't available.
 */ async function callOpenRouterStrong(messages) {
    for (const model of [
        'openai/gpt-4o-mini',
        'meta-llama/llama-3.2-3b-instruct'
    ]){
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
                    max_tokens: 4096,
                    temperature: 0.3,
                    messages
                })
            });
            if (r.ok) {
                const j = await r.json();
                return j.choices?.[0]?.message?.content || '';
            }
            console.error(`OpenRouter strong model ${model} error:`, r.status);
        } catch (e) {
            console.error(`OpenRouter strong model ${model} fetch error:`, e);
        }
    }
    return '';
}
const questionCache = new Map();
const cacheKey = (topic)=>topic.trim().toLowerCase();
async function generateQuestionsWithLLM(topic) {
    if (!OPENROUTER_API_KEY) return null;
    const systemPrompt = `You are Eggsam AI, an expert at generating high-quality, exam-style questions for Indian students (JEE, NEET, CBSE, UPSC, GATE).

You must respond with ONLY valid JSON. No markdown fences, no preamble, no trailing text. Exact shape:
{
  "questions": [
    {
      "question": "...",
      "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
      "correctIndex": 0,
      "explanation": "...",
      "source": "NCERT Chapter 6, Exercise 6.1",
      "marks": 4,
      "importance": "High"
    }
  ]
}

Requirements:
- Generate 4-6 questions relevant to the topic.
- Each question has exactly 4 options labeled A) through D).
- "correctIndex" is the 0-based index of the correct option.
- Explanations concise and exam-focused.
- source: The origin (e.g., "NCERT Textbook", "JEE Previous Year Question", "Physics Wallah Practice").
- Marks: 2, 4, or 5 only. Importance: "High", "Medium", or "Critical".
- Vary the style: conceptual, numerical, and application.`;
    const userPrompt = `Topic: ${topic}

CRITICAL: You are an exam preparation expert. Generate 4-6 high-quality, exam-style questions (JEE/NEET/CBSE/UPSC level) for THIS SPECIFIC TOPIC "${topic}" ONLY.
- Ensure every single question is directly relevant to "${topic}".
- DO NOT generate questions about other topics, subjects, or general knowledge.
- Vary the style (conceptual, numerical, application).
- Return ONLY the JSON object.`;
    const raw = await callOpenRouterStrong([
        {
            role: 'system',
            content: systemPrompt
        },
        {
            role: 'user',
            content: userPrompt
        }
    ]);
    if (!raw) return null;
    let jsonText = raw.trim();
    jsonText = jsonText.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '');
    try {
        const parsed = JSON.parse(jsonText);
        const questions = Array.isArray(parsed.questions) ? parsed.questions : [];
        console.log(`[questions] LLM returned ${questions.length} raw questions for topic="${topic}"`);
        const valid = questions.filter((q)=>q && typeof q.question === 'string' && Array.isArray(q.options) && q.options.length === 4 && Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < 4).map((q, i)=>({
                id: String(i + 1),
                question: q.question,
                options: q.options,
                correctIndex: q.correctIndex,
                explanation: typeof q.explanation === 'string' ? q.explanation : '',
                source: typeof q.source === 'string' ? q.source : 'Generated PYQ',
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
        return valid.length > 0 ? valid : null;
    } catch (e) {
        console.error('Failed to parse LLM questions JSON:', e);
        return null;
    }
}
/** Returns (and caches) the canonical question set for a topic. */ async function getQuestions(topic) {
    const key = cacheKey(topic);
    if (questionCache.has(key)) return questionCache.get(key);
    let questions = null;
    if (OPENROUTER_API_KEY) {
        questions = await generateQuestionsWithLLM(topic);
    }
    if (!questions) {
        questions = getFallbackQuestions(topic);
    }
    // Drop LLM questions that don't match the requested topic, then retry with
    // the fallback bank if we end up with nothing usable.
    const filtered = filterQuestionsByTopic(topic, questions);
    console.log(`[questions] topic="${topic}" raw=${questions.length} filtered=${filtered.length}`);
    if (filtered.length > 0) {
        questions = filtered;
    } else {
        const fallback = getFallbackQuestions(topic);
        questions = fallback.length > 0 ? fallback : questions;
    }
    questionCache.set(key, questions);
    return questions;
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
        const source = OPENROUTER_API_KEY ? 'OpenRouter LLM (generated PYQs)' : 'Curated Indian exam question bank';
        const questions = await getQuestions(topic);
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            topic,
            questions: questions.map(stripQuestion),
            source,
            note: 'Answer and explanation are only revealed after you select an option and submit via POST.'
        });
    } catch (e) {
        console.error('Questions API error:', e);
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
        const { topic, questionId, selectedOption } = body;
        if (!topic || !questionId || !selectedOption) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: 'Topic, questionId, and selectedOption required'
            }, {
                status: 400
            });
        }
        const questions = await getQuestions(topic);
        const q = questions.find((qq)=>qq.id === questionId);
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
        const isCorrect = selectedIndex === q.correctIndex;
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            questionId: q.id,
            question: q.question,
            selectedOption,
            selectedIndex,
            isCorrect,
            correctAnswer: q.options[q.correctIndex],
            explanation: q.explanation,
            marks: q.marks,
            importance: q.importance,
            showedAnswer: true
        });
    } catch (e) {
        console.error('Questions POST error:', e);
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

//# sourceMappingURL=%5Broot-of-the-server%5D__0sjeo8nhsn76g._.js.map