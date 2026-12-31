import { NextResponse } from 'next/server';
import { callOpenRouter } from '@/lib/openrouter';
import { searchEducation, fetchPageText } from '@/lib/education';

const OPENROUTER_BASE = 'https://openrouter.ai/api/v1';

// NCERT/CBSE Official sources
const NCERT_BASE_URLS = [
  'https://ncert.nic.in/textbook/pdf/',
  'https://ncert.nic.in/textbook/',
  'https://ncert.nic.in/',
];

const CBSE_BASE_URLS = [
  'https://cbseacademic.nic.in/',
  'https://cbse.gov.in/',
];

// Subject mapping for NCERT textbooks
const NCERT_SUBJECTS: Record<string, string[]> = {
  physics: ['Physics Part I', 'Physics Part II'],
  chemistry: ['Chemistry Part I', 'Chemistry Part II'],
  mathematics: ['Mathematics Part I', 'Mathematics Part II'],
  biology: ['Biology'],
  science: ['Science'],
  maths: ['Mathematics'],
};

interface NCERTBook {
  class: string;
  subject: string;
  title: string;
  url: string;
  chapter?: string;
}

interface SearchSource {
  title: string;
  snippet: string;
  url: string;
  source: string;
}

interface WikipediaExtract {
  title: string;
  extract: string;
  missing: boolean;
}

// Search NCERT official website for topic
async function searchNCERTOfficial(topic: string): Promise<SearchSource[]> {
  const results: SearchSource[] = [];

  try {
    // Search NCERT textbook PDFs and content
    const queries = [
      `site:ncert.nic.in "${topic}" textbook`,
      `site:ncert.nic.in "${topic}" chapter`,
      `site:ncert.nic.in "${topic}" solutions`,
      `site:ncert.nic.in "${topic}" exercise`,
    ];

    for (const query of queries) {
      const r = await fetch(`https://lite.duckduckgo.com/lite/?q=${encodeURIComponent(query)}`, {
        headers: { 'User-Agent': 'EggsamAI/1.0 (educational exam prep app)', 'Accept-Language': 'en-US,en;q=0.9' },
      });
      if (!r.ok) continue;

      const html = await r.text();
      if (/anomaly|captcha/i.test(html)) continue;

      const links = [...html.matchAll(/<a[^>]+class="result-link"[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)];
      const snippets = [...html.matchAll(/class="result-snippet"[^>]*>([\s\S]*?)<\/a>/g)];

      for (let i = 0; i < links.length && i < 3; i++) {
        const url = links[i][1];
        const title = links[i][2].replace(/<[^>]+>/g, '').trim();
        const snippet = snippets[i]?.[1]?.replace(/<[^>]+>/g, '').trim() || '';

        if (title && url && !url.startsWith('//') && url.includes('ncert.nic.in')) {
          results.push({
            title: `NCERT Official: ${title}`,
            snippet: snippet.slice(0, 300),
            url: url.startsWith('http') ? url : `https://${url.replace(/^\.?\//, '')}`,
            source: 'NCERT Official',
          });
        }
      }
    }
  } catch (e) {
    console.error('NCERT search error:', e);
  }

  return results.slice(0, 5);
}

// Search CBSE official website for topic
async function searchCBSEOfficial(topic: string): Promise<SearchSource[]> {
  const results: SearchSource[] = [];

  try {
    const queries = [
      `site:cbseacademic.nic.in "${topic}"`,
      `site:cbse.gov.in "${topic}" syllabus`,
      `site:cbseacademic.nic.in "${topic}" sample paper`,
      `site:cbseacademic.nic.in "${topic}" marking scheme`,
    ];

    for (const query of queries) {
      const r = await fetch(`https://lite.duckduckgo.com/lite/?q=${encodeURIComponent(query)}`, {
        headers: { 'User-Agent': 'EggsamAI/1.0 (educational exam prep app)', 'Accept-Language': 'en-US,en;q=0.9' },
      });
      if (!r.ok) continue;

      const html = await r.text();
      if (/anomaly|captcha/i.test(html)) continue;

      const links = [...html.matchAll(/<a[^>]+class="result-link"[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)];
      const snippets = [...html.matchAll(/class="result-snippet"[^>]*>([\s\S]*?)<\/a>/g)];

      for (let i = 0; i < links.length && i < 3; i++) {
        const url = links[i][1];
        const title = links[i][2].replace(/<[^>]+>/g, '').trim();
        const snippet = snippets[i]?.[1]?.replace(/<[^>]+>/g, '').trim() || '';

        if (title && url && !url.startsWith('//') && (url.includes('cbseacademic.nic.in') || url.includes('cbse.gov.in'))) {
          results.push({
            title: `CBSE Official: ${title}`,
            snippet: snippet.slice(0, 300),
            url: url.startsWith('http') ? url : `https://${url.replace(/^\.?\//, '')}`,
            source: 'CBSE Official',
          });
        }
      }
    }
  } catch (e) {
    console.error('CBSE search error:', e);
  }

  return results.slice(0, 5);
}

// Fetch NCERT textbook chapter content directly
async function fetchNCERTChapterContent(topic: string): Promise<SearchSource[]> {
  const results: SearchSource[] = [];

  try {
    // Try to find relevant NCERT textbook chapters
    const subjectKeywords = {
      physics: ['physics', 'mechanics', 'thermodynamics', 'electromagnetism', 'optics', 'waves', 'modern physics'],
      chemistry: ['chemistry', 'organic', 'inorganic', 'physical chemistry', 'reactions', 'periodic'],
      mathematics: ['mathematics', 'algebra', 'calculus', 'geometry', 'trigonometry', 'statistics', 'probability'],
      biology: ['biology', 'cell', 'genetics', 'evolution', 'ecology', 'human physiology', 'plant physiology'],
    };

    let detectedSubject = '';
    for (const [subject, keywords] of Object.entries(subjectKeywords)) {
      if (keywords.some(k => topic.toLowerCase().includes(k))) {
        detectedSubject = subject;
        break;
      }
    }

    if (detectedSubject) {
      // Search for NCERT textbook chapters for the detected subject
      const query = `site:ncert.nic.in "${detectedSubject}" class 11 OR class 12 "${topic}" chapter`;
      const r = await fetch(`https://lite.duckduckgo.com/lite/?q=${encodeURIComponent(query)}`, {
        headers: { 'User-Agent': 'EggsamAI/1.0', 'Accept-Language': 'en-US,en;q=0.9' },
      });
      if (r.ok) {
        const html = await r.text();
        if (!/anomaly|captcha/i.test(html)) {
          const links = [...html.matchAll(/<a[^>]+class="result-link"[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)];
          const snippets = [...html.matchAll(/class="result-snippet"[^>]*>([\s\S]*?)<\/a>/g)];

          for (let i = 0; i < links.length && i < 3; i++) {
            const url = links[i][1];
            const title = links[i][2].replace(/<[^>]+>/g, '').trim();
            const snippet = snippets[i]?.[1]?.replace(/<[^>]+>/g, '').trim() || '';

            if (title && url && !url.startsWith('//') && url.includes('ncert.nic.in')) {
              results.push({
                title: `NCERT Textbook: ${title}`,
                snippet: snippet.slice(0, 300),
                url: url.startsWith('http') ? url : `https://${url.replace(/^\.?\//, '')}`,
                source: 'NCERT Textbook',
              });
            }
          }
        }
      }
    }
  } catch (e) {
    console.error('NCERT chapter fetch error:', e);
  }

  return results;
}

// Fetch Wikipedia summary for topic-based notes
async function fetchWikipediaSummary(topic: string): Promise<string> {
  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&exintro=1&format=json&redirects=1&titles=${encodeURIComponent(topic)}`;
    const r = await fetch(url, {
      headers: {
        'User-Agent': 'EggsamAI/1.0 (educational exam prep app)',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    const j = await r.json();
    const pages = j.query?.pages || {};
    const p = Object.values(pages)[0] as any;
    if (p?.extract && !p.missing) {
      return p.extract.slice(0, 3000);
    }
    return '';
  } catch (e) {
    console.error('Wikipedia fetch error:', e);
    return '';
  }
}

// Search multiple educational sources for comprehensive coverage
async function searchMultipleSources(topic: string): Promise<SearchSource[]> {
  const allResults: SearchSource[] = [];
  const seenUrls = new Set<string>();

  // 1. Wikipedia search
  try {
    const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(topic)}&format=json&srlimit=5`;
    const r = await fetch(wikiUrl, {
      headers: { 'User-Agent': 'EggsamAI/1.0', 'Accept-Language': 'en-US,en;q=0.9' },
    });
    if (r.ok) {
      const j = await r.json();
      for (const item of (j.query?.search || []) as any[]) {
        const url = `https://en.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/ /g, '_'))}`;
        if (!seenUrls.has(url)) {
          seenUrls.add(url);
          allResults.push({
            title: item.title,
            snippet: (item.snippet || '').replace(/<[^>]+>/g, ''),
            url,
            source: 'Wikipedia',
          });
        }
      }
    }
  } catch (e) {
    console.error('Wikipedia search error:', e);
  }

  // 2. Education sites (NCERT, Vedantu, BYJU's, Toppr, Khan Academy, Physics Wallah)
  try {
    const eduResults = await searchEducation(topic);
    for (const r of eduResults) {
      if (!seenUrls.has(r.url)) {
        seenUrls.add(r.url);
        allResults.push(r);
      }
    }
  } catch (e) {
    console.error('Education search error:', e);
  }

  // 3. NCERT Official website integration
  try {
    const ncertResults = await searchNCERTOfficial(topic);
    for (const r of ncertResults) {
      if (!seenUrls.has(r.url)) {
        seenUrls.add(r.url);
        allResults.push(r);
      }
    }
  } catch (e) {
    console.error('NCERT official search error:', e);
  }

  // 4. CBSE Official website integration
  try {
    const cbseResults = await searchCBSEOfficial(topic);
    for (const r of cbseResults) {
      if (!seenUrls.has(r.url)) {
        seenUrls.add(r.url);
        allResults.push(r);
      }
    }
  } catch (e) {
    console.error('CBSE official search error:', e);
  }

  // 5. NCERT Textbook chapters
  try {
    const ncertChapterResults = await fetchNCERTChapterContent(topic);
    for (const r of ncertChapterResults) {
      if (!seenUrls.has(r.url)) {
        seenUrls.add(r.url);
        allResults.push(r);
      }
    }
  } catch (e) {
    console.error('NCERT chapter search error:', e);
  }

  // 6. Additional search for Indian exam content
  const extraQueries = [
    `${topic} JEE NEET important questions`,
    `${topic} NCERT solutions`,
    `${topic} formula derivation`,
    `${topic} previous year questions`,
  ];

  for (const query of extraQueries) {
    try {
      const r = await fetch(`https://lite.duckduckgo.com/lite/?q=${encodeURIComponent(query)}`, {
        headers: { 'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'en-US,en;q=0.9' },
      });
      if (r.ok) {
        const html = await r.text();
        if (!/anomaly|captcha/i.test(html)) {
          const links = [...html.matchAll(/<a[^>]+class="result-link"[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)];
          const snippets = [...html.matchAll(/class="result-snippet"[^>]*>([\s\S]*?)<\/a>/g)];
          for (let i = 0; i < links.length && i < 3; i++) {
            const url = links[i][1];
            const title = links[i][2].replace(/<[^>]+>/g, '').trim();
            const snippet = snippets[i]?.[1]?.replace(/<[^>]+>/g, '').trim() || '';
            if (title && url && !url.startsWith('//') && !seenUrls.has(url)) {
              seenUrls.add(url);
              allResults.push({
                title,
                snippet: snippet.slice(0, 300),
                url: url.startsWith('http') ? url : `https://${url.replace(/^\.?\//, '')}`,
                source: new URL(url).hostname.replace('www.', ''),
              });
            }
          }
        }
      }
    } catch (e) {
      console.error('Extra search error:', e);
    }
  }

  return allResults.slice(0, 12); // Limit to top 12 sources
}

// Fetch and extract clean text from multiple sources
async function fetchSourceContent(sources: SearchSource[]): Promise<Array<{ source: string; title: string; url: string; content: string }>> {
  const results: Array<{ source: string; title: string; url: string; content: string }> = [];

  for (const src of sources.slice(0, 8)) { // Fetch from top 8 sources
    try {
      const text = await fetchPageText(src.url);
      if (text && text.length > 200) {
        results.push({
          source: src.source,
          title: src.title,
          url: src.url,
          content: text.slice(0, 8000), // Cap per source
        });
      }
    } catch (e) {
      console.error(`Failed to fetch ${src.url}:`, e);
    }
  }

  return results;
}

async function callOpenRouterWrapper(systemPrompt: string, userPrompt: string): Promise<string> {
  return callOpenRouter({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    model: process.env.NOTES_MODEL || 'openai/gpt-4o-mini',
    maxTokens: 8192,
    temperature: 0.3,
  });
}

async function generateComprehensiveNotesWithLLM(topic: string, sourceMaterials: Array<{ source: string; title: string; url: string; content: string }>, wikipediaExtract: string): Promise<string | null> {
  if (!process.env.OPENROUTER_API_KEYS && !process.env.OPENROUTER_API_KEY) return null;

  const sourcesText = sourceMaterials.map(s =>
    `=== SOURCE: ${s.source} (${s.url}) ===\n${s.title}\n${s.content}`
  ).join('\n\n');

  const systemPrompt = `You are Akshsam AI, a senior academic tutor and exam-prep specialist for Indian students (JEE Main/Advanced, NEET, CBSE Class 10/12, UPSC, GATE, state board exams). You write comprehensive, exam-focused study notes — not short summaries. Your notes are the single resource a student would keep open while revising.

Guidelines:
- Write in clear, simple ENGLISH ONLY. Do not include Hindi, Marathi, or any other Indian language terms unless it's a universally recognized proper noun (like "UPSC", "JEE", "NCERT"). If you must include a Hindi term for clarity, write it as "term (English translation)" — never force local language.
- Use clean Markdown: # / ## headers, bullet points, numbered steps, and a table for formula lists when it helps readability.
- Be thorough and detailed: define every key term precisely, state the conditions/assumptions of each law or formula, and show how it is applied.
- For formula-based topics, include a compact formula table (formula | what each symbol means | SI unit | when to use it) and one fully worked numerical example with all steps and units.
- For theory/polity/history topics, include timeline or structure, key provisions, important figures/dates, and how exam questions are typically framed.
- Include an "Indian Exam Patterns & Weightage" section: typical marks, which boards/exams ask it, frequent question types (derivation, numerical, assertion-reason, case-based), and a short preparation strategy.
- Include "Common Mistakes & Shortcuts/Tricks" and a "Quick Revision Checklist" at the end.
- SYNTHESIZE from multiple sources: compare, cross-verify, and combine the best explanations. Resolve contradictions by stating the standard exam convention.
- Accuracy matters: do not invent facts. If sources are partial, fill gaps from reliable knowledge but keep everything correct and exam-relevant.
- Prioritize depth over brevity: a student should be able to revise the whole topic from this document alone.
- Return ONLY the notes in Markdown, no preamble or closing commentary.`;

  const userPrompt = `Topic: ${topic}

Reference materials from multiple educational sources (synthesize the best content, cross-verify facts, combine explanations):

${sourcesText}

${wikipediaExtract ? `Wikipedia Summary (factual base):\n${wikipediaExtract}\n` : ''}

Write COMPLETE, DETAILED, EXAM-FOCUSED study notes for "${topic}" suitable for a student preparing for Indian competitive and board exams (JEE/NEET/CBSE/UPSC/GATE). The notes must be self-contained: a student should be able to learn and revise the entire topic from them alone.

Include these sections (adapt the naming if the topic is not formula-based, e.g., for history/polity use equivalent structure):
1. Overview & Why It Matters — 1-2 sentence framing plus why exams test it.
2. Core Concepts & Key Definitions — define every important term precisely; include key distinctions between similar concepts (e.g., X vs Y).
3. Important Formulae / Laws / Key Facts — with a compact table (formula/rule | meaning of symbols | unit/condition | when to use) and a short note on the conditions or assumptions for each.
4. Indian Exam Patterns & Weightage — typical marks, which exams/boards ask it, frequent question types (derivation, numerical, assertion-reason, case-based), and a 2-3 line preparation strategy.
5. Worked Example / Step-by-Step Approach — one fully solved example (numerical or derivation or conceptual application) with every step, substitution, unit, and final answer, plus a note on how to approach similar exam questions.
6. Common Mistakes & Shortcuts/Tricks — 4-6 specific pitfalls students make and the trick or shortcut to avoid/master it.
7. Quick Revision Checklist — a bullet checklist of the must-know items a student should be able to do before the exam.

Aim for depth and completeness. Use Markdown formatting (headers, bullets, bold for key terms, tables where useful). Do not pad with filler; every line should add exam value. Return only the notes in ENGLISH ONLY.`;

  try {
    const result = await callOpenRouterWrapper(systemPrompt, userPrompt);
    return result && result.length > 800 ? result : null;
  } catch (e) {
    console.error('LLM notes generation failed, using fallback:', e);
    return null;
  }
}

// Fallback structured notes when no LLM key or LLM fails
function generateExamNotes(topic: string, wikipediaExtract: string): string {
  const fallbackText = 'This is a fundamental concept in Indian exam syllabi. For ' + topic + ', students should focus on understanding the core principles, important formulae, and typical numerical patterns seen in JEE/NEET/CBSE examinations.';

  return '## Comprehensive Study Notes: ' + topic + '\n\n' +
    '### 1. Core Definition & Conceptual Overview\n' +
    (wikipediaExtract || fallbackText) + '\n\n' +
    '### 2. Key Formulae & Laws (Indian Exam Focus)\n' +
    '- **Primary governing equations**: Derived from first principles as covered in NCERT and standard Indian textbooks\n' +
    '- **Dimensional analysis**: Always verify units before numerical calculations — a common exam requirement\n' +
    '- **Conservation laws**: Total energy/momentum invariance under standard boundary conditions\n\n' +
    '### 3. Indian Exam Patterns & Weightage\n' +
    '- **Typical weightage**: 4-8% in JEE Main/Advanced, NEET, CBSE Board examinations\n' +
    '- **Frequent question types**: Derivation-based, numerical application, conceptual multiple choice\n' +
    '- **Common pitfalls**: Sign conventions, unit consistency, boundary condition handling\n\n' +
    '### 4. Solved Example Approach (Step-by-Step)\n' +
    '1. **Given Data**: Identify all parameters provided in the question\n' +
    '2. **Formula Selection**: Choose the direct formula or integrate from first principles\n' +
    '3. **Calculation**: Simplify using standard approximation tricks for fast calculation\n' +
    '4. **Verification**: Check dimensional consistency and reasonableness of result\n\n' +
    '### 5. Quick Revision Checklist\n' +
    '- [ ] Core definition and governing principles\n' +
    '- [ ] All key formulae memorized with variable meanings\n' +
    '- [ ] Dimensional analysis check procedure\n' +
    '- [ ] 2-3 solved numerical examples practiced\n' +
    '- [ ] Common exam trick questions reviewed\n\n' +
    '---\n' +
    '*Generated by Akshsam AI for ' + topic + ' • Prioritizing JEE/NEET/CBSE/UPSC/GATE exam preparation • Always verify with your NCERT textbook and standard reference guides*\n';
}

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const topic = searchParams.get('topic') || '';

    if (!topic.trim()) {
      return NextResponse.json({ error: 'Topic required' }, { status: 400 });
    }

    // 1. Fetch Wikipedia summary (factual base)
    const wikipediaExtract = await fetchWikipediaSummary(topic);

    // 2. Search multiple educational sources
    const sources = await searchMultipleSources(topic);

    // 3. Fetch content from top sources
    const sourceMaterials = await fetchSourceContent(sources);

    // 4. Try LLM-generated comprehensive notes
    let notes: string | null = null;
    let source = 'Wikipedia + multi-source fallback';
    notes = await generateComprehensiveNotesWithLLM(topic, sourceMaterials, wikipediaExtract);
    if (notes) {
      source = `OpenRouter LLM (synthesized from ${sourceMaterials.length} sources + Wikipedia)`;
    }

    const finalNotes = notes || generateExamNotes(topic, wikipediaExtract);

    return NextResponse.json({
      topic,
      notes: finalNotes,
      source,
      sourcesUsed: sourceMaterials.map(s => ({ source: s.source, title: s.title, url: s.url })),
    });
  } catch (e) {
    console.error('Notes API error:', e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}