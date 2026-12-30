module.exports=["[project]/src/app/api/questions/route.ts [app-route] (ecmascript)",((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "GET",
    ()=>GET,
    "POST",
    ()=>POST
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$openrouter$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/lib/openrouter.ts [app-route] (ecmascript)");
;
;
function stripQuestion(q) {
    const publicQ = {
        id: q.id,
        question: q.question,
        type: q.type,
        source: q.source,
        marks: q.marks,
        importance: q.importance
    };
    if (q.type === 'mcq') publicQ.options = q.options;
    return publicQ;
}
// Topic-specific fallback bank with REAL reference answers (server-side only)
const INDIAN_EXAM_QUESTIONS = [
    {
        id: '1',
        question: 'What is the primary governing principle behind electromagnetic induction?',
        type: 'mcq',
        options: [
            'Conservation of angular momentum',
            "Faraday's law of induction: a changing magnetic flux induces an EMF",
            'Direct proportional linearity',
            'Zero-sum vector cancellation'
        ],
        correctIndex: 1,
        answer: "Faraday's law of induction",
        explanation: "Faraday's law states that EMF is induced proportional to the rate of change of magnetic flux: EMF = -N(dΦ/dt). It is the foundational principle for transformers, generators, and inductors.",
        source: 'Curated Indian exam question bank',
        marks: 4,
        importance: 'Critical'
    },
    {
        id: '2',
        question: 'In the light-dependent reactions of photosynthesis, what is the primary electron donor?',
        type: 'mcq',
        options: [
            'Carbon dioxide',
            'Water',
            'Glucose',
            'Oxygen'
        ],
        correctIndex: 1,
        answer: 'Water',
        explanation: 'Water is split (photolysis) at Photosystem II, donating electrons to replace those excited by light. This also releases O₂ as a byproduct.',
        source: 'Curated Indian exam question bank',
        marks: 3,
        importance: 'High'
    },
    {
        id: '3',
        question: 'Article 21 of the Indian Constitution protects which of the following?',
        type: 'mcq',
        options: [
            'Freedom of speech and expression',
            'Protection of life and personal liberty',
            'Right to education',
            'Right to equality'
        ],
        correctIndex: 1,
        answer: 'Protection of life and personal liberty',
        explanation: 'Article 21 guarantees that no person shall be deprived of life or personal liberty except according to procedure established by law. It is the most litigated fundamental right in India.',
        source: 'Curated Indian exam question bank',
        marks: 4,
        importance: 'High'
    },
    {
        id: '4',
        question: 'The definite integral ∫ₐᵇ f(x) dx represents which of the following?',
        type: 'mcq',
        options: [
            'The slope of f(x) at x',
            'The area under the curve y = f(x) from x=a to x=b',
            'The antiderivative of f(x)',
            'The maximum value of f(x) on [a,b]'
        ],
        correctIndex: 1,
        answer: 'The area under the curve y = f(x) from x=a to x=b',
        explanation: 'The definite integral computes the signed area under the curve between the limits a and b (Fundamental Theorem of Calculus links it to antiderivatives).',
        source: 'Curated Indian exam question bank',
        marks: 3,
        importance: 'High'
    },
    {
        id: '5',
        question: 'What is the SI unit of the electric field?',
        type: 'mcq',
        options: [
            'Newton (N)',
            'Volt per metre (V/m)',
            'Joule per coulomb (J/C)',
            'Ampere (A)'
        ],
        correctIndex: 1,
        answer: 'Volt per metre (V/m)',
        explanation: 'Electric field E = F/q, so its unit is N/C. Since 1 V/m = 1 N/C, both are correct SI expressions; V/m is standard.',
        source: 'Curated Indian exam question bank',
        marks: 2,
        importance: 'Medium'
    },
    {
        id: '6',
        question: 'Which gas is the primary contributor to the enhanced greenhouse effect caused by human activity?',
        type: 'mcq',
        options: [
            'Oxygen (O₂)',
            'Nitrogen (N₂)',
            'Carbon dioxide (CO₂)',
            'Argon (Ar)'
        ],
        correctIndex: 2,
        answer: 'Carbon dioxide (CO₂)',
        explanation: 'CO₂ from fossil fuel combustion and deforestation is the largest long-lived contributor to human-driven radiative forcing.',
        source: 'Curated Indian exam question bank',
        marks: 2,
        importance: 'Medium'
    },
    {
        id: '7',
        question: "According to Lenz's law, the direction of the induced current is such that it:",
        type: 'mcq',
        options: [
            'Aids the change in magnetic flux that produced it',
            'Opposes the change in magnetic flux that produced it',
            'Has no relation to the change in flux',
            'Always increases the magnetic flux'
        ],
        correctIndex: 1,
        answer: "Opposes the change in magnetic flux that produced it",
        explanation: "Lenz's law is the negative sign in Faraday's law: the induced EMF/current opposes the change in magnetic flux, conserving energy.",
        source: 'Curated Indian exam question bank',
        marks: 4,
        importance: 'High'
    },
    {
        id: '8',
        question: 'A metal rod moves at constant velocity through a uniform magnetic field. An EMF is induced across the rod because:',
        type: 'mcq',
        options: [
            'The rod charges up due to friction with the field',
            'Charge carriers in the rod experience a magnetic force q(v × B)',
            'The magnetic field changes with time inside the rod',
            'The rod converts mechanical energy into heat by itself'
        ],
        correctIndex: 1,
        answer: 'Charge carriers in the rod experience a magnetic force q(v × B)',
        explanation: 'Motional EMF: when a conductor moves through a B-field, free charges experience q(v × B) and separate, producing EMF = Bℓv (for perpendicular motion). No time-varying field is needed.',
        source: 'Curated Indian exam question bank',
        marks: 5,
        importance: 'Critical'
    },
    {
        id: '9',
        question: 'The Calvin cycle (light-independent reactions) of photosynthesis takes place in the:',
        type: 'mcq',
        options: [
            'Stroma of the chloroplast',
            'Thylakoid membrane',
            'Inner mitochondrial membrane',
            'Cytoplasm'
        ],
        correctIndex: 0,
        answer: 'Stroma of the chloroplast',
        explanation: 'The Calvin cycle uses ATP and NADPH from the light reactions to fix CO₂ into sugars, and it occurs in the stroma.',
        source: 'Curated Indian exam question bank',
        marks: 4,
        importance: 'High'
    },
    {
        id: '10',
        question: 'The immediate carbohydrate product of the Calvin cycle that is used to build glucose is:',
        type: 'mcq',
        options: [
            'G3P (glyceraldehyde-3-phosphate)',
            'ATP',
            'NADPH',
            'RuBP'
        ],
        correctIndex: 0,
        answer: 'G3P (glyceraldehyde-3-phosphate)',
        explanation: 'Each turn of the Calvin cycle fixes one CO₂ and produces G3P; two G3P molecules combine to form glucose.',
        source: 'Curated Indian exam question bank',
        marks: 4,
        importance: 'High'
    },
    // --- Non-MCQ fallback questions ---
    {
        id: '11',
        question: "State Faraday's law of electromagnetic induction and write the expression for induced EMF.",
        type: 'descriptive',
        options: [],
        correctIndex: 0,
        answer: "Faraday's law: the magnitude of induced EMF is equal to the rate of change of magnetic flux linkage, EMF = -N(dΦ/dt), where N is the number of turns and Φ is the magnetic flux.",
        explanation: 'The negative sign (Lenz\'s law) indicates the induced EMF opposes the change in flux that produced it.',
        source: 'Curated Indian exam question bank',
        marks: 5,
        importance: 'Critical'
    },
    {
        id: '12',
        question: 'What is the SI unit of electric field, and show that V/m equals N/C.',
        type: 'short-answer',
        options: [],
        correctIndex: 0,
        answer: 'SI unit is volt per metre (V/m), equivalent to newton per coulomb (N/C), since E = F/q and 1 V/m = 1 N/C.',
        explanation: 'E = F/q → unit is N/C; potential difference V = Ed → E = V/d → unit V/m. Both are dimensionally identical.',
        source: 'Curated Indian exam question bank',
        marks: 3,
        importance: 'High'
    },
    {
        id: '13',
        question: 'A 100 W bulb is connected to a 220 V mains supply. Calculate the current drawn by the bulb.',
        type: 'numerical',
        options: [],
        correctIndex: 0,
        answer: 'I = P/V = 100/220 ≈ 0.455 A (about 0.45 A).',
        explanation: 'Power P = VI, so current I = P/V = 100 W ÷ 220 V = 0.4545... A ≈ 0.45 A.',
        source: 'Curated Indian exam question bank',
        marks: 2,
        importance: 'Medium'
    },
    {
        id: '14',
        question: 'Explain how photolysis of water supports the light-dependent reactions of photosynthesis.',
        type: 'short-answer',
        options: [],
        correctIndex: 0,
        answer: 'Photolysis splits water at Photosystem II, releasing electrons to replace those excited by light, H⁺ ions for the proton gradient, and O₂ as a byproduct.',
        explanation: 'The electrons from water replenish the reaction centre; the H⁺ contributes to the proton-motive force used by ATP synthase; O₂ is released.',
        source: 'Curated Indian exam question bank',
        marks: 3,
        importance: 'High'
    },
    {
        id: '15',
        question: 'Describe the role of the stroma in the Calvin cycle of photosynthesis.',
        type: 'descriptive',
        options: [],
        correctIndex: 0,
        answer: 'The Calvin cycle occurs in the stroma of the chloroplast. It uses ATP and NADPH (from the light reactions) to fix CO₂ into G3P, which is then used to build glucose and regenerate RuBP.',
        explanation: 'Light reactions occur in thylakoid membranes; the light-independent (Calvin) cycle occurs in the stroma where carbon fixation happens.',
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
            '8',
            '11',
            '13'
        ].includes(q.id)),
    'photosynthesis': INDIAN_EXAM_QUESTIONS.filter((q)=>[
            '2',
            '9',
            '10',
            '14',
            '15'
        ].includes(q.id)),
    'fundamental rights': INDIAN_EXAM_QUESTIONS.filter((q)=>[
            '3'
        ].includes(q.id)),
    'integral': INDIAN_EXAM_QUESTIONS.filter((q)=>[
            '4'
        ].includes(q.id)),
    'electric field': INDIAN_EXAM_QUESTIONS.filter((q)=>[
            '5',
            '12'
        ].includes(q.id)),
    'greenhouse effect': INDIAN_EXAM_QUESTIONS.filter((q)=>[
            '6'
        ].includes(q.id))
};
const TOPIC_CONCEPTS = {
    'electromagnetic induction': [
        /induction|faraday|lenz|motional emf|flux|generator|transformer|electromotive|back emf|self induction|mutual induction/i
    ],
    'photosynthesis': [
        /photosynthesis|chloroplast|thylakoid|strom|lumen|light reaction|dark reaction|calvin cycle|rubisco|photolysis|photosystem|g3p|glucose|co2|carbon dioxide|atp|nadph|photorespiration|light-independent|light-dependent/i
    ],
    'fundamental rights': [
        /fundamental right|article|constitution|liberty|right to education|right to equality|rights/i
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
/**
 * Generate questions via OpenRouter with key rotation (shared client). Falls
 * back to llama-3.2-3b if gpt-4o-mini isn't available on the key(s).
 */ async function callOpenRouterStrong(messages) {
    for (const model of [
        'openai/gpt-4o-mini',
        'meta-llama/llama-3.2-3b-instruct'
    ]){
        const content = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$lib$2f$openrouter$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["callOpenRouter"])(messages, {
            model,
            maxTokens: 4096,
            temperature: 0.3
        });
        if (content) return content;
    }
    return '';
}
const questionCache = new Map();
const cacheKey = (topic)=>topic.trim().toLowerCase();
async function generateQuestionsWithLLM(topic) {
    const systemPrompt = `You are Eggsam AI, an expert at generating high-quality, exam-style questions for Indian students (JEE, NEET, CBSE, UPSC, GATE).

You must respond with ONLY valid JSON. No markdown fences, no preamble, no trailing text. Exact shape:
{
  "questions": [
    {
      "question": "...",
      "type": "mcq",
      "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
      "correctIndex": 0,
      "answer": "...",
      "explanation": "...",
      "source": "NCERT Chapter 6, Exercise 6.1",
      "marks": 4,
      "importance": "High"
    },
    {
      "question": "...",
      "type": "short-answer",
      "options": [],
      "correctIndex": 0,
      "answer": "...",
      "explanation": "...",
      "source": "NCERT Exemplar",
      "marks": 3,
      "importance": "High"
    }
  ]
}

Question types:
- "mcq": exactly 4 options labeled A)-D), correctIndex 0-3. answer = correct option text.
- "short-answer": brief text answer, options: [], correctIndex: 0.
- "descriptive": paragraph-length text answer, options: [], correctIndex: 0.
- "long-answer": detailed essay-style answer, options: [], correctIndex: 0.
- "numerical": worked numerical answer with value and units, options: [], correctIndex: 0.

Requirements:
- Generate 4-6 questions relevant to the topic. Mix MCQs (~60%) with non-MCQs (~40%).
- Every question must have an "answer" field (the reference answer).
- Explanations concise and exam-focused.
- source: The origin (e.g., "NCERT Textbook", "JEE Previous Year Question").
- Marks: 2, 4, or 5 only. Importance: "High", "Medium", or "Critical".
- Vary the style: conceptual, numerical, and application.`;
    const userPrompt = `Topic: ${topic}

CRITICAL: You are an exam preparation expert. Generate 4-6 high-quality, exam-style questions (JEE/NEET/CBSE/UPSC level) for THIS SPECIFIC TOPIC "${topic}" ONLY.
- Ensure every single question is directly relevant to "${topic}".
- DO NOT generate questions about other topics, subjects, or general knowledge.
- Include a mix of MCQs and non-MCQ types (short-answer, descriptive, numerical).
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
        const valid = questions.filter((q)=>q && typeof q.question === 'string' && [
                'mcq',
                'short-answer',
                'descriptive',
                'long-answer',
                'numerical'
            ].includes(q.type || 'mcq') && (q.type === 'mcq' ? Array.isArray(q.options) && q.options.length === 4 && Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < 4 : typeof (q.answer || '') === 'string' && (q.answer || '').length > 0)).map((q, i)=>{
            const type = [
                'mcq',
                'short-answer',
                'descriptive',
                'long-answer',
                'numerical'
            ].includes(q.type) ? q.type : 'mcq';
            return {
                id: String(i + 1),
                question: q.question,
                type,
                options: type === 'mcq' ? q.options : [],
                correctIndex: type === 'mcq' && Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < 4 ? q.correctIndex : 0,
                answer: typeof q.answer === 'string' ? q.answer : type === 'mcq' ? q.options?.[q.correctIndex] || '' : '',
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
            };
        });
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
    questions = await generateQuestionsWithLLM(topic);
    if (!questions) {
        questions = getFallbackQuestions(topic);
    }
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
        const source = 'OpenRouter LLM (generated PYQs)';
        const regenerate = searchParams.get('regenerate') === '1';
        if (regenerate) {
            questionCache.delete(cacheKey(topic));
        }
        const questions = await getQuestions(topic);
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            topic,
            questions: questions.map(stripQuestion),
            source,
            regenerate,
            note: 'Answer and explanation are only revealed after you select an option (MCQ) or submit your answer (non-MCQ) via POST.'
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
        const { topic, questionId, selectedOption, userAnswer } = body;
        if (!topic || !questionId) {
            return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                error: 'Topic and questionId required'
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
        if (q.type === 'mcq') {
            if (!selectedOption) {
                return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
                    error: 'selectedOption required for MCQ'
                }, {
                    status: 400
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
                type: q.type,
                selectedOption,
                selectedIndex,
                isCorrect,
                correctAnswer: q.options[q.correctIndex],
                explanation: q.explanation,
                marks: q.marks,
                importance: q.importance,
                showedAnswer: true
            });
        }
        // Non-MCQ: self-assessment — reveal the reference answer so the student can compare.
        const submitted = typeof userAnswer === 'string' ? userAnswer.trim() : '';
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            questionId: q.id,
            question: q.question,
            type: q.type,
            userAnswer: submitted,
            referenceAnswer: q.answer,
            explanation: q.explanation,
            marks: q.marks,
            importance: q.importance,
            showedAnswer: true,
            evaluated: true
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

//# sourceMappingURL=%5Broot-of-the-server%5D__0xowd_7ji_fl9._.js.map