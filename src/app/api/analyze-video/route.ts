import { NextResponse } from 'next/server';
import { YoutubeTranscript } from 'youtube-transcript';
import { callOpenRouter } from '@/lib/openrouter';

const OPENROUTER_BASE = 'https://openrouter.ai/api/v1';
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

export type QuestionType = 'mcq' | 'descriptive' | 'short-answer' | 'long-answer' | 'numerical';

/**
 * Full question shape — kept server-side only. correctIndex / answer /
 * explanation are NEVER serialized to the client by GET; they are revealed by
 * POST after the user submits an answer (same anti-leak pattern as /api/questions).
 */
interface FullQuestion {
  id: string;
  question: string;
  type: QuestionType;
  options: string[];
  correctIndex: number;
  answer: string;
  explanation: string;
  source: string;
  marks: number;
  importance: 'High' | 'Medium' | 'Critical';
}

/** Public shape returned by GET — zero answer information. */
interface PublicQuestion {
  id: string;
  question: string;
  type: QuestionType;
  options?: string[];   // present only when type === 'mcq'
  source: string;
  marks: number;
  importance: 'High' | 'Medium' | 'Critical';
}

function stripQuestion(q: FullQuestion): PublicQuestion {
  const publicQ: PublicQuestion = {
    id: q.id,
    question: q.question,
    type: q.type,
    source: q.source,
    marks: q.marks,
    importance: q.importance,
  };
  if (q.type === 'mcq') publicQ.options = q.options;
  return publicQ;
}

interface Analysis {
  topic: string;
  examType: string;
  video: { id: string; title: string; channel: string; url: string } | null;
  transcriptAvailable: boolean;
  transcriptLength: number;
  notes: string;
  questions: FullQuestion[];
  source: string;
}

/**
 * Server-side cache of analyses keyed by "topic::examType" (lowercased).
 * The full questions (with answers) live ONLY here. POST looks answers up in
 * this map — the client never receives correctIndex until it submits a guess.
 * Same trade-off as the Map in /api/questions: per-process only.
 */
const analysisCache = new Map<string, Analysis>();
const cacheKey = (topic: string, examType: string) => `${topic.trim().toLowerCase()}::${examType.trim().toLowerCase()}`;

// --- YouTube search scraping (same approach as /api/search) ---
async function youtubeSearch(topic: string): Promise<Array<{ id: string; title: string; channel: string; duration: string; views: string; url: string }>> {
  try {
    await fetch('https://www.youtube.com/', { headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' } });
    const r = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(topic)}`, {
      headers: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9', 'Cookie': '__Secure-YNID=; GPS=; YSC=; VISITOR_PRIVACY_METADATA=; __Secure-ROLLOUT_TOKEN=' },
    });
    const html = await r.text();
    const match = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
    if (!match) return [];
    let data: any;
    try { data = JSON.parse(match[1]); } catch { return []; }

    const results: Array<{ id: string; title: string; channel: string; duration: string; views: string; url: string }> = [];
    const walk = (obj: any) => {
      if (!obj || typeof obj !== 'object') return;
      if ('videoRenderer' in obj) {
        const vr = obj.videoRenderer;
        const title = (vr.title?.runs || []).map((r: any) => r.text).join('');
        const channel = (vr.ownerText?.simpleText || vr.ownerText?.runs?.map((r: any) => r.text).join('')) || 'Unknown';
        const duration = vr.lengthText?.simpleText || '';
        const views = vr.viewCountText?.simpleText || '';
        const videoId = vr.videoId;
        if (videoId) results.push({ id: videoId, title, channel, duration, views, url: `https://www.youtube.com/watch?v=${videoId}` });
      }
      for (const key in obj) if (typeof obj[key] === 'object' && obj[key] !== null) walk(obj[key]);
      if (Array.isArray(obj)) for (const item of obj) walk(item);
    };
    walk(data);
    return results;
  } catch (e) {
    console.error('YouTube search error:', e);
    return [];
  }
}

/** "12:34" | "1:02:03" -> seconds; returns 0 for live/missing durations. */
function durationToSeconds(d: string): number {
  if (!d || !/^\d+(:\d{2}){1,2}$/.test(d)) return 0;
  const parts = d.split(':').map(Number);
  return parts.length === 3
    ? parts[0] * 3600 + parts[1] * 60 + parts[2]
    : parts[0] * 60 + parts[1];
}

/**
 * Pick the best lecture candidate: search results for a topic often surface
 * Shorts (< 60s), which make poor transcripts. Prefer the first video that is
 * at least 5 minutes long; fall back to the first result.
 */
function pickLectureVideo(videos: Array<{ id: string; title: string; channel: string; duration: string; views: string; url: string }>) {
  return videos.find(v => durationToSeconds(v.duration) >= 300) || videos[0] || null;
}

/** English captions first, then auto-detect any available track. */
async function fetchTranscript(videoId: string): Promise<string> {
  // Try multiple language configs — YouTube uses language suffixes differently
  const attempts: Array<{ lang?: string }> = [
    { lang: 'en' },
    { lang: 'en-US' },
    { lang: 'hi' },
    { lang: 'bn' },
    {}, // default — let the library pick the first available track
  ];
  for (const cfg of attempts) {
    try {
      const resp = await YoutubeTranscript.fetchTranscript(videoId, cfg);
      const text = (resp || []).map(r => r.text).join(' ').replace(/\s+/g, ' ').trim();
      if (text) return text.slice(0, 25000);
    } catch (e) {
      console.error(`Transcript fetch error (lang=${cfg.lang ?? 'default'}):`, e);
    }
  }
  return '';
}

/**
 * Calls OpenRouter with model fallback (gpt-4o-mini then llama-3.2-3b-instruct).
 * Uses the shared key-rotating client from '@/lib/openrouter'.
 */
async function callOpenRouterWithFallback(messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>, maxTokens = 6000): Promise<string> {
  for (const model of ['openai/gpt-4o-mini', 'meta-llama/llama-3.2-3b-instruct']) {
    const content = await callOpenRouter({
      messages,
      model,
      maxTokens,
      temperature: 0.4,
    });
    if (content) return content;
  }
  return '';
}

/** Parse, validate and id-assign the LLM's questions. Bad items are dropped. */
function sanitizeQuestions(rawQuestions: any[]): FullQuestion[] {
  const typeSet = new Set(['mcq', 'short-answer', 'descriptive', 'long-answer', 'numerical']);

  return rawQuestions
    .filter((q: any) =>
      q &&
      typeof q.question === 'string' &&
      typeSet.has(q.type || 'mcq') &&
      typeof (q.answer || '') === 'string' && (q.answer || '').length > 0 &&
      (q.type === 'mcq'
        ? Array.isArray(q.options) && q.options.length === 4 && q.options.every((o: any) => typeof o === 'string')
        : true)
    )
    .map((q: any, i: number) => {
      const type: QuestionType = typeSet.has(q.type) ? q.type : 'mcq';
      return {
        id: String(i + 1),
        question: q.question,
        type,
        options: type === 'mcq' ? (q.options as string[]) : [],
        correctIndex: type === 'mcq' && Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < 4 ? q.correctIndex : 0,
        answer: typeof q.answer === 'string' ? q.answer : (type === 'mcq' ? (q.options?.[q.correctIndex] || '') : ''),
        explanation: typeof q.explanation === 'string' ? q.explanation : '',
        source: typeof q.source === 'string' ? q.source : 'Video Lecture Transcript',
        marks: [2, 4, 5].includes(q.marks) ? q.marks : 4,
        importance: ['High', 'Medium', 'Critical'].includes(q.importance) ? q.importance : 'High',
      };
    });
}

async function runAnalysis(topic: string, examType: string): Promise<Analysis> {
  // 1. Find a lecture video for the topic
  const videos = await youtubeSearch(topic);
  const topVideo = pickLectureVideo(videos);

  // 2. Fetch transcript (best effort)
  let transcript = '';
  if (topVideo) transcript = await fetchTranscript(topVideo.id);

  // 3. Build LLM prompt
  const systemPrompt = `You are Akshsam AI, an expert exam-prep tutor for Indian students (JEE, NEET, CBSE, UPSC, GATE). You analyze a YouTube lecture transcript and produce high-quality study material.

You MUST respond with ONLY valid JSON, no markdown fences, no preamble. Exact shape:
{
  "notes": "Markdown string with comprehensive revision notes derived from the video lecture",
  "questions": [
    {
      "question": "...",
      "type": "mcq",
      "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
      "correctIndex": 0,
      "answer": "...",
      "explanation": "...",
      "source": "Video Lecture Transcript",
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
      "source": "Video Lecture Transcript",
      "marks": 3,
      "importance": "Medium"
    }
  ]
}

Notes requirements:
- Markdown formatted, comprehensive, exam-focused.
- Sections: Overview, Core Concepts, Key Formulae/Facts, Exam Patterns, Worked Example, Common Mistakes, Quick Revision Checklist.
- Base content on the transcript; do not hallucinate unrelated facts.

Questions requirements:
- 4-6 questions total, mix ~60% MCQ and ~40% non-MCQ (short-answer, descriptive, long-answer, numerical).
- Each MCQ has exactly 4 options labeled A)-D), correctIndex 0-3, and an "answer" field holding the correct option text.
- Each non-MCQ has options: [], correctIndex: 0, and an "answer" field with the reference text answer.
- marks: 2, 4, or 5. importance: High/Medium/Critical.
- Varied styles: conceptual, numerical, application.`;

  const userPrompt = `Topic: ${topic}
Exam Type: ${examType}
${topVideo ? `Video Title: ${topVideo.title}\nVideo Channel: ${topVideo.channel}\n` : ''}
${transcript ? `Video Transcript (partial):\n${transcript}\n` : 'No transcript available — generate from your knowledge of this topic and typical Indian exam patterns.'}

Generate comprehensive study notes and 4-6 exam-style PYQs based on the video lecture content. Return ONLY the JSON object.`;

  let notes = '';
  let questions: FullQuestion[] = [];
  let source = 'OpenRouter LLM (video transcript analysis)';

  const raw = await callOpenRouterWithFallback([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ]);
  if (raw) {
      let jsonText = raw.trim()
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```\s*$/i, '')
        .trim();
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

  // Fallback if the LLM failed or no API key: raw transcript excerpt as notes.
  if (!notes) {
    notes = `## Study Notes: ${topic}\n\n${transcript ? transcript.slice(0, 1500) : 'No transcript available.'}\n\n---\n*Generated by Akshsam AI*`;
    source = transcript ? 'Transcript fallback (LLM unavailable)' : 'Metadata fallback (no transcript, no LLM)';
  }

  return {
    topic,
    examType,
    video: topVideo ? { id: topVideo.id, title: topVideo.title, channel: topVideo.channel, url: topVideo.url } : null,
    transcriptAvailable: !!transcript,
    transcriptLength: transcript.length,
    notes,
    questions,
    source,
  };
}

export const dynamic = 'force-dynamic';

// GET: run (or reuse) a video analysis. Questions are returned WITHOUT answers.
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const topic = searchParams.get('topic') || '';
    const examType = searchParams.get('examType') || 'JEE / NEET';

    if (!topic.trim()) {
      return NextResponse.json({ error: 'Topic required' }, { status: 400 });
    }

    const key = cacheKey(topic, examType);
    let analysis = analysisCache.get(key);
    if (!analysis) {
      analysis = await runAnalysis(topic, examType);
      analysisCache.set(key, analysis);
    }

    return NextResponse.json({
      topic,
      examType,
      video: analysis.video,
      transcriptAvailable: analysis.transcriptAvailable,
      transcriptLength: analysis.transcriptLength,
      notes: analysis.notes,
      questions: analysis.questions.map(stripQuestion),
      source: analysis.source,
    });
  } catch (e) {
    console.error('Analyze-video API error:', e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST: submit an answer for a video-analysis question. The correct answer and
// explanation are revealed only here, looked up from the server-side cache.
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { topic, examType, questionId, selectedOption, userAnswer } = body;

    if (!topic || !questionId) {
      return NextResponse.json({ error: 'topic and questionId required' }, { status: 400 });
    }

    const key = cacheKey(topic, examType || 'JEE / NEET');
    const analysis = analysisCache.get(key);
    if (!analysis) {
      return NextResponse.json(
        { error: 'No video analysis found for this topic — run the analysis again from the search page.' },
        { status: 404 }
      );
    }

    const q = analysis.questions.find(qq => qq.id === questionId);
    if (!q) {
      return NextResponse.json({ error: 'Question not found' }, { status: 404 });
    }

    if (q.type === 'mcq') {
      if (!selectedOption) {
        return NextResponse.json({ error: 'selectedOption required for MCQ' }, { status: 400 });
      }
      const selectedIndex = q.options.indexOf(selectedOption);
      if (selectedIndex === -1) {
        return NextResponse.json({ error: 'selectedOption must be one of the question options' }, { status: 400 });
      }

      return NextResponse.json({
        questionId: q.id,
        question: q.question,
        type: q.type,
        selectedOption,
        selectedIndex,
        isCorrect: selectedIndex === q.correctIndex,
        correctAnswer: q.options[q.correctIndex],
        explanation: q.explanation,
        marks: q.marks,
        importance: q.importance,
        showedAnswer: true,
      });
    }

    // Non-MCQ: self-assessment — reveal the reference answer so the student can compare.
    const submitted = typeof userAnswer === 'string' ? userAnswer.trim() : '';
    return NextResponse.json({
      questionId: q.id,
      question: q.question,
      type: q.type,
      userAnswer: submitted,
      referenceAnswer: q.answer,
      explanation: q.explanation,
      marks: q.marks,
      importance: q.importance,
      showedAnswer: true,
      evaluated: true,
    });
  } catch (e) {
    console.error('Analyze-video POST error:', e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
