import { NextResponse } from 'next/server';
import { callOpenRouter } from '@/lib/openrouter';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_BYTES = 6 * 1024 * 1024; // 6 MB

/** OpenRouter chat-completion message (may carry image_url content parts). */
type ChatMessage =
  | { role: 'system' | 'user'; content: string }
  | { role: 'user'; content: Array<{ type: string; text?: string; image_url?: { url: string } }> };

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const file = form.get('image');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'image file required' }, { status: 400 });
    }
    if (!ALLOWED_MIME.has(file.type)) {
      return NextResponse.json({ error: 'Unsupported image type. Use JPG/PNG/WEBP/GIF.' }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: 'Image too large (max 6MB).' }, { status: 400 });
    }

    const buf = Buffer.from(await file.arrayBuffer());
    const dataUrl = `data:${file.type};base64,${buf.toString('base64')}`;

    const subject = ((form.get('subject') as string) || 'General').trim();
    const examType = ((form.get('examType') as string) || 'JEE / NEET').trim();

    const systemPrompt = `You are Akshsam AI, an expert Indian exam-prep tutor (JEE, NEET, CBSE, UPSC, GATE). A student has uploaded a photo of a homework or exam question. Your job:
- Read the problem from the image carefully (including diagrams, handwritten text, printed text).
- Solve it completely and correctly.
- Show every step with reasoning, formulas, substitutions, units.
- State the final answer clearly.
- Add a short "Exam tip / common mistake" note.
- If the image is unclear or unreadable, say so and ask the student to re-upload a clearer photo.
- Format in clean Markdown.`;

    const messages: ChatMessage[] = [
      { role: 'system', content: systemPrompt },
      {
        role: 'user',
        content: [
          { type: 'text', text: `Subject: ${subject}\nExam context: ${examType}\nSolve the problem shown in this image, step by step.` },
          { type: 'image_url', image_url: { url: dataUrl } },
        ],
      },
    ];

    const model = process.env.HOMEWORK_MODEL || 'openai/gpt-4o-mini';
    const result = await callOpenRouter({ messages: messages as any, model, maxTokens: 4096, temperature: 0.3 });

    if (!result) {
      return NextResponse.json(
        { error: 'AI could not solve this. Check that OPENROUTER_API_KEYS is set on the host (e.g. Netlify) and that the model supports images.' },
        { status: 502 },
      );
    }
    return NextResponse.json({ solution: result, model });
  } catch (e) {
    console.error('Solve-homework error:', e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}