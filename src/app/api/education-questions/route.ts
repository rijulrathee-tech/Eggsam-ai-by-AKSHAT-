import { NextResponse } from 'next/server';
import { searchEducation, fetchPageText } from '@/lib/education';
import { callOpenRouter } from '@/lib/openrouter';

export interface EduQuestion {
  question: string;
  answer: string;
  source: string;
  url: string;
}

/**
 * Extract Q&A pairs from page text using improved heuristics.
 * Looks for question patterns and nearby answer content.
 */
function extractQA(text: string, source: string, url: string): EduQuestion[] {
  const lines = text.split(/\n+/).map(l => l.trim()).filter(Boolean);
  const results: EduQuestion[] = [];

  // Pattern 1: Questions ending with ? followed by answer indicators
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.endsWith('?') && line.length > 10) {
      let answer = '';
      // Look ahead for answer indicators
      for (let j = i + 1; j < Math.min(i + 8, lines.length); j++) {
        const nxt = lines[j].toLowerCase();
        if (/(answer|solution|explanation|explain|solution:|answer:|explanation:)[\s:\-]/.test(nxt)) {
          const after = lines[j].split(/[:\-]/).slice(1).join(':').trim();
          answer = after || lines[j + 1] || '';
          break;
        }
      }
      if (answer && answer.length > 10) {
        results.push({ question: line, answer, source, url });
      }
    }
  }

  // Pattern 2: FAQ-style "Q: ... A: ..." or "Question: ... Answer: ..."
  const faqRegex = /(?:^|\n)\s*(?:Q(?:uestion)?|Q\.)\s*[:\-]?\s*([^\n?]+(?:\?|$))/gi;
  let match;
  while ((match = faqRegex.exec(text)) !== null) {
    const q = match[1].trim();
    // Find corresponding answer
    const afterMatch = text.slice(match.index + match[0].length);
    const ansMatch = afterMatch.match(/^(?:\s*\n)*\s*(?:A(?:nswer)?|A\.)\s*[:\-]?\s*([^\n]+)/i);
    if (ansMatch && ansMatch[1].trim().length > 10) {
      results.push({ question: q, answer: ansMatch[1].trim(), source, url });
    }
  }

  return results;
}

/**
 * Generate high-quality questions using LLM as fallback when web scraping fails
 */
async function generateQuestionsWithLLM(topic: string): Promise<EduQuestion[]> {
  const apiKeys = process.env.OPENROUTER_API_KEYS || process.env.OPENROUTER_API_KEY;
  if (!apiKeys) return [];

  try {
    const systemPrompt = `You are an expert Indian exam question setter for JEE, NEET, CBSE, UPSC, GATE. Generate 5-8 high-quality practice questions with detailed solutions for the given topic. Focus on question types that actually appear in Indian exams.

Output JSON only with this structure:
{
  "questions": [
    {
      "question": "Full question text",
      "answer": "Detailed step-by-step solution/explanation",
      "source": "AI Generated (Curated)",
      "url": ""
    }
  ]
}

Question types to include:
- Numerical problems (with complete working)
- Derivation/conceptual questions
- Assertion-reason style
- Multiple choice (but include full explanation)
- Case-based/application questions

All questions must be relevant to Indian exam patterns (JEE/NEET/CBSE/UPSC/GATE).`;

    const userPrompt = `Topic: ${topic}

Generate 6-8 diverse practice questions with complete solutions. Make them exam-appropriate for Indian competitive/board exams.`;

    const result = await callOpenRouter({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      model: process.env.NOTES_MODEL || 'openai/gpt-4o-mini',
      maxTokens: 4096,
      temperature: 0.5,
    });

    if (!result) return [];

    // Parse JSON from response
    const jsonMatch = result.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return parsed.questions || [];
    }
    return [];
  } catch (e) {
    console.error('LLM question generation error:', e);
    return [];
  }
}

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const topic = searchParams.get('topic')?.trim() ?? '';
    if (!topic) return NextResponse.json({ error: 'Topic required' }, { status: 400 });

    // 1. Search education sites for relevant pages
    const sites = await searchEducation(topic);
    const all: EduQuestion[] = [];

    for (const site of sites.slice(0, 8)) { // Limit to top 8 sites
      try {
        const pageText = await fetchPageText(site.url);
        if (!pageText || pageText.length < 500) continue;

        // Check if we got a CAPTCHA/anomaly page
        if (/anomaly|captcha|botnet|challenge/i.test(pageText)) {
          console.log(`Skipping ${site.url} - CAPTCHA detected`);
          continue;
        }

        const qas = extractQA(pageText, site.source, site.url);
        all.push(...qas);
      } catch (e) {
        console.error(`Failed to fetch ${site.url}:`, e);
      }
    }

    // Deduplicate by question text
    const seen = new Set<string>();
    let unique = all.filter(q => {
      const key = q.question.toLowerCase().trim();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    // 2. If we got fewer than 3 questions from web, supplement with LLM-generated
    if (unique.length < 3) {
      console.log(`Only ${unique.length} questions from web, generating with LLM...`);
      const llmQuestions = await generateQuestionsWithLLM(topic);
      for (const q of llmQuestions) {
        const key = q.question.toLowerCase().trim();
        if (!seen.has(key)) {
          seen.add(key);
          unique.push(q);
        }
      }
    }

    // 3. If still empty, provide a fallback message
    if (unique.length === 0) {
      unique = [{
        question: `No auto-extracted questions found for "${topic}". Try the AI Tutor chat or generate questions from the Questions tab.`,
        answer: 'The education-site scraper may be blocked by CAPTCHA. Use the Questions tab (which uses LLM generation) or ask the AI Tutor for practice problems.',
        source: 'System',
        url: ''
      }];
    }

    return NextResponse.json({ topic, questions: unique.slice(0, 15) });
  } catch (e) {
    console.error('Education questions API error:', e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
