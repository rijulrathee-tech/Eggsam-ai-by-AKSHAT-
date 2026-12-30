import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// Tutor chat service using OpenRouter API (with real LLM, via shared key-rotating client)
import { callOpenRouter } from '@/lib/openrouter';

function buildTutorSystemPrompt(topic: string): string {
  return `You are Akshsam AI Tutor, a friendly exam preparation assistant for Indian students (JEE, NEET, CBSE, UPSC, etc.).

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

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const topic = searchParams.get('topic') || '';

    if (!topic.trim()) {
      return NextResponse.json({ error: 'Topic required' }, { status: 400 });
    }

    const initialMsg = `Namaste! I am your Akshsam AI Tutor. I've analyzed content for **${topic}**. What would you like to master first? You can ask me to explain concepts, solve numericals, or quiz you!`;

    const hasKey = typeof process.env.OPENROUTER_API_KEYS !== 'undefined' ||
      typeof process.env.OPENROUTER_API_KEY !== 'undefined';

    return NextResponse.json({
      topic,
      initialMessage: initialMsg,
      source: hasKey ? 'OpenRouter LLM' : 'Rule-based tutor',
    });
  } catch (e) {
    console.error('Chat GET error:', e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { topic, message } = body;

    if (!topic || !message) {
      return NextResponse.json({ error: 'Topic and message required' }, { status: 400 });
    }

    const messages: Array<{ role: string; content: string }> = [
      { role: 'system', content: buildTutorSystemPrompt(topic) },
      { role: 'user', content: message },
    ];

    const hasKey = typeof process.env.OPENROUTER_API_KEYS !== 'undefined' ||
      typeof process.env.OPENROUTER_API_KEY !== 'undefined';

    if (!hasKey) {
      // Fallback to context-aware rule-based responses when no API key
      const lastUserMsg = message.toLowerCase();
      if (lastUserMsg.includes('numerical') || lastUserMsg.includes('solve')) {
        return NextResponse.json({
          topic,
          response: `To solve numerical problems on ${topic} efficiently, always start by:
1. Writing down all given values in SI units
2. Identifying the core governing principle or formula
3. Checking dimensional consistency before calculating
4. Substituting values step-by-step, showing all work

Would you like a step-by-step practice problem with a numerical on this topic?`,
        });
      }
      if (lastUserMsg.includes('trick') || lastUserMsg.includes('easy') || lastUserMsg.includes('shortcut')) {
        return NextResponse.json({
          topic,
          response: `Here's a popular Indian coaching shortcut for ${topic}: Look for symmetry in the problem setup first — many JEE/NEET questions are designed so that cancellation terms emerge naturally. Identify which quantities remain constant and which vary, then apply the relevant conservation law. This often saves 2-3 precious seconds in the exam!

Would you like another shortcut or a different type of help?`,
        });
      }
      if (lastUserMsg.includes('explain') || lastUserMsg.includes('concept')) {
        return NextResponse.json({
          topic,
          response: `Here's a conceptual explanation for ${topic}: The core principle involves understanding the governing equation and its derivation. In Indian exam contexts, examiners typically test: the fundamental equation, how to apply it in numericals, common edge cases, and dimensional analysis. Practice 3-5 numerical problems daily to master this.

Would you like me to explain a specific concept in more detail, or practice a numerical problem with you?`,
        });
      }
      return NextResponse.json({
        topic,
        response: `Namaste! I'm your Akshsam AI Tutor. I notice you're asking about: "${message}".

For Indian exam preparation, here's how I can help you: 1) Concept explanation, 2) Numerical problems with step-by-step solutions, 3) Quiz questions, 4) Exam strategies/shortcuts.

What would you like to focus on right now?`,
      });
    }

    const tutorResponse = await callOpenRouter({ messages: messages as { role: 'system' | 'user' | 'assistant'; content: string }[], maxTokens: 1024, temperature: 0.7 });

    return NextResponse.json({
      topic,
      response: tutorResponse,
      source: 'OpenRouter LLM',
    });
  } catch (e) {
    console.error('Chat POST error:', e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}