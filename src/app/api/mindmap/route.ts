import { NextResponse } from 'next/server';
import { callOpenRouter } from '@/lib/openrouter';

export const maxDuration = 60;

interface MindMapNode {
  id: string;
  label: string;
  children: MindMapNode[];
  x?: number;
  y?: number;
}

interface MindMap {
  root: MindMapNode;
  topic: string;
}

async function generateMindMapWithLLM(topic: string, examType: string): Promise<MindMapNode> {
  const systemPrompt = `You are Akshsam AI, an expert exam-prep tutor for Indian students (JEE, NEET, CBSE, UPSC, GATE). Generate a hierarchical mind map for a topic.

You MUST respond with ONLY valid JSON, no markdown fences, no preamble. Exact shape:
{
  "root": {
    "id": "root",
    "label": "Main Topic",
    "children": [
      {
        "id": "1",
        "label": "Subtopic 1",
        "children": [
          {"id": "1.1", "label": "Detail 1", "children": []},
          {"id": "1.2", "label": "Detail 2", "children": []}
        ]
      }
    ]
  }
}

Requirements:
- Root node: the main topic
- 4-6 main branches (Level 1)
- Each branch has 3-5 sub-branches (Level 2)
- Some sub-branches have 2-3 details (Level 3)
- Labels: concise (1-3 words), exam-relevant
- Use LaTeX for formulas in labels when appropriate (e.g., "$F = ma$")
- IDs: hierarchical strings like "1", "1.1", "1.1.1"
- Topic: ${topic} for ${examType} exam`;

  const userPrompt = `Generate a mind map for: ${topic}
Exam: ${examType}

Return ONLY the JSON object.`;

  try {
    const raw = await callOpenRouter({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      model: process.env.QUESTIONS_MODEL || 'openai/gpt-4o-mini',
      maxTokens: 4000,
      temperature: 0.4,
    });

    if (!raw) return createFallbackMindMap(topic);

    let jsonText = raw.trim()
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```\s*$/i, '')
      .trim();

    const first = jsonText.indexOf('{');
    const last = jsonText.lastIndexOf('}');
    if (first !== -1 && last > first) jsonText = jsonText.slice(first, last + 1);

    const parsed = JSON.parse(jsonText);
    return parsed.root || createFallbackMindMap(topic);
  } catch (e) {
    console.error('Mind map LLM generation error:', e);
    return createFallbackMindMap(topic);
  }
}

function createFallbackMindMap(topic: string): MindMapNode {
  return {
    id: 'root',
    label: topic,
    children: [
      { id: '1', label: 'Fundamentals', children: [] },
      { id: '2', label: 'Key Concepts', children: [] },
      { id: '3', label: 'Formulas & Laws', children: [] },
      { id: '4', label: 'Applications', children: [] },
      { id: '5', label: 'Problem Types', children: [] },
    ],
  };
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const topic = (body.topic || '').trim();
    const examType = (body.examType || 'JEE / NEET').trim();

    if (!topic) {
      return NextResponse.json({ error: 'Topic required' }, { status: 400 });
    }

    const root = await generateMindMapWithLLM(topic, examType);

    return NextResponse.json({
      mindmap: { root, topic },
    });
  } catch (e) {
    console.error('Mind map API error:', e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}