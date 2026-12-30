import { NextResponse } from 'next/server';
import { callOpenRouter } from '@/lib/openrouter';

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const topic = (body.topic || '').trim();
    const examType = (body.examType || 'JEE / NEET').trim();
    const question = (body.question || '').trim();
    const notes = typeof body.notes === 'string' ? body.notes : '';

    if (!topic || !question) {
      return NextResponse.json({ error: 'topic and question required' }, { status: 400 });
    }

    const systemPrompt = `You are Akshsam AI, an expert Indian exam-prep tutor (JEE, NEET, CBSE, UPSC, GATE). A student is studying the topic "${topic}" (exam: ${examType}) and has a follow-up question — possibly about a point in the study notes or a PDF. Answer clearly, concisely, and accurately. Use Markdown. Include a short "exam tip" at the end. If the question is unrelated, politely redirect.`;

    const userPrompt = `Topic: ${topic}
Exam context: ${examType}

${notes ? `Study notes context (for reference):\n${notes.slice(0, 4000)}\n` : ''}

Student question: ${question}

Answer clearly and concisely.`;

    const result = await callOpenRouter({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      model: process.env.NOTES_MODEL || 'openai/gpt-4o-mini',
      maxTokens: 1024,
      temperature: 0.4,
    });

    if (!result) {
      return NextResponse.json({ error: 'AI could not answer. Check API keys.' }, { status: 502 });
    }
    return NextResponse.json({ answer: result });
  } catch (e) {
    console.error('Ask-topic error:', e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}