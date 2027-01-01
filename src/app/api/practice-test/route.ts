import { NextResponse } from 'next/server';
import { callOpenRouter } from '@/lib/openrouter';

export const maxDuration = 60;

export type QuestionType = 'mcq' | 'descriptive' | 'short-answer' | 'long-answer' | 'numerical';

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

interface PublicQuestion {
  id: string;
  question: string;
  type: QuestionType;
  options?: string[];
  source: string;
  marks: number;
  importance: 'High' | 'Medium' | 'Critical';
  correctAnswer?: string; // For MCQ
  answer?: string; // For non-MCQ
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
  if (q.type === 'mcq') {
    publicQ.options = q.options;
    // Include correct answer text for MCQ evaluation
    publicQ.correctAnswer = q.options[q.correctIndex];
  } else {
    // Include reference answer for non-MCQ evaluation
    publicQ.answer = q.answer;
  }
  return publicQ;
}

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
        source: typeof q.source === 'string' ? q.source : 'Practice Test Generator',
        marks: [2, 4, 5].includes(q.marks) ? q.marks : 4,
        importance: ['High', 'Medium', 'Critical'].includes(q.importance) ? q.importance : 'High',
      };
    });
}

async function generatePracticeTestWithLLM(topic: string, examType: string, count: number): Promise<FullQuestion[]> {
  const systemPrompt = `You are Akshsam AI, an expert exam-prep tutor for Indian students (JEE, NEET, CBSE, UPSC, GATE). Generate a practice test with mixed question types.

You MUST respond with ONLY valid JSON, no markdown fences, no preamble. Exact shape:
{
  "questions": [
    {
      "question": "...",
      "type": "mcq",
      "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
      "correctIndex": 0,
      "answer": "...",
      "explanation": "...",
      "source": "Practice Test Generator",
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
      "source": "Practice Test Generator",
      "marks": 3,
      "importance": "Medium"
    }
  ]
}

Requirements:
- Generate exactly ${count} questions total
- Mix ~60% MCQ and ~40% non-MCQ (short-answer, descriptive, long-answer, numerical)
- Each MCQ has exactly 4 options labeled A)-D), correctIndex 0-3, and an "answer" field holding the correct option text
- Each non-MCQ has options: [], correctIndex: 0, and an "answer" field with the reference text answer
- marks: 2, 4, or 5. importance: High/Medium/Critical.
- Varied styles: conceptual, numerical, application.
- Topic: ${topic} for ${examType} exam
- Make questions challenging but fair for exam prep`;

  const userPrompt = `Generate a practice test for: ${topic}
Exam: ${examType}
Question count: ${count}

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
    return sanitizeQuestions(Array.isArray(parsed.questions) ? parsed.questions : []);
  } catch (e) {
    console.error('Practice test LLM generation error:', e);
    return [];
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const topic = (body.topic || '').trim();
    const examType = (body.examType || 'JEE / NEET').trim();
    const count = Math.min(Math.max(Number(body.questionCount) || 10, 5), 20);

    if (!topic) {
      return NextResponse.json({ error: 'Topic required' }, { status: 400 });
    }

    const questions = await generatePracticeTestWithLLM(topic, examType, count);

    if (questions.length === 0) {
      // Fallback: use curated questions that match the topic
      return NextResponse.json({
        questions: [],
        fallback: true,
        message: 'Could not generate practice test. Please try again.'
      });
    }

    return NextResponse.json({
      questions: questions.map(stripQuestion),
    });
  } catch (e) {
    console.error('Practice test API error:', e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}