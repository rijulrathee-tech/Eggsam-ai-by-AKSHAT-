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
 * Get fallback curated questions for a topic (case-insensitive partial match)
 */
function getFallbackEduQuestions(topic: string): EduQuestion[] {
  const lowerTopic = topic.toLowerCase();
  for (const [key, questions] of Object.entries(FALLBACK_EDU_QUESTIONS)) {
    if (lowerTopic.includes(key) || key.includes(lowerTopic)) {
      return questions;
    }
  }
  return [];
}

// Fallback curated questions for common topics
const FALLBACK_EDU_QUESTIONS: Record<string, EduQuestion[]> = {
  'electromagnetic induction': [
    {
      question: 'What is Faraday\'s law of electromagnetic induction?',
      answer: 'Faraday\'s law states that the induced EMF in a closed loop is equal to the negative rate of change of magnetic flux through the loop: EMF = -dΦ/dt. This is the fundamental principle behind transformers, generators, and inductors.',
      source: 'Curated Indian exam question bank',
      url: ''
    },
    {
      question: 'State Lenz\'s law and explain its significance.',
      answer: 'Lenz\'s law states that the direction of induced current is such that it opposes the change in magnetic flux that produced it. This is a consequence of conservation of energy - the induced current creates a magnetic field opposing the change.',
      source: 'Curated Indian exam question bank',
      url: ''
    },
    {
      question: 'A coil of 100 turns and area 0.01 m² is placed in a uniform magnetic field of 0.5 T. The coil is rotated from a position where its plane is perpendicular to the field to a position where its plane is parallel to the field in 0.1 s. Find the average induced EMF.',
      answer: 'Initial flux Φᵢ = NBA = 100 × 0.5 × 0.01 = 0.5 Wb. Final flux Φ_f = 0 (plane parallel to field). Change in flux ΔΦ = -0.5 Wb. Average EMF = -ΔΦ/Δt = 0.5/0.1 = 5 V.',
      source: 'Curated Indian exam question bank',
      url: ''
    },
    {
      question: 'Explain the principle of a transformer and derive the voltage ratio.',
      answer: 'A transformer works on mutual induction. When AC flows in primary, it creates changing flux linking secondary. For ideal transformer: Vₛ/Vₚ = Nₛ/Nₚ = Iₚ/Iₛ. Step-up if Nₛ > Nₚ, step-down if Nₛ < Nₚ.',
      source: 'Curated Indian exam question bank',
      url: ''
    },
    {
      question: 'What is self-inductance? Derive energy stored in an inductor.',
      answer: 'Self-inductance L = Φ/I where Φ is flux linked with coil due to its own current. Energy stored U = ½LI². Derived from work done against back EMF: dW = L I dI, integrate from 0 to I.',
      source: 'Curated Indian exam question bank',
      url: ''
    }
  ],
  'photosynthesis': [
    {
      question: 'What is the overall balanced chemical equation for photosynthesis?',
      answer: '6CO₂ + 6H₂O + light energy → C₆H₁₂O₆ + 6O₂. Carbon dioxide and water are converted to glucose and oxygen using light energy captured by chlorophyll.',
      source: 'Curated Indian exam question bank',
      url: ''
    },
    {
      question: 'Where do the light-dependent and light-independent reactions occur in the chloroplast?',
      answer: 'Light-dependent reactions occur in the thylakoid membranes (grana). Light-independent reactions (Calvin cycle) occur in the stroma of the chloroplast.',
      source: 'Curated Indian exam question bank',
      url: ''
    },
    {
      question: 'What are the three main stages of the Calvin cycle?',
      answer: '1) Carbon fixation: CO₂ + RuBP → 2 × 3-PGA (catalyzed by RuBisCO). 2) Reduction: 3-PGA → G3P using ATP and NADPH. 3) Regeneration: Some G3P regenerates RuBP to continue the cycle.',
      source: 'Curated Indian exam question bank',
      url: ''
    },
    {
      question: 'Explain photolysis of water and its significance in photosynthesis.',
      answer: 'Photolysis is the splitting of water (2H₂O → 4H⁺ + 4e⁻ + O₂) at Photosystem II by light energy. It provides electrons to replace those lost by chlorophyll, protons for ATP synthesis, and releases O₂ as byproduct.',
      source: 'Curated Indian exam question bank',
      url: ''
    },
    {
      question: 'Compare C₃, C₄, and CAM photosynthesis pathways.',
      answer: 'C₃: Calvin cycle directly, RuBisCO fixes CO₂ (photorespiration high). C₄: CO₂ fixed as 4-carbon compound in mesophyll, transported to bundle sheath for Calvin cycle (avoids photorespiration). CAM: Stomata open at night, CO₂ stored as malate, released during day (desert plants).',
      source: 'Curated Indian exam question bank',
      url: ''
    }
  ],
  'integral': [
    {
      question: 'Evaluate ∫ x eˣ dx using integration by parts.',
      answer: 'Let u = x, dv = eˣ dx. Then du = dx, v = eˣ. ∫ x eˣ dx = x eˣ - ∫ eˣ dx = x eˣ - eˣ + C = eˣ(x - 1) + C.',
      source: 'Curated Indian exam question bank',
      url: ''
    },
    {
      question: 'Find the area bounded by y = x² and y = 4.',
      answer: 'Intersection at x = ±2. Area = ∫₋₂² (4 - x²) dx = [4x - x³/3]₋₂² = (8 - 8/3) - (-8 + 8/3) = 16 - 16/3 = 32/3 sq units.',
      source: 'Curated Indian exam question bank',
      url: ''
    },
    {
      question: 'Evaluate ∫₀¹ x/(1+x²) dx.',
      answer: 'Let u = 1+x², du = 2x dx. When x=0, u=1; x=1, u=2. ∫₀¹ x/(1+x²) dx = ½ ∫₁² du/u = ½ [ln u]₁² = ½ ln 2.',
      source: 'Curated Indian exam question bank',
      url: ''
    }
  ],
  'electric field': [
    {
      question: 'State Coulomb\'s law and define electric field intensity.',
      answer: 'Coulomb\'s law: F = k q₁q₂/r². Electric field E = F/q = k Q/r² (radially outward for +Q). It is the force per unit positive test charge.',
      source: 'Curated Indian exam question bank',
      url: ''
    },
    {
      question: 'Derive electric field due to an infinite line charge.',
      answer: 'Using Gauss\'s law: E(2πrL) = λL/ε₀ → E = λ/(2πε₀r), radially outward. λ is linear charge density.',
      source: 'Curated Indian exam question bank',
      url: ''
    }
  ],
  'greenhouse effect': [
    {
      question: 'Explain the greenhouse effect and name major greenhouse gases.',
      answer: 'Greenhouse gases (CO₂, CH₄, H₂O, N₂O) absorb and re-emit infrared radiation, trapping heat in atmosphere. Natural greenhouse effect warms Earth by ~33°C. Enhanced by human emissions causing global warming.',
      source: 'Curated Indian exam question bank',
      url: ''
    }
  ],
  'fundamental rights': [
    {
      question: 'List the six fundamental rights in the Indian Constitution.',
      answer: '1) Right to Equality (Art 14-18), 2) Right to Freedom (Art 19-22), 3) Right against Exploitation (Art 23-24), 4) Right to Freedom of Religion (Art 25-28), 5) Cultural & Educational Rights (Art 29-30), 6) Right to Constitutional Remedies (Art 32).',
      source: 'Curated Indian exam question bank',
      url: ''
    }
  ]
};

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
      let llmQuestions: EduQuestion[] = [];
      try {
        llmQuestions = await generateQuestionsWithLLM(topic);
      } catch (e) {
        console.warn(`LLM question generation failed for "${topic}", using fallback:`, e);
      }
      for (const q of llmQuestions) {
        const key = q.question.toLowerCase().trim();
        if (!seen.has(key)) {
          seen.add(key);
          unique.push(q);
        }
      }
    }

    // 3. If still empty, use curated fallback questions for known topics
    if (unique.length === 0) {
      const fallbackQuestions = getFallbackEduQuestions(topic);
      if (fallbackQuestions.length > 0) {
        console.log(`Using ${fallbackQuestions.length} curated fallback questions for "${topic}"`);
        unique = fallbackQuestions;
      } else {
        unique = [{
          question: `No auto-extracted questions found for "${topic}". Try the AI Tutor chat or generate questions from the Questions tab.`,
          answer: 'The education-site scraper may be blocked by CAPTCHA. Use the Questions tab (which uses LLM generation) or ask the AI Tutor for practice problems.',
          source: 'System',
          url: ''
        }];
      }
    }

    return NextResponse.json({ topic, questions: unique.slice(0, 15) });
  } catch (e) {
    console.error('Education questions API error:', e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
