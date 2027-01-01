import { NextResponse } from 'next/server';
import { callOpenRouter } from '@/lib/openrouter';

export const maxDuration = 60;

interface Flashcard {
  id: string;
  front: string;
  back: string;
  question: string; // Alias for front
  answer: string; // Alias for back
  tags: string[];
  difficulty: 'easy' | 'medium' | 'hard';
}

async function generateFlashcardsWithLLM(topic: string, examType: string, count: number): Promise<Flashcard[]> {
  const systemPrompt = `You are Akshsam AI, an expert exam-prep tutor for Indian students (JEE, NEET, CBSE, UPSC, GATE). Generate high-quality flashcards for spaced repetition learning.

You MUST respond with ONLY valid JSON, no markdown fences, no preamble. Exact shape:
{
  "flashcards": [
    {
      "front": "Question or concept",
      "back": "Answer with explanation",
      "tags": ["Physics", "Mechanics", "JEE"],
      "difficulty": "medium"
    }
  ]
}

Requirements:
- Generate exactly ${count} flashcards
- Front side: Clear question, definition request, or concept name
- Back side: Concise but complete answer with key formulas/points
- Tags: 2-3 relevant tags (subject, topic, exam)
- Difficulty: easy/medium/hard distributed
- Topic: ${topic} for ${examType} exam
- Use LaTeX for math formulas (e.g., $F = ma$, $\int x dx = x^2/2 + C$)
- Include concept cards, formula cards, and application cards`;

  const userPrompt = `Generate flashcards for: ${topic}
Exam: ${examType}
Count: ${count}

Return ONLY the JSON object.`;

  try {
    const raw = await callOpenRouter({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      model: process.env.QUESTIONS_MODEL || 'openai/gpt-4o-mini',
      maxTokens: 6000,
      temperature: 0.4,
    });

    if (!raw) return [];

    let jsonText = raw.trim()
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```\s*$/i, '')
      .trim();

    const first = jsonText.indexOf('{');
    const last = jsonText.lastIndexOf('}');
    if (first !== -1 && last > first) jsonText = jsonText.slice(first, last + 1);

    const parsed = JSON.parse(jsonText);
    const cards = Array.isArray(parsed.flashcards) ? parsed.flashcards : [];

    return cards
      .filter((c: any) => c && typeof c.front === 'string' && typeof c.back === 'string')
      .map((c: any, i: number) => ({
        id: String(i + 1),
        front: c.front,
        back: c.back,
        question: c.front, // Alias for frontend compatibility
        answer: c.back, // Alias for frontend compatibility
        tags: Array.isArray(c.tags) ? c.tags.filter((t: any) => typeof t === 'string').slice(0, 3) : [],
        difficulty: ['easy', 'medium', 'hard'].includes(c.difficulty) ? c.difficulty : 'medium',
      }));
  } catch (e) {
    console.error('Flashcards LLM generation error:', e);
    return [];
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const topic = (body.topic || '').trim();
    const examType = (body.examType || 'JEE / NEET').trim();
    const count = Math.min(Math.max(Number(body.count) || 20, 10), 50);

    if (!topic) {
      return NextResponse.json({ error: 'Topic required' }, { status: 400 });
    }

    const flashcards = await generateFlashcardsWithLLM(topic, examType, count);

    if (flashcards.length === 0) {
      return NextResponse.json({
        flashcards: [],
        fallback: true,
        message: 'Could not generate flashcards. Please try again.'
      });
    }

    return NextResponse.json({ flashcards });
  } catch (e) {
    console.error('Flashcards API error:', e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}