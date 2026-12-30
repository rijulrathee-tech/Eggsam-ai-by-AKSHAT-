import OpenAI from "openai";

interface WebSearchResult {
  title: string;
  snippet: string;
  link: string;
  source: string;
}

interface VideoResult {
  id: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
  duration: string;
  views: string;
  relevanceScore: number;
}

export interface SearchQuery {
  topic: string;
  examType: string;
}

export interface Question {
  id: string;
  question: string;
  options?: string[];
  answer: string;
  explanation: string;
  marks: number;
  importance: 'High' | 'Medium' | 'Critical';
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export class GoogleSearchService {
  static async searchTopics(query: SearchQuery): Promise<WebSearchResult[]> {
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY || '',
    });

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are simulating Google Custom Search for Indian educational content. Return results in JSON format. For the topic "${query.topic}" targeting ${query.examType} exam aspirants (Indian students), return an array of 3 search results with: title, snippet, link, source. Focus on Indian educational resources like Byju's, Physics Wallah, Unacademy, Vedantu, NCERT. Format each result as { title: string, snippet: string, link: string, source: string }. Do not include any explanation or text outside the JSON array.`
        },
        {
          role: "user",
          content: `Search for educational resources on "${query.topic}" for ${query.examType} exam preparation targeting Indian students. Return exactly 3 results as a JSON array.`
        }
      ],
      temperature: 0.3,
      max_tokens: 500,
    });

    const content = response.choices[0].message.content || '[]';
    try {
      const results = JSON.parse(content);
      if (Array.isArray(results)) return results;
      return [];
    } catch {
      return [];
    }
  }
}

export class YouTubeSearchService {
  static async searchVideos(topic: string): Promise<VideoResult[]> {
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY || '',
    });

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are simulating YouTube Data API search for Indian educational videos. For the topic requested, return exactly 3 YouTube video results optimized for Indian exam preparation. Each result must have: id (YouTube video ID), title (video title), channelTitle (creator name), thumbnail (thumbnail URL), duration (e.g. \"45:20\"), views (e.g. \"1.2M views\"), relevanceScore (integer 0-100). Format as array of JSON objects with keys id, title, channelTitle, thumbnail, duration, views, relevanceScore. Output ONLY valid JSON array."
        },
        {
          role: "user",
          content: `Search for top Indian educational videos on "${topic}" for competitive exam preparation. Return exactly 3 results as JSON array optimized for JEE/NEET/CBSE Indian students.`
        }
      ],
      temperature: 0.3,
      max_tokens: 500,
    });

    const content = response.choices[0].message.content || '[]';
    try {
      const results = JSON.parse(content);
      if (Array.isArray(results)) return results;
      return [];
    } catch {
      return [];
    }
  }
}

export class QuestionGenerator {
  static async generateQuestions(topic: string, examType: string): Promise<Question[]> {
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY || '',
    });

    const systemPrompt = `You are generating exam questions for Indian competitive exams. The topic is "${topic}" for ${examType} exam. Return exactly 3 questions as a JSON array. Each question must have: id (auto-generated string), question (the full question text), options (4 options A-D if MCQ, or null if subjective), answer (the correct answer text with explanation reference), explanation (why this is the correct answer), marks (integer 3-7), importance ('Critical', 'High', or 'Medium'). Output ONLY valid JSON array.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: `Generate 3 most expected exam questions for "${topic}" targeting ${examType} aspirants as JSON array.` }
      ],
      temperature: 0.2,
      max_tokens: 800,
    });

    const content = response.choices[0].message.content || '[]';
    try {
      const results = JSON.parse(content);
      if (Array.isArray(results)) return results;
      return [];
    } catch {
      return [];
    }
  }
}

export class NotesGenerator {
  static async generateNotes(topic: string, examType: string): Promise<string> {
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY || '',
    });

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are generating comprehensive study notes for Indian competitive exams. For topic "${topic}" targeting ${examType} exam, create detailed revision notes in Markdown format. Include definition, formulas, exam weightage, and solved example approaches.`
        },
        {
          role: "user",
          content: `Generate comprehensive revision notes for "${topic}" for ${examType} exam preparation targeting Indian students.`
        }
      ],
      temperature: 0.3,
      max_tokens: 1200,
    });

    return response.choices[0].message.content || `## Notes for ${topic}\n*No notes generated*`;
  }
}

export class ChatService {
  static async getResponse(message: string, context: { topic: string; notes: string; questions: Question[] }): Promise<string> {
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY || '',
    });

    const contextPrompt = `You are Akshsam AI, a personal tutor for Indian exam preparation. Topic: ${context.topic}. Provide a helpful, accurate response focused on Indian exam preparation.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: contextPrompt },
        { role: "user", content: message }
      ],
      temperature: 0.5,
      max_tokens: 500,
    });

    return response.choices[0].message.content || "I'm here to help with your exam preparation!";
  }
}
