"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import jsPDF from 'jspdf';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';

// AdSense banner component
const AdBanner = ({ adSlot }: { adSlot: string }) => (
  <div className="my-6 flex justify-center">
    <ins
      className="adsbygoogle"
      style={{ display: 'block', textAlign: 'center' }}
      data-ad-client="ca-pub-4046633623241372"
      data-ad-slot={adSlot}
      data-ad-format="auto"
      data-full-width-responsive="true"
    />
  </div>
);
import {
  Search, BookOpen, Video, HelpCircle, MessageSquare,
  CheckCircle, ArrowRight, Sparkles, ExternalLink, Play,
  FileText, Award, Layers, ChevronRight, ChevronLeft, RefreshCw, Send, User, Bot, Mic, Volume2, VolumeX,
  Camera, Upload, Loader2, Menu, X, ChevronDown, ChevronUp, Download, Wifi, WifiOff, Zap,
  Home as HomeIcon, Bookmark, Settings, RotateCcw, Trash2, Edit3, Share2, Star, Target, Brain, Lightbulb,
  Image, Mic2, Volume1, VolumeX as VolumeXIcon, Bell, BellOff, Palette, Moon, Sun, Globe,
  LayoutGrid, List, Grid, ArrowLeft, ArrowRight as ArrowRightIcon, Maximize2, Minimize2,
  Flag, GraduationCap, Cpu, Tv, BookMarked, Layers as LayersIcon, Sparkle, TestTube, Trophy, Flame, TrendingUp, BarChart3, Compass,
  SlidersHorizontal, Calculator, Calendar
} from 'lucide-react';
import { SideDrawer } from '@/components/ui/SideDrawer';
import { VideoPlayer } from '@/components/ui/VideoPlayer';
import { VideoCard } from '@/components/ui/VideoCard';
import { NCERTTextbooks } from '@/components/ui/NCERTTextbooks';
import { GoalTracker } from '@/components/ui/GoalTracker';
import { StudyTimeline } from '@/components/ui/StudyTimeline';
import { cn, formatViews } from '@/lib/utils';

interface WebResult {
  title: string;
  snippet: string;
  url: string;
  source: string;
}

export interface VideoResult {
  id: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
  duration: string;
  views: string;
  relevanceScore: number;
  embedUrl: string;
  url: string;
}

export type QuestionType = 'mcq' | 'descriptive' | 'short-answer' | 'long-answer' | 'numerical';

interface Question {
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

interface SubmittedQuestion {
  id: string;
  question: string;
  type: QuestionType;
  options?: string[];
  marks: number;
  importance: 'High' | 'Medium' | 'Critical';
  selectedOption?: string;
  userAnswer?: string;
  referenceAnswer?: string;
  isCorrect?: boolean;
  correctAnswer?: string;
  explanation?: string;
  evaluated: boolean;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface NotesState {
  content: string;
  loaded: boolean;
  sourcesUsed?: Array<{ source: string; title: string; url?: string }>;
}

interface QuestionEval {
  questionId: string;
  type: QuestionType;
  selectedOption?: string;
  userAnswer?: string;
  referenceAnswer?: string;
  isCorrect?: boolean;
  correctAnswer?: string;
  explanation?: string;
  showedAnswer?: boolean;
  evaluated: boolean;
}

const TABS = [
  { id: 'overview', label: 'Sources', icon: Search, short: 'Web' },
  { id: 'videos', label: 'Videos', icon: Video, short: 'Video' },
  { id: 'notes', label: 'Notes', icon: FileText, short: 'Notes' },
  { id: 'questions', label: 'Questions', icon: HelpCircle, short: 'Qs' },
  { id: 'homework', label: 'Homework', icon: Camera, short: 'HW' },
  { id: 'chat', label: 'AI Tutor', icon: MessageSquare, short: 'Chat' },
  { id: 'goals', label: 'Goals', icon: Target, short: 'Goals' },
  { id: 'textbooks', label: 'Textbooks', icon: BookOpen, short: 'Books' },
  { id: 'timeline', label: 'Timeline', icon: Calendar, short: 'Time' },
] as const;

type TabId = typeof TABS[number]['id'];

const EXAM_TYPES = [
  { value: 'JEE / NEET', label: 'JEE / NEET (Engg & Medical)' },
  { value: 'CBSE Class 10/12', label: 'CBSE Board Exams' },
  { value: 'UPSC Civil Services', label: 'UPSC Civil Services' },
  { value: 'GATE / PSU', label: 'GATE / Engineering' },
] as const;

function formatDuration(d: string) {
  return d || '—';
}

function getTypeBadgeColor(type: QuestionType) {
  switch (type) {
    case 'mcq': return 'bg-muted/30 border-border text-muted-foreground';
    case 'numerical': return 'bg-emerald-900/30 border-emerald-500/20 text-emerald-300';
    case 'short-answer': return 'bg-primary/20 border-primary/30 text-primary';
    case 'descriptive': return 'bg-accent/20 border-accent/30 text-accent';
    case 'long-answer': return 'bg-primary/20 border-primary/30 text-primary';
    default: return 'bg-muted/30 border-border text-muted-foreground';
  }
}

function getImportanceColor(imp: string) {
  switch (imp) {
    case 'Critical': return 'bg-destructive/20 border-destructive/30 text-destructive';
    case 'High': return 'bg-primary/20 border-primary/30 text-primary';
    case 'Medium': return 'bg-accent/20 border-accent/30 text-accent';
    default: return 'bg-muted/30 border-border text-muted-foreground';
  }
}

// Feature components for the new Netflix-style UI
const FeatureComponents = () => {
  const [quickAIHelpMode, setQuickAIHelpMode] = useState<string>('teach');
  const [quickAIHelpResult, setQuickAIHelpResult] = useState<string>('');
  const [quickAIHelpLoading, setQuickAIHelpLoading] = useState(false);
  const [recommendedVideos, setRecommendedVideos] = useState<VideoResult[]>([]);
  const [homeworkSolution, setHomeworkSolution] = useState('');
  const [homeworkLoading, setHomeworkLoading] = useState(false);
  const [homeworkError, setHomeworkError] = useState('');
  const [homeworkImage, setHomeworkImage] = useState<string | null>(null);
  const [homeworkSubject, setHomeworkSubject] = useState('Physics');
  const [homeworkFileName, setHomeworkFileName] = useState('');

  return (
    <div className="space-y-8">
      {/* This will be filled in by the parent component */}
    </div>
  );
};

export default function Home() {
  const [topic, setTopic] = useState('');
  const [examType, setExamType] = useState('JEE / NEET');
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [isMobile, setIsMobile] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [online, setOnline] = useState(true);

  // Homework photo solver state
  const [homeworkImage, setHomeworkImage] = useState<string | null>(null);
  const [homeworkSubject, setHomeworkSubject] = useState('Physics');
  const [homeworkSolution, setHomeworkSolution] = useState('');
  const [homeworkLoading, setHomeworkLoading] = useState(false);
  const [homeworkError, setHomeworkError] = useState('');
  const [homeworkFileName, setHomeworkFileName] = useState('');

  // State for fetched/analyzed data
  const [hasSearched, setHasSearched] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [webResults, setWebResults] = useState<WebResult[]>([]);
  const [videoResults, setVideoResults] = useState<VideoResult[]>([]);
  const [notes, setNotesState] = useState<NotesState>({ content: '', loaded: false });
  const [questions, setQuestions] = useState<Question[]>([]);
  const [evals, setEvals] = useState<Record<string, QuestionEval>>({});
  const [regenerating, setRegenerating] = useState(false);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});

  // Track real-time video analysis results
  const [videoAnalysis, setVideoAnalysis] = useState<{
    transcriptAvailable: boolean;
    transcriptLength: number;
    source: string;
    video: { id: string; title: string; channel: string; url: string } | null;
  } | null>(null);

  // Ask-AI deep-dive state
  const [topicQA, setTopicQA] = useState<{ question: string; answer: string; loading: boolean }>({
    question: '',
    answer: '',
    loading: false,
  });

  // Education-site browsed questions
  const [eduQuestions, setEduQuestions] = useState<{ question: string; answer: string; source: string; url: string }[]>([]);

  // Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [playingVideo, setPlayingVideo] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceMode, setVoiceMode] = useState(true);

  // Mobile touch/swipe refs
  const videoCarouselRef = useRef<HTMLDivElement>(null);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);

  // Expandable sections state
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});

  // NEW FEATURE STATES
  const [quickAIHelpMode, setQuickAIHelpMode] = useState<string>('teach');
  const [quickAIHelpResult, setQuickAIHelpResult] = useState<string>('');
  const [quickAIHelpLoading, setQuickAIHelpLoading] = useState(false);

  const [recommendedVideos, setRecommendedVideos] = useState<VideoResult[]>([]);

  // Goal Tracker state
  const [goals, setGoals] = useState<Array<{
    id: string;
    title: string;
    description: string;
    targetHours: number;
    completedHours: number;
    category: 'daily' | 'weekly' | 'monthly';
    createdAt: Date;
    completed: boolean;
  }>>([]);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [totalStudyHours, setTotalStudyHours] = useState(0);

  // Timeline state
  const [studySessions, setStudySessions] = useState<Array<{
    id: string;
    date: string;
    subject: string;
    topic: string;
    plannedHours: number;
    actualHours: number;
    completed: boolean;
    type: 'study' | 'review' | 'practice' | 'mock-test';
  }>>([]);
  const [milestones, setMilestones] = useState<Array<{
    id: string;
    title: string;
    description: string;
    targetDate: string;
    completed: boolean;
    completedDate?: string;
    type: 'exam' | 'chapter' | 'mock-test' | 'goal';
  }>>([]);

  // Video Player state (YouTube-style sticky player)
  const [nowPlayingVideo, setNowPlayingVideo] = useState<VideoResult | null>(null);
  const [recentlyPlayed, setRecentlyPlayed] = useState<VideoResult[]>([]);
  const [isPlayerMinimized, setIsPlayerMinimized] = useState(false);

  // Side drawer state
  const [showSideDrawer, setShowSideDrawer] = useState(false);

  // Check online status
  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Detect mobile
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Handle orientation changes for bottom nav
  useEffect(() => {
    const handleOrientationChange = () => {
      const isLandscape = window.innerWidth > window.innerHeight && window.innerWidth < 768;
      const portraitNavs = document.querySelectorAll('.landscape-nav-hide');
      const landscapeNavs = document.querySelectorAll('.landscape-nav-compact');
      const mainContent = document.querySelector('main.landscape-padding') || document.querySelector('main');

      portraitNavs.forEach(nav => {
        (nav as HTMLElement).style.display = isLandscape ? 'none' : 'flex';
      });
      landscapeNavs.forEach(nav => {
        (nav as HTMLElement).style.display = isLandscape ? 'flex' : 'none';
      });
      if (mainContent) {
        (mainContent as HTMLElement).classList.toggle('landscape-padding', isLandscape);
      }
    };

    handleOrientationChange(); // Initial check
    window.addEventListener('orientationchange', handleOrientationChange);
    window.addEventListener('resize', handleOrientationChange);
    return () => {
      window.removeEventListener('orientationchange', handleOrientationChange);
      window.removeEventListener('resize', handleOrientationChange);
    };
  }, []);

  // Fetch recommended videos when searchQuery changes
  useEffect(() => {
    if (searchQuery && videoResults.length > 0) {
      // Use the first few video results as recommended
      setRecommendedVideos(videoResults.slice(0, 5));
    }
  }, [searchQuery, videoResults]);

  const speak = (text: string) => {
    if (!voiceMode) return;
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const cleanText = text.replace(/#{1,6}\s*/g, '').replace(/[*_~`]/g, '');
      const utter = new SpeechSynthesisUtterance(cleanText);
      utter.lang = 'en-IN';
      utter.rate = 1;
      window.speechSynthesis.speak(utter);
    } catch (e) {
      console.error('TTS error:', e);
    }
  };

  useEffect(() => {
    if (chatMessages.length > 0) {
      const last = chatMessages[chatMessages.length - 1];
      if (last.role === 'assistant') {
        const t = window.setTimeout(() => speak(last.content), 300);
        return () => window.clearTimeout(t);
      }
    }
  }, [chatMessages]);

  const handleSearch = async (e: React.FormEvent, overrideTopic?: string, overrideTab?: TabId) => {
    e.preventDefault();
    const t = (overrideTopic || topic).trim();
    if (!t) return;

    setLoading(true);
    setSearchQuery(t);
    setTopic(t);
    setHasSearched(true);
    setWebResults([]);
    setVideoResults([]);
    setQuestions([]);
    setEvals({});
    setSelectedOptions({});
    setUserAnswers({});
    setNotesState({ content: '', loaded: false });
    setChatMessages([]);
    setEduQuestions([]);
    setVideoAnalysis(null);
    setShowMobileMenu(false);
    // Reset new feature states
    setQuickAIHelpResult('');
    setRecommendedVideos([]);
    setGoals([]);

    try {
      const searchResp = await fetch(`/api/search?topic=${encodeURIComponent(t)}&examType=${encodeURIComponent(examType)}`);
      const searchData = await searchResp.json();
      setWebResults(searchData.webResults || []);
      setVideoResults(searchData.videoResults || []);

      const notesResp = await fetch(`/api/notes?topic=${encodeURIComponent(t)}`);
      const notesData = await notesResp.json();
      setNotesState({ content: notesData.notes || '', loaded: true, sourcesUsed: notesData.sourcesUsed || [] });

      const questionsResp = await fetch(`/api/questions?topic=${encodeURIComponent(t)}`);
      const questionsData = await questionsResp.json();
      setQuestions(questionsData.questions || []);

      const eduResp = await fetch(`/api/education-questions?topic=${encodeURIComponent(t)}`);
      const eduData = await eduResp.json();
      setEduQuestions(eduData.questions || []);

      const analyzeResp = await fetch(`/api/analyze-video?topic=${encodeURIComponent(t)}&examType=${encodeURIComponent(examType)}`);
      const analyzeData = await analyzeResp.json();

      setNotesState({
        content: analyzeData.notes || notesData.notes || '',
        loaded: true,
        sourcesUsed: notesData.sourcesUsed || [],
      });

      const videoQuestions = analyzeData.questions || [];
      const mergedQuestions = videoQuestions.length > 0 ? videoQuestions : (questionsData.questions || []);
      setQuestions(mergedQuestions);

      setVideoAnalysis({
        transcriptAvailable: !!analyzeData.transcriptAvailable,
        transcriptLength: analyzeData.transcriptLength || 0,
        source: analyzeData.source || '',
        video: analyzeData.video ? {
          id: analyzeData.video.id,
          title: analyzeData.video.title,
          channel: analyzeData.video.channel,
          url: analyzeData.video.url,
        } : null,
      });

      const chatResp = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: t }),
      });
      const chatInit = await chatResp.json();
      setChatMessages([
        {
          role: 'assistant',
          content: chatInit.initialMessage || `Namaste! I am your Akshsam AI Tutor. I've analyzed content for **${topic}**. What would you like to master first? You can ask me to explain concepts, solve numericals, or quiz you!`,
        },
      ]);
    } catch (e) {
      console.error('Search error:', e);
      try {
        const notesResp = await fetch(`/api/notes?topic=${encodeURIComponent(t)}`);
        const notesData = await notesResp.json();
        setNotesState({ content: notesData.notes || '', loaded: true, sourcesUsed: notesData.sourcesUsed || [] });
      } catch (ne) {
        console.error('Fallback notes error:', ne);
      }
    } finally {
      setLoading(false);
      setActiveTab(overrideTab || 'overview');
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMsg = chatInput;
    setChatMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setChatInput('');
    setChatLoading(true);

    try {
      const resp = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: searchQuery || topic, message: userMsg }),
      });
      const data = await resp.json();

      setChatMessages(prev => [...prev, { role: 'assistant', content: data.response || 'I received your message but could not generate a response. Please try again.' }]);
    } catch (e) {
      console.error('Chat error:', e);
      setChatMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.' }]);
    } finally {
      setChatLoading(false);
    }
  };

  const startVoiceInput = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert("Voice input is not supported in your browser.");
      return;
    }
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setIsRecording(true);
    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      setIsRecording(false);
    };
    recognition.onend = () => setIsRecording(false);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setChatInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    recognition.start();
  };

  const handleHomeworkFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setHomeworkError('');
    setHomeworkSolution('');
    setHomeworkFileName(file.name);
    if (!file.type.startsWith('image/')) {
      setHomeworkError('Please select an image (JPG/PNG/WEBP/GIF).');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setHomeworkError('Image too large (max 6MB).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setHomeworkImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleDownloadPDFNotes = () => {
    if (!notes.content) return;
    const pdf = new jsPDF({ orientation: 'p', unit: 'pt', format: 'a4' });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 40;
    const maxWidth = pageWidth - margin * 2;

    pdf.setFontSize(20);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`Study Notes: ${searchQuery || topic}`, margin, 50);
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'normal');
    pdf.text('Generated by Akshsam AI • For JEE / NEET / CBSE / UPSC / GATE exam prep', margin, 66);

    const lines = notes.content.split('\n');
    let y = 90;

    for (let i = 0; i < lines.length; i++) {
      let line = lines[i].trimEnd();
      if (!line) { y += 8; continue; }
      if (y > pageHeight - margin - 20) { pdf.addPage(); y = margin; }

      const h1Match = line.match(/^#\s+(.+)/);
      const h2Match = line.match(/^##\s+(.+)/);
      const h3Match = line.match(/^###\s+(.+)/);

      if (h1Match) {
        pdf.setFontSize(16); pdf.setFont('helvetica', 'bold');
        const wrapped = pdf.splitTextToSize(h1Match[1], maxWidth);
        for (const w of wrapped) { if (y + 20 > pageHeight - margin) { pdf.addPage(); y = margin; } pdf.text(w, margin, y); y += 20; }
        y += 8; continue;
      }
      if (h2Match) {
        pdf.setFontSize(13); pdf.setFont('helvetica', 'bold');
        const wrapped = pdf.splitTextToSize(h2Match[1], maxWidth);
        for (const w of wrapped) { if (y + 16 > pageHeight - margin) { pdf.addPage(); y = margin; } pdf.text(w, margin, y); y += 16; }
        y += 6; continue;
      }
      if (h3Match) {
        pdf.setFontSize(11); pdf.setFont('helvetica', 'bold');
        const wrapped = pdf.splitTextToSize(h3Match[1], maxWidth);
        for (const w of wrapped) { if (y + 14 > pageHeight - margin) { pdf.addPage(); y = margin; } pdf.text(w, margin, y); y += 14; }
        y += 4; continue;
      }

      if (line.match(/^---+$/)) {
        pdf.setDrawColor(150);
        pdf.line(margin, y + 4, pageWidth - margin, y + 4);
        y += 12; continue;
      }

      const bulletMatch = line.match(/^[\s]*[-*+]\s+(.+)/);
      if (bulletMatch) {
        pdf.setFontSize(10); pdf.setFont('helvetica', 'normal');
        pdf.text('•', margin, y);
        const wrapped = pdf.splitTextToSize(bulletMatch[1], maxWidth - 15);
        let bulletY = y;
        for (const w of wrapped) { if (bulletY + 13 > pageHeight - margin) { pdf.addPage(); bulletY = margin; } pdf.text(w, margin + 15, bulletY); bulletY += 13; }
        y = bulletY + 3; continue;
      }

      const numMatch = line.match(/^[\s]*\d+\.\s+(.+)/);
      if (numMatch) {
        pdf.setFontSize(10); pdf.setFont('helvetica', 'normal');
        const num = line.match(/^[\s]*(\d+)\./)?.[1] || '1';
        pdf.text(`${num}.`, margin, y);
        const wrapped = pdf.splitTextToSize(numMatch[1], maxWidth - 20);
        let numY = y;
        for (const w of wrapped) { if (numY + 13 > pageHeight - margin) { pdf.addPage(); numY = margin; } pdf.text(w, margin + 20, numY); numY += 13; }
        y = numY + 3; continue;
      }

      const checkMatch = line.match(/^[\s]*[-*+]\s+\[([ xX])\]\s+(.+)/);
      if (checkMatch) {
        pdf.setFontSize(10); pdf.setFont('helvetica', 'normal');
        const checked = checkMatch[1].toLowerCase() === 'x';
        pdf.text(checked ? '☑' : '☐', margin, y);
        const wrapped = pdf.splitTextToSize(checkMatch[2], maxWidth - 15);
        let checkY = y;
        for (const w of wrapped) { if (checkY + 13 > pageHeight - margin) { pdf.addPage(); checkY = margin; } pdf.text(w, margin + 15, checkY); checkY += 13; }
        y = checkY + 3; continue;
      }

      if (line.includes('|') && line.split('|').length >= 3) {
        pdf.setFontSize(8); pdf.setFont('helvetica', 'normal');
        const cells = line.split('|').map(c => c.trim()).filter(c => c);
        if (cells.length > 1) {
          const colWidth = maxWidth / cells.length;
          let x = margin;
          for (const cell of cells) {
            const wrapped = pdf.splitTextToSize(cell, colWidth - 4);
            for (const w of wrapped) { if (y + 11 > pageHeight - margin) { pdf.addPage(); y = margin; } pdf.text(w, x + 2, y); y += 11; }
            x += colWidth;
          }
          y += 2;
        }
        continue;
      }

      let cleanLine = line
        .replace(/\*\*(.+?)\*\*/g, '$1')
        .replace(/\*(.+?)\*/g, '$1')
        .replace(/`(.+?)`/g, '$1')
        .replace(/#{1,6}\s*/g, '')
        .trim();

      if (!cleanLine) continue;

      pdf.setFontSize(10); pdf.setFont('helvetica', 'normal');
      const wrapped = pdf.splitTextToSize(cleanLine, maxWidth);
      for (const w of wrapped) { if (y + 13 > pageHeight - margin) { pdf.addPage(); y = margin; } pdf.text(w, margin, y); y += 13; }
      y += 3;
    }

    pdf.save(`${(searchQuery || topic || 'notes').replace(/[^a-z0-9]/gi, '_')}_notes.pdf`);
  };

  const handleAskTopicAI = async (question: string) => {
    if (!question.trim() || !searchQuery && !topic) return;
    setTopicQA({ question, answer: '', loading: true });
    try {
      const resp = await fetch('/api/ask-topic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: topic || searchQuery, examType, question, notes: notes.content || '' }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed');
      setTopicQA({ question, answer: data.answer || '', loading: false });
    } catch (e: any) {
      setTopicQA({ question, answer: `Sorry — ${e?.message || 'could not answer'}`, loading: false });
    }
  };

  const handleSolveHomework = async () => {
    if (!homeworkImage) { setHomeworkError('Please upload a photo first.'); return; }
    setHomeworkLoading(true); setHomeworkError(''); setHomeworkSolution('');
    try {
      const res = await fetch(homeworkImage);
      const blob = await res.blob();
      const form = new FormData();
      form.append('image', blob, homeworkFileName || 'homework.jpg');
      form.append('subject', homeworkSubject);
      form.append('examType', examType);
      const r = await fetch('/api/solve-homework', { method: 'POST', body: form });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Failed to solve');
      setHomeworkSolution(data.solution || '');
    } catch (e: any) { setHomeworkError(e?.message || 'Failed to solve homework.'); }
    finally { setHomeworkLoading(false); }
  };

  const handleSelectOption = (qid: string, option: string) => {
    setSelectedOptions(prev => ({ ...prev, [qid]: option }));
    setEvals(prev => { const next = { ...prev }; delete next[qid]; return next; });
  };

  const handleSubmitAnswer = async (qid: string) => {
    const q = questions.find(qq => qq.id === qid);
    if (!q) return;

    const selected = selectedOptions[qid];
    const userAns = userAnswers[qid];

    if (q.type === 'mcq') { if (!selected) { setEvals(prev => ({ ...prev, [qid]: { questionId: qid, type: q.type, selectedOption: undefined, evaluated: false } })); return; } }
    else if (!userAns) { setEvals(prev => ({ ...prev, [qid]: { questionId: qid, type: q.type, userAnswer: undefined, evaluated: false } })); return; }

    setEvals(prev => ({ ...prev, [qid]: { questionId: qid, type: q.type, selectedOption: selected, userAnswer: userAns, evaluated: false } }));

    try {
      const endpoint = videoAnalysis ? '/api/analyze-video' : '/api/questions';
      const resp = await fetch(endpoint, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: searchQuery, examType: examType, questionId: qid, selectedOption: selected, userAnswer: userAns }),
      });
      const data = await resp.json();

      if (resp.ok) {
        const isCorrect = data.isCorrect !== undefined ? data.isCorrect : data.correctAnswer === selected;
        setEvals(prev => ({
          ...prev, [qid]: {
            questionId: qid, type: q.type, selectedOption: data.selectedOption || selected,
            userAnswer: data.userAnswer !== undefined ? data.userAnswer : userAns,
            isCorrect, correctAnswer: data.correctAnswer || data.answer,
            referenceAnswer: data.referenceAnswer || data.correctAnswer || data.answer,
            explanation: data.explanation || data.feedback, showedAnswer: data.showedAnswer || false, evaluated: true,
          },
        }));
      } else {
        setEvals(prev => ({ ...prev, [qid]: { questionId: qid, type: q.type, selectedOption: selected, userAnswer: userAns, evaluated: false } }));
      }
    } catch (e) {
      console.error('Answer submission error:', e);
      setEvals(prev => ({ ...prev, [qid]: { questionId: qid, type: q.type, selectedOption: selected, userAnswer: userAns, evaluated: false } }));
    }
  };

  const handleRegenerateQuestions = async () => {
    if (!searchQuery.trim()) return;
    setRegenerating(true);
    try {
      const resp = await fetch(`/api/questions?topic=${encodeURIComponent(searchQuery)}&regenerate=1`);
      const data = await resp.json();
      if (data.questions) {
        setQuestions(data.questions || []);
        setEvals({}); setSelectedOptions({}); setUserAnswers({});
      }
    } catch (e) { console.error('Regenerate questions error:', e); }
    finally { setRegenerating(false); }
  };

  const toggleSection = (key: string) => {
    setExpandedSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Touch handlers for video carousel swipe
  const handleTouchStart = (e: React.TouchEvent) => setTouchStart(e.touches[0].clientX);
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStart === null) return;
    const touchEnd = e.changedTouches[0].clientX;
    const diff = touchStart - touchEnd;
    if (Math.abs(diff) > 50) {
      if (diff > 0 && currentVideoIndex < videoResults.length - 1) setCurrentVideoIndex(i => i + 1);
      else if (diff < 0 && currentVideoIndex > 0) setCurrentVideoIndex(i => i - 1);
    }
    setTouchStart(null);
  };

  // ===== NEW FEATURE HANDLERS =====

  // Handle Video Play - sets nowPlayingVideo and adds to recentlyPlayed
  const handleVideoPlay = (video: VideoResult) => {
    setNowPlayingVideo(video);
    setIsPlayerMinimized(false);
    setRecentlyPlayed(prev => {
      // Remove if already exists, add to front
      const filtered = prev.filter(v => v.id !== video.id);
      return [video, ...filtered].slice(0, 20); // Keep last 20
    });
  };

  // Goal Tracker functions
  const addGoal = (title: string, description: string, targetHours: number, category: 'daily' | 'weekly' | 'monthly') => {
    const newGoal = {
      id: Date.now().toString(),
      title,
      description,
      targetHours,
      completedHours: 0,
      category,
      createdAt: new Date(),
      completed: false,
    };
    setGoals(prev => [...prev, newGoal]);
  };

  const updateGoalProgress = (goalId: string, hours: number) => {
    setGoals(prev => prev.map(goal => {
      if (goal.id !== goalId) return goal;
      const newCompletedHours = Math.min(goal.completedHours + hours, goal.targetHours);
      return {
        ...goal,
        completedHours: newCompletedHours,
        completed: newCompletedHours >= goal.targetHours,
      };
    }));
  };

  const deleteGoal = (goalId: string) => {
    setGoals(prev => prev.filter(goal => goal.id !== goalId));
  };

  const toggleGoalComplete = (goalId: string) => {
    setGoals(prev => prev.map(goal => {
      if (goal.id !== goalId) return goal;
      return { ...goal, completed: !goal.completed };
    }));
  };

  // Timeline functions
  const addStudySession = (session: {
    date: string;
    subject: string;
    topic: string;
    plannedHours: number;
    actualHours: number;
    type: 'study' | 'review' | 'practice' | 'mock-test';
  }) => {
    const newSession = {
      id: Date.now().toString(),
      ...session,
      completed: false,
    };
    setStudySessions(prev => [...prev, newSession]);
  };

  const updateStudySession = (id: string, updates: Partial<{
    date: string;
    subject: string;
    topic: string;
    plannedHours: number;
    actualHours: number;
    type: 'study' | 'review' | 'practice' | 'mock-test';
    completed: boolean;
  }>) => {
    setStudySessions(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  const deleteStudySession = (id: string) => {
    setStudySessions(prev => prev.filter(s => s.id !== id));
  };

  const addMilestone = (milestone: {
    title: string;
    description: string;
    targetDate: string;
    type: 'exam' | 'chapter' | 'mock-test' | 'goal';
  }) => {
    const newMilestone = {
      id: Date.now().toString(),
      ...milestone,
      completed: false,
    };
    setMilestones(prev => [...prev, newMilestone]);
  };

  const updateMilestone = (id: string, updates: Partial<{
    title: string;
    description: string;
    targetDate: string;
    type: 'exam' | 'chapter' | 'mock-test' | 'goal';
    completed: boolean;
    completedDate?: string;
  }>) => {
    setMilestones(prev => prev.map(m => m.id === id ? { ...m, ...updates } : m));
  };

  const deleteMilestone = (id: string) => {
    setMilestones(prev => prev.filter(m => m.id !== id));
  };

  // Quick AI Help
  const handleQuickAIHelp = async (mode: string) => {
    if (!searchQuery.trim()) return;
    setQuickAIHelpMode(mode);
    setQuickAIHelpLoading(true);
    setQuickAIHelpResult('');
    const prompts: Record<string, string> = {
      teach: `Teach me ${searchQuery} from basics to advanced level, as if you're a top Indian coaching faculty. Use analogies, examples, and Hinglish where natural. Structure: Core Concept → Key Formulae → Worked Example → Common Mistakes → Quick Revision Points.`,
      hint: `Give me a strategic hint (not the full answer) for solving a typical ${searchQuery} problem in ${examType}. Focus on the approach, key insight, or formula to start with.`,
      stepwise: `Solve a typical ${examType}-level numerical problem on ${searchQuery} step by step. Show: Given → Formula → Substitution → Calculation → Final Answer with units. Add an "Exam Tip" at the end.`,
      quiz: `Give me 5 rapid-fire MCQs on ${searchQuery} for ${examType} with increasing difficulty. For each: question, 4 options, correct answer, 1-line explanation. Format as a quiz I can take.`,
      revision: `Give me a 5-minute quick revision sheet for ${searchQuery} targeting ${examType}. Include: Key formulae (boxed), Definitions, Must-know diagrams, Common traps, 3 high-yield PYQ patterns.`,
    };
    try {
      const resp = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: searchQuery, message: prompts[mode] }),
      });
      const data = await resp.json();
      setQuickAIHelpResult(data.response || 'Could not generate response.');
    } catch (e) {
      console.error('Quick AI Help error:', e);
      setQuickAIHelpResult('Error generating response. Please try again.');
    } finally {
      setQuickAIHelpLoading(false);
    }
  };

  // Navigation tabs for the new bottom nav - maps to actual TabId values
  const MOBILE_TABS = [
    { id: 'overview', label: 'Home', icon: HomeIcon },
    { id: 'notes', label: 'Notes', icon: BookMarked },
    { id: 'videos', label: 'Videos', icon: Tv },
    { id: 'chat', label: 'AI Tutor', icon: Bot },
    { id: 'questions', label: 'More', icon: LayoutGrid },
  ];

  if (!hasSearched) {
    return (
      <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary selection:text-primary-foreground flex flex-col md:pb-0">
        {/* Top Header - Mobile */}
        <header className="md:hidden px-5 pt-6 pb-2 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/30">
              <Sparkles className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight leading-tight">
                Akshsam AI
              </h1>
              <p className="text-[11px] text-slate-400 font-medium">Study Smart. Score High.</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <button className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center text-muted-foreground">
              <Moon className="w-5 h-5" />
            </button>
            <div className="relative">
              <button className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center text-muted-foreground">
                <Bell className="w-5 h-5" />
              </button>
              <span className="absolute top-2 right-2.5 w-2.5 h-2.5 bg-destructive border-2 border-background rounded-full"></span>
            </div>
          </div>
        </header>

        {/* Desktop Header - shown on md and up */}
        <header className="hidden md:flex md:items-center md:justify-between md:px-8 md:py-4 md:bg-background md:border-b md:border-border">
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => { setHasSearched(false); setTopic(''); }}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/20">
              <Sparkles className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                Akshsam AI <span className="text-xs px-2 py-0.5 rounded bg-primary/20 text-primary font-normal ml-1">India Edition 🇮🇳</span>
              </h1>
              <p className="text-xs text-slate-400">Smart Exam Prep &amp; Video Intelligence</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-xs text-slate-400">Target:</span>
            <select value={examType} onChange={e => setExamType(e.target.value)} className="bg-card border border-border rounded-lg px-3 py-1.5 text-xs text-foreground focus:outline-none focus:border-primary">
              {EXAM_TYPES.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
            </select>
            {!online && <span className="flex items-center space-x-1 text-xs text-destructive"><WifiOff className="w-3 h-3" /><span>Offline</span></span>}
          </div>
        </header>

        <main className="flex-1 px-5 py-4 space-y-6 md:px-8 md:max-w-7xl md:mx-auto md:space-y-8 pb-24 md:pb-0 landscape-padding">
          {/* Search Bar */}
          <div className="relative group">
            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
              <Search className="w-5 h-5 text-muted-foreground" />
            </div>
            <form onSubmit={handleSearch}>
              <input
                type="text"
                value={topic}
                onChange={e => setTopic(e.target.value)}
                placeholder="Search anything... (e.g. Class 11 Math Ch 10)"
                className="w-full pl-12 pr-12 py-4 bg-card border border-border rounded-2xl text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 shadow-inner text-[15px]"
                required
              />
            </form>
            <div className="absolute inset-y-0 right-4 flex items-center">
              <button className="text-muted-foreground">
                <SlidersHorizontal className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Chips - Mobile horizontal scroll, Desktop centered flex-wrap */}
          <div className="flex items-center space-x-3 overflow-x-auto no-scrollbar pb-1 md:flex-wrap md:justify-center md:pb-0 md:gap-2">
            {[
              { label: 'JEE', examType: 'JEE / NEET', icon: GraduationCap, isActive: examType === 'JEE / NEET' },
              { label: 'NEET', examType: 'JEE / NEET', icon: Award },
              { label: 'Class 11', examType: 'CBSE Class 10/12', icon: BookOpen },
              { label: 'Class 12', examType: 'CBSE Class 10/12', icon: GraduationCap },
              { label: 'CBSE', examType: 'CBSE Class 10/12', icon: Award },
            ].map((chip) => (
              <button
                key={chip.label}
                onClick={() => { setExamType(chip.examType); setTopic(chip.label); }}
                className={cn(
                  'px-5 py-2.5 rounded-full text-xs font-semibold shrink-0 transition flex items-center space-x-1',
                  chip.isActive
                    ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/30'
                    : 'bg-card border border-border text-muted-foreground hover:text-foreground hover:border-primary/50'
                )}
              >
                <chip.icon className="w-3.5 h-3.5" />
                <span>{chip.label}</span>
              </button>
            ))}
          </div>

          {/* Hero Carousel Banner */}
          <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-secondary via-card to-background border border-border shadow-2xl h-[220px] md:h-[180px] md:rounded-[32px]">
            <div className="absolute inset-0 bg-gradient-to-r from-background/90 via-background/60 to-transparent z-10"></div>
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent"></div>
            <img
              src="https://img.freepik.com/premium-photo/cool-anime-boy-with-white-hair-red-eyes-wearing-black-suit_1029473-51820.jpg"
              alt="AI Study Companion"
              className="absolute right-0 top-0 h-full w-[60%] object-cover object-center opacity-70 md:w-[50%] md:opacity-50"
            />
            <div className="relative z-20 h-full flex flex-col justify-center p-7 space-y-3 md:p-8 md:max-w-[60%]">
              <h2 className="text-2xl font-extrabold text-white leading-tight md:text-3xl">
                Your <span className="text-primary">AI</span> Study<br />Companion
              </h2>
              <p className="text-[11px] text-slate-400 font-medium tracking-wide uppercase md:text-xs">
                Learn • Practice • Revise • Excel
              </p>
              <button onClick={() => { setTopic('JEE Physics'); }} className="w-fit bg-primary hover:bg-primary/90 text-primary-foreground text-[13px] font-bold py-2.5 px-6 rounded-full flex items-center space-x-2 transition shadow-lg shadow-primary/30 md:text-sm">
                <span>Explore Features</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            {/* Carousel dots */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex space-x-1.5 md:hidden">
              <div className="w-5 h-1.5 rounded-full bg-primary"></div>
              <div className="w-1.5 h-1.5 rounded-full bg-muted"></div>
              <div className="w-1.5 h-1.5 rounded-full bg-muted"></div>
            </div>
          </div>

          {/* 4x2 Feature Grid */}
          <section className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
              {[
                { id: 'notes', label: 'AI Notes', icon: BookOpen, iconBg: 'bg-primary/20', iconColor: 'text-primary' },
                { id: 'questions', label: 'Practice Tests', icon: Trophy, iconBg: 'bg-primary/20', iconColor: 'text-primary' },
                { id: 'flashcards', label: 'Flashcards', icon: RotateCcw, iconBg: 'bg-accent/20', iconColor: 'text-accent' },
                { id: 'mindmaps', label: 'Mind Maps', icon: Share2, iconBg: 'bg-primary/20', iconColor: 'text-primary' },
                { id: 'chat', label: 'AI Tutor', icon: Bot, iconBg: 'bg-primary/20', iconColor: 'text-primary' },
                { id: 'homework', label: 'Homework Solver', icon: Camera, iconBg: 'bg-primary/20', iconColor: 'text-primary' },
                { id: 'videos', label: 'Video Analysis', icon: Play, iconBg: 'bg-primary/20', iconColor: 'text-primary' },
                { id: 'quickhelp', label: 'Quick AI Help', icon: Zap, iconBg: 'bg-accent/20', iconColor: 'text-accent' },
              ].map((feat) => (
                <button
                  key={feat.id}
                  onClick={() => {
                    const t = feat.id === 'notes' ? 'Physics Chapter 1' :
                      feat.id === 'questions' ? 'JEE Physics Practice Test' :
                      feat.id === 'flashcards' ? 'Physics Flashcards' :
                      feat.id === 'mindmaps' ? 'Physics Mind Maps' :
                      feat.id === 'chat' ? 'General Doubt' :
                      feat.id === 'homework' ? 'Physics Homework' :
                      feat.id === 'videos' ? 'Physics Lectures' :
                      'JEE Physics';
                    const tab = feat.id === 'notes' ? 'notes' :
                      feat.id === 'questions' ? 'questions' :
                      feat.id === 'chat' ? 'chat' :
                      feat.id === 'homework' ? 'homework' :
                      feat.id === 'videos' ? 'videos' : 'overview';
                    handleSearch({ preventDefault: () => {} } as React.FormEvent, t, tab as TabId);
                  }}
                  className="group bg-card border border-border rounded-[20px] p-4 flex flex-col items-center space-y-3 hover:border-primary/30 transition active:scale-95 cursor-pointer"
                >
                  <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center', feat.iconBg)}>
                    <feat.icon className={cn('w-6 h-6', feat.iconColor)} />
                  </div>
                  <p className="text-sm font-bold text-white leading-tight group-hover:text-primary transition text-center">{feat.label}</p>
                </button>
              ))}
            </div>
          </section>

          {/* Recommended for You */}
          {(recommendedVideos.length > 0 || videoResults.length > 0) && (
            <section className="space-y-4 pt-4">
              <div className="flex items-center space-x-2">
                <Star className="w-5 h-5 text-primary fill-primary" />
                <h3 className="text-lg font-bold text-white md:text-xl">Recommended for You</h3>
              </div>
              <div className="bg-card border border-border rounded-[20px] overflow-hidden">
                {((recommendedVideos.length > 0 ? recommendedVideos : videoResults).slice(0, 1)).map((vid, idx) => (
                  <div key={vid.id} className="relative aspect-video">
                    <img src={vid.thumbnail} alt={vid.title} className="w-full h-full object-cover" loading="lazy" />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                      <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center text-primary-foreground shadow-lg">
                        <Play className="w-6 h-6 fill-white ml-1" />
                      </div>
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/90 to-transparent">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <Video className="w-4 h-4 text-primary fill-primary" />
                          <span className="text-xs font-medium text-foreground">YouTube</span>
                        </div>
                        <span className="bg-primary text-primary-foreground text-xs font-bold px-2 py-1 rounded-full">Chapter 1</span>
                      </div>
                      <p className="text-sm font-semibold text-white mt-2 line-clamp-1">{vid.title}</p>
                      <p className="text-xs text-slate-400 line-clamp-1">{vid.channelTitle}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Quick AI Help */}
          <section className="space-y-4 pt-4">
            <div className="flex items-center space-x-2">
              <Zap className="w-5 h-5 text-primary" />
              <h3 className="text-lg font-bold text-white md:text-xl">Quick AI Help</h3>
            </div>
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {[
                { id: 'explain', label: 'Explain', icon: Lightbulb, color: 'bg-primary/20 text-primary' },
                { id: 'solve', label: 'Solve', icon: Calculator, color: 'bg-primary/20 text-primary' },
                { id: 'summarize', label: 'Summarize', icon: FileText, color: 'bg-primary/20 text-primary' },
                { id: 'quiz', label: 'Quiz Me', icon: HelpCircle, color: 'bg-accent/20 text-accent' },
                { id: 'plan', label: 'Study Plan', icon: Calendar, color: 'bg-accent/20 text-accent' },
              ].map((mode) => (
                <button
                  key={mode.id}
                  onClick={() => {
                    setHasSearched(true);
                    setActiveTab('questions');
                  }}
                  className="flex-shrink-0 w-[68px] flex flex-col items-center space-y-2 px-3 py-4 bg-card border border-border rounded-[16px] hover:border-primary/30 transition active:scale-95 cursor-pointer"
                >
                  <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', mode.color)}>
                    <mode.icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold text-white text-center">{mode.label}</span>
                </button>
              ))}
            </div>
          </section>
        </main>

        {/* Floating Pill Bottom Navigation */}
        <nav className="md:hidden fixed bottom-4 left-4 right-4 bg-card border border-border h-16 rounded-[28px] shadow-2xl z-50 flex items-center justify-around px-1 landscape-nav-hide" id="landing-bottom-nav">
          {MOBILE_TABS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setHasSearched(true);
                  setActiveTab(item.id as TabId);
                }}
                className={cn(
                  'relative flex flex-col items-center space-y-1 py-2 px-3 rounded-[20px] transition-all duration-300 active:scale-90 cursor-pointer min-w-[60px]',
                  isActive
                    ? 'bg-gradient-to-t from-primary/30 to-primary/10 text-primary border border-primary/30 shadow-lg shadow-primary/20'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <div className="relative">
                  <item.icon className={cn('w-5 h-5 md:w-6 md:h-6 nav-icon', isActive ? 'text-primary' : '')} />
                  {isActive && (
                    <span className="absolute -top-1 -right-1 w-2 h-2 bg-primary rounded-full nav-indicator" />
                  )}
                </div>
                <span className="text-[10px] font-bold leading-none nav-label">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Landscape Compact Bottom Navigation */}
        <nav className="md:hidden fixed bottom-2 left-4 right-4 bg-card border border-border h-12 rounded-[20px] shadow-2xl z-50 flex items-center justify-around px-1 landscape-nav-compact hidden" id="landing-bottom-nav-landscape">
          {MOBILE_TABS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={`landscape-${item.id}`}
                onClick={() => {
                  setHasSearched(true);
                  setActiveTab(item.id as TabId);
                }}
                className={cn(
                  'relative flex flex-col items-center space-y-0.5 py-1 px-2 rounded-[16px] transition-all duration-300 active:scale-90 cursor-pointer min-w-[50px]',
                  isActive
                    ? 'bg-gradient-to-t from-primary/30 to-primary/10 text-primary border border-primary/30 shadow-lg shadow-primary/20'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <div className="relative">
                  <item.icon className={cn('nav-icon', isActive ? 'text-primary' : '')} />
                  {isActive && (
                    <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-primary rounded-full nav-indicator" />
                  )}
                </div>
                <span className="nav-label">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary selection:text-primary-foreground flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-card/85 backdrop-blur sticky top-0 z-50 shadow-md safe-area-inset-top">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => { setHasSearched(false); setTopic(''); }}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/20">
              <Sparkles className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                Akshsam AI <span className="text-xs px-2 py-0.5 rounded bg-primary/20 text-primary font-normal ml-1">India Edition 🇮🇳</span>
              </h1>
              <p className="text-xs text-muted-foreground">Smart Exam Prep &amp; Video Intelligence</p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <span className="text-xs text-muted-foreground hidden sm:inline">Target:</span>
            <select value={examType} onChange={e => setExamType(e.target.value)} className="bg-card border border-border rounded-lg px-3 py-1.5 text-xs text-foreground focus:outline-none focus:border-primary">
              {EXAM_TYPES.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
            </select>
            {!online && <span className="flex items-center space-x-1 text-xs text-destructive"><WifiOff className="w-3 h-3" /><span>Offline</span></span>}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 flex flex-col pb-24 md:pb-0 landscape-padding">
        {/* Search Header Bar */}
        <div className="bg-card border border-border p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 animate-fade-in">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center text-primary font-bold shrink-0">🎯</div>
            <div className="min-w-0">
              <h3 className="text-lg font-bold text-foreground truncate">Topic: {searchQuery}</h3>
              <p className="text-xs text-muted-foreground truncate">Targeting {examType} • Analyzed top YouTube videos &amp; web sources</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            {/* Menu button for side drawer - mobile only */}
            {isMobile && (
              <button
                onClick={() => setShowSideDrawer(true)}
                className="w-10 h-10 rounded-xl bg-card hover:bg-muted border border-border flex items-center justify-center text-muted-foreground hover:text-foreground transition"
                aria-label="Open navigation menu"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}
            <button onClick={() => setHasSearched(false)} className="text-xs bg-card hover:bg-muted text-muted-foreground px-4 py-2 rounded-lg border border-border transition whitespace-nowrap">
              Search Another Topic
            </button>
          </div>
        </div>

        {/* Desktop Tabs */}
        {!isMobile && (
          <div className="flex space-x-2 border-b border-border pb-2 overflow-x-auto animate-slide-in-up" role="tablist">
            {TABS.map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id} onClick={() => setActiveTab(tab.id)} role="tab" aria-selected={activeTab === tab.id}
                  className={cn('flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-medium transition whitespace-nowrap cursor-pointer', activeTab === tab.id
                    ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20'
                    : 'text-muted-foreground hover:text-foreground hover:bg-card')}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Side Drawer for Mobile Navigation */}
        {isMobile && (
          <SideDrawer
            isOpen={showSideDrawer}
            onClose={() => setShowSideDrawer(false)}
            activeTab={activeTab}
            onTabSelect={setActiveTab}
          />
        )}

        {/* Tab Contents */}
        <div className={cn('flex-1 pt-4 animate-fade-in', isMobile && 'pb-28')}>
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Web Results */}
              <div className="bg-card border border-border rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-border flex items-center justify-between">
                  <h4 className="text-md font-semibold text-foreground flex items-center space-x-2"><span>🌐 Top Google Sources &amp; Articles</span></h4>
                  <span className="text-xs text-muted-foreground">{webResults.length} results</span>
                </div>
                {webResults.length > 0 ? (
                  <div className="divide-y divide-border">
                    {webResults.map((res, idx) => (
                      <div key={idx} className="p-4 hover:bg-muted/30 transition">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <span className="text-xs text-primary font-medium">{res.source}</span>
                            <h5 className="font-semibold text-foreground text-sm mt-1 line-clamp-2">{res.title}</h5>
                            <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{res.snippet}</p>
                          </div>
                          <a href={res.url} target="_blank" rel="noreferrer" className="inline-flex items-center space-x-1 text-xs text-primary hover:text-accent mt-3 font-medium shrink-0 whitespace-nowrap">
                            <span>Visit Source</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center text-muted-foreground"><p>No web results found. Try a different topic.</p></div>
                )}
              </div>

              {/* Ad Banner - After Web Results */}
              <AdBanner adSlot="2345678901" />

              {/* Exam Strategy */}
              <div className="bg-card border border-border p-6 rounded-2xl space-y-4">
                <h4 className="text-md font-semibold text-foreground flex items-center space-x-2"><span>📊 Exam Weightage &amp; Strategy</span></h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-muted/30 p-4 rounded-xl border border-border">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Exam Frequency</p>
                    <p className="text-lg font-bold text-primary mt-1">Very High (Every Year)</p>
                  </div>
                  <div className="bg-muted/30 p-4 rounded-xl border border-border">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Avg. Marks Weightage</p>
                    <p className="text-lg font-bold text-accent mt-1">4 - 8 Marks</p>
                  </div>
                  <div className="bg-muted/30 p-4 rounded-xl border border-border">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Difficulty</p>
                    <p className="text-lg font-bold text-accent mt-1">Moderate to Advanced</p>
                  </div>
                </div>
                <div className="pt-2 border-t border-border">
                  <h5 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Recommended Strategy</h5>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Focus heavily on formula derivation and numerical shortcuts demonstrated in Physics Wallah &amp; Unacademy lectures. Practice at least 15 previous year questions to master pattern recognition.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* VIDEOS TAB */}
          {activeTab === 'videos' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h4 className="text-md font-semibold text-foreground">📺 Analyzed Indian Educational Videos</h4>
              </div>

              {videoResults.length > 0 ? (
                <>
                  {/* Netflix-style Recommendation Rows - Mobile: Vertical List, Desktop: Grid */}
                  {isMobile ? (
                    /* Mobile: Vertical list of cards */
                    <div className="space-y-4 -mx-4 px-4">
                      {/* Recommended for You */}
                      {(recommendedVideos.length > 0 || videoResults.length > 0) && (
                        <section className="space-y-3 animate-fade-in-up">
                          <div className="flex items-center justify-between">
                            <h4 className="text-base font-bold text-foreground flex items-center space-x-2">
                              <Sparkles className="w-4 h-4 text-primary" />
                              <span>Recommended for You</span>
                            </h4>
                          </div>
                          <div className="space-y-3">
                            {(recommendedVideos.length > 0 ? recommendedVideos : videoResults.slice(0, 5)).map((vid) => (
                              <VideoCard key={vid.id} vid={vid} isRecommended={true} onPlay={handleVideoPlay} />
                            ))}
                          </div>
                        </section>
                      )}

                      {/* Continue Watching */}
                      {recentlyPlayed.length > 0 && (
                        <section className="space-y-3 animate-fade-in-up">
                          <div className="flex items-center justify-between">
                            <h4 className="text-base font-bold text-foreground flex items-center space-x-2">
                              <Play className="w-4 h-4 text-primary" />
                              <span>Continue Watching</span>
                            </h4>
                          </div>
                          <div className="space-y-3">
                            {recentlyPlayed.map((vid) => (
                              <VideoCard key={vid.id} vid={vid} isRecommended={false} onPlay={handleVideoPlay} />
                            ))}
                          </div>
                        </section>
                      )}

                      {/* More Videos */}
                      <section className="space-y-3 animate-fade-in-up">
                        <div className="flex items-center justify-between">
                          <h4 className="text-base font-bold text-foreground flex items-center space-x-2">
                            <Video className="w-4 h-4 text-muted-foreground" />
                            <span>More Videos ({videoResults.length})</span>
                          </h4>
                        </div>
                        <div className="space-y-3">
                          {videoResults.map((vid) => (
                            <VideoCard key={vid.id} vid={vid} isRecommended={false} onPlay={handleVideoPlay} />
                          ))}
                        </div>
                      </section>
                    </div>
                  ) : (
                    /* Desktop: Grid layout */
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 -mx-4 px-4">
                      {/* Recommended for You */}
                      {(recommendedVideos.length > 0 || videoResults.length > 0) && (
                        <section className="col-span-full space-y-3 animate-fade-in-up">
                          <h4 className="text-base font-bold text-foreground flex items-center space-x-2">
                            <Sparkles className="w-4 h-4 text-primary" />
                            <span>Recommended for You</span>
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                            {(recommendedVideos.length > 0 ? recommendedVideos : videoResults.slice(0, 5)).map((vid) => (
                              <VideoCard key={vid.id} vid={vid} isRecommended={true} onPlay={handleVideoPlay} />
                            ))}
                          </div>
                        </section>
                      )}

                      {/* Continue Watching */}
                      {recentlyPlayed.length > 0 && (
                        <section className="col-span-full space-y-3 animate-fade-in-up">
                          <h4 className="text-base font-bold text-foreground flex items-center space-x-2">
                            <Play className="w-4 h-4 text-primary" />
                            <span>Continue Watching</span>
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                            {recentlyPlayed.map((vid) => (
                              <VideoCard key={vid.id} vid={vid} isRecommended={false} onPlay={handleVideoPlay} />
                            ))}
                          </div>
                        </section>
                      )}

                      {/* More Videos */}
                      <section className="col-span-full space-y-3 animate-fade-in-up">
                        <h4 className="text-base font-bold text-foreground flex items-center space-x-2">
                          <Video className="w-4 h-4 text-muted-foreground" />
                          <span>More Videos ({videoResults.length})</span>
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                          {videoResults.map((vid) => (
                            <VideoCard key={vid.id} vid={vid} isRecommended={false} onPlay={handleVideoPlay} />
                          ))}
                        </div>
                      </section>
                    </div>
                  )}

                  {/* Ad Banner - After Videos Grid */}
                  <AdBanner adSlot="3456789012" />
                </>
              ) : (
                <div className="text-center text-muted-foreground py-12"><p>No videos found for this topic.</p></div>
              )}

              {/* YouTube-style Sticky Video Player */}
              <VideoPlayer
                video={nowPlayingVideo}
                onClose={() => setNowPlayingVideo(null)}
                onMinimize={() => setIsPlayerMinimized(!isPlayerMinimized)}
                isMinimized={isPlayerMinimized}
                recentlyPlayed={recentlyPlayed}
                onSelectRecent={handleVideoPlay}
                onClearRecent={() => setRecentlyPlayed([])}
              />
            </div>
          )}

          {/* NOTES TAB */}
          {activeTab === 'notes' && (
            <div className="bg-card border border-border rounded-2xl overflow-hidden max-w-4xl mx-auto animate-fade-in">
              <div className="p-4 sm:p-6 border-b border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <h3 className="text-xl font-bold text-foreground">AI-Generated Revision Notes</h3>
                <div className="flex flex-wrap items-center gap-2">
                  {notes.loaded && notes.sourcesUsed && notes.sourcesUsed.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-2 sm:mb-0" style={{maxWidth: '100%'}}>
                      {notes.sourcesUsed.slice(0, 6).map((src: any, idx: number) => {
                        const isOfficial = src.source?.includes('NCERT') || src.source?.includes('CBSE');
                        return (
                          <span key={idx} className={cn(
                            'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium transition',
                            isOfficial
                              ? 'bg-primary/20 text-primary border border-primary/30'
                              : 'bg-muted text-muted-foreground border border-border hover:border-primary/30'
                          )}>
                            {isOfficial && <span className="text-[9px]">🏛️</span>}
                            {src.source}
                          </span>
                        );
                      })}
                      {notes.sourcesUsed.length > 6 && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-muted text-muted-foreground border border-border">
                          +{notes.sourcesUsed.length - 6} more
                        </span>
                      )}
                    </div>
                  )}
                  {notes.loaded && (
                    <>
                      <p className="text-xs text-muted-foreground hidden sm:block">
                        {videoAnalysis?.source ? `Video Analysis: ${videoAnalysis.source}` : 'Wikipedia base + Indian exam pattern structuring + NCERT/CBSE Official'}
                      </p>
                      <button onClick={handleDownloadPDFNotes} className="text-xs bg-primary/20 text-primary hover:bg-primary/30 px-3 py-1.5 rounded-lg border border-primary/30 transition flex items-center space-x-1">
                        <Download className="w-3 h-3" /><span>Download PDF</span>
                      </button>
                      <button onClick={() => { const q = prompt('Ask AI about this topic or notes (e.g. "Explain Newton\'s 2nd law in simpler terms"):'); if (q) handleAskTopicAI(q); }} className="text-xs bg-muted text-muted-foreground hover:bg-muted/50 px-3 py-1.5 rounded-lg border border-border transition flex items-center space-x-1">
                        <Lightbulb className="w-3 h-3" /><span>Ask AI</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {(topicQA.question || topicQA.loading) && (
                <div className="mx-4 sm:mx-6 mt-4 mb-4 bg-muted/20 border border-border rounded-xl p-4 space-y-2 animate-fade-in-up">
                  <div className="flex items-center space-x-2"><span className="text-xs font-semibold text-primary">Q:</span><span className="text-xs text-foreground">{topicQA.question}</span></div>
                  {topicQA.loading ? (
                    <div className="flex items-center space-x-2 text-xs text-muted-foreground"><Loader2 className="w-3 h-3 animate-spin" /><span>Thinking…</span></div>
                  ) : (
                    <div className="prose prose-invert prose-sm max-w-none text-muted-foreground whitespace-pre-line text-xs leading-relaxed">
                      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                        {topicQA.answer}
                      </ReactMarkdown>
                    </div>
                  )}
                </div>
              )}

              <div className="p-4 sm:p-6">
                {notes.loaded ? (
                  <div className="prose prose-invert max-w-none text-muted-foreground space-y-4 text-sm leading-relaxed whitespace-pre-line">
                    <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                      {notes.content}
                    </ReactMarkdown>
                  </div>
                ) : (
                  <div className="text-muted-foreground italic p-8 text-center">
                    <p>Generating structured exam notes for <strong>{searchQuery}</strong>...</p>
                    <p className="mt-4">This uses Wikipedia as base + Indian exam pattern structuring into sections:</p>
                    <ul className="list-disc list-inside space-y-2 text-muted-foreground mt-2 text-left max-w-xs mx-auto">
                      <li>Core Definition &amp; Formulae</li>
                      <li>Exam Patterns &amp; Weightage</li>
                      <li>Solved Example Approach</li>
                      <li>Revision Checklist</li>
                      <li>Common Tricks &amp; Pitfalls</li>
                    </ul>
                  </div>
                )}
              </div>

              {/* NCERT Textbooks Section - Compact Version */}
              <NCERTTextbooks
                compact={true}
                searchQuery={searchQuery}
                examType={examType}
              />
            </div>
          )}

          {/* QUESTIONS TAB - Now includes Practice Tests, Flashcards, Mind Maps, Quick AI Help */}
          {activeTab === 'questions' && (
            <div className="space-y-6 max-w-4xl mx-auto">
              {/* Quick AI Help Section - Netflix Style Row */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Zap className="w-5 h-5 text-primary fill-primary" />
                    <h3 className="text-lg font-bold text-foreground md:text-xl">Quick AI Help</h3>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground font-medium">Choose your learning mode:</p>
                <div className="overflow-x-auto no-scrollbar pb-2 -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-5 md:gap-4">
                  <div className="flex gap-3 min-w-max md:flex-col md:min-w-0">
                    {[
                      { mode: 'teach', label: 'Teach Me', icon: BookOpen, desc: 'Full concept from basics' },
                      { mode: 'hint', label: 'Give Hint', icon: Lightbulb, desc: 'Strategic starting point' },
                      { mode: 'stepwise', label: 'Solve Stepwise', icon: FileText, desc: 'Numerical walkthrough' },
                      { mode: 'quiz', label: 'Quiz Me', icon: Brain, desc: '5 rapid-fire MCQs' },
                      { mode: 'revision', label: 'Quick Revision', icon: RotateCcw, desc: '5-min cheat sheet' },
                    ].map((m) => (
                      <button
                        key={m.mode}
                        onClick={() => handleQuickAIHelp(m.mode)}
                        className="flex-shrink-0 w-[130px] md:w-full group bg-muted/30 border border-border rounded-2xl p-4 flex flex-col space-y-3 hover:border-primary/30 transition active:scale-95 cursor-pointer"
                      >
                        <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center text-primary group-hover:bg-primary/30 transition">
                          <m.icon className="w-5 h-5" />
                        </div>
                        <div className="space-y-1 text-left">
                          <p className="text-sm font-bold text-foreground leading-tight group-hover:text-primary transition">{m.label}</p>
                          <p className="text-xs text-muted-foreground font-medium">{m.desc}</p>
                        </div>
                        {quickAIHelpMode === m.mode && quickAIHelpResult && (
                          <div className="absolute inset-0 bg-muted/50 rounded-2xl p-4 z-10 border border-primary/30">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-xs font-bold text-primary">{m.label} Mode</span>
                              <button onClick={() => setQuickAIHelpResult('')} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
                            </div>
                            <div className="prose prose-invert prose-sm max-w-none text-muted-foreground text-xs leading-relaxed max-h-60 overflow-y-auto">
                              <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                                {quickAIHelpResult}
                              </ReactMarkdown>
                            </div>
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
                {quickAIHelpLoading && (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                    <span className="ml-2 text-sm text-muted-foreground">AI is thinking...</span>
                  </div>
                )}
                {quickAIHelpResult && quickAIHelpMode && !quickAIHelpLoading && (
                  <div className="bg-card border border-primary/30 rounded-2xl p-4 space-y-3 animate-fade-in">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-primary">{quickAIHelpMode === 'teach' ? 'Teach Me' : quickAIHelpMode === 'hint' ? 'Strategic Hint' : quickAIHelpMode === 'stepwise' ? 'Stepwise Solution' : quickAIHelpMode === 'quiz' ? 'Quiz Me' : 'Quick Revision'}</span>
                      <button onClick={() => setQuickAIHelpResult('')} className="text-muted-foreground hover:text-foreground"><X className="w-4 h-4" /></button>
                    </div>
                    <div className="prose prose-invert prose-sm max-w-none text-muted-foreground text-sm leading-relaxed">
                      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                        {quickAIHelpResult}
                      </ReactMarkdown>
                    </div>
                  </div>
                )}
              </section>

              {/* Ad Banner */}
              <AdBanner adSlot="4567890123" />

              {/* Regular PYQ Questions (existing) */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-md font-semibold text-foreground">🎯 Most Expected Exam Questions (PYQ Based)</h4>
                  <button onClick={handleRegenerateQuestions} disabled={regenerating} className="bg-primary/10 text-primary hover:bg-primary/20 border border-primary/30 px-4 py-2 rounded-lg text-xs font-medium transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-1">
                    {regenerating ? <RefreshCw className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                    Generate More PYQs
                  </button>
                </div>

                {questions.length > 0 ? (
                  questions.map((q) => {
                    const ev = evals[q.id];
                    const selected = selectedOptions[q.id];
                    const userAns = userAnswers[q.id];
                    const isExpanded = expandedSections[`q-${q.id}`];

                    return (
                      <div key={q.id} className="bg-card border border-border p-4 sm:p-6 rounded-xl space-y-4 animate-fade-in-up">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs px-2.5 py-1 rounded-full bg-primary/20 text-primary font-semibold">
                            Weightage: {q.marks} Marks ({q.importance} Importance)
                          </span>
                          {q.source && (
                            <span className="text-xs px-2.5 py-1 rounded-full bg-primary/20 text-primary font-semibold border border-primary/30">
                              Source: {q.source}
                            </span>
                          )}
                          <span className={cn('text-xs px-2.5 py-1 rounded-full font-semibold border', getTypeBadgeColor(q.type))}>
                            {q.type}
                          </span>
                        </div>
                        <h5 className="font-semibold text-foreground text-base">{q.question}</h5>

                        {/* MCQ */}
                        {q.type === 'mcq' && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                            {q.options?.map((opt, i) => {
                              const isSelected = selected === opt;
                              return (
                                <div key={i} onClick={() => handleSelectOption(q.id, opt)} className={cn('cursor-pointer px-3 py-3 rounded-lg text-sm transition border', isSelected
                                  ? 'bg-primary/20 border-primary text-foreground'
                                  : 'bg-muted/30 border-border text-muted-foreground hover:border-primary/50 hover:text-primary')}>
                                  {opt}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Non-MCQ */}
                        {q.type !== 'mcq' && (
                          <div className="pt-2">
                            <textarea
                              value={userAns || ''}
                              onChange={e => setUserAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                              placeholder={q.type === 'numerical' ? 'e.g. 0.45 A' : 'Write your answer here...'}
                              rows={q.type === 'long-answer' || q.type === 'descriptive' ? 4 : 2}
                              className="w-full min-h-[80px] bg-muted/30 border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary transition"
                            />
                            <p className="text-[10px] text-muted-foreground mt-1">
                              {q.type === 'numerical'
                                ? 'Include units (e.g. 0.45 A). You will self-assess against the reference answer.'
                                : 'Type your answer, then submit — the reference answer will be revealed so you can compare.'}
                            </p>
                          </div>
                        )}

                        <button
                          onClick={() => handleSubmitAnswer(q.id)}
                          disabled={q.type === 'mcq' ? !selected : !userAns}
                          className="bg-primary/20 text-primary hover:bg-primary/30 px-3 py-2 rounded-lg border border-primary/30 text-xs font-medium mt-2 inline-block disabled:opacity-40 disabled:cursor-not-allowed transition w-full sm:w-auto"
                        >
                          {ev?.evaluated ? 'Re-check Answer' : 'Submit Answer'}
                        </button>

                        {/* Answer/Explanation */}
                        {ev?.evaluated && (
                          <div className={cn('bg-muted/20 p-4 rounded-lg border mt-3 text-xs space-y-2', ev.isCorrect ? 'border-emerald-500/40' : 'border-accent/40')}>
                            <div className="flex flex-wrap items-center gap-2">
                              {ev.isCorrect !== undefined ? (
                                <span className={cn('font-semibold', ev.isCorrect ? 'text-emerald-400' : 'text-destructive')}>
                                  {ev.isCorrect ? '✓ Correct!' : '✗ Not correct'}
                                </span>
                              ) : (
                                <span className="font-semibold text-accent">Submitted — reference revealed</span>
                              )}
                              {ev.userAnswer !== undefined && (
                                <span className="text-muted-foreground">Your answer: {ev.userAnswer}</span>
                              )}
                              {ev.selectedOption && ev.type === 'mcq' && (
                                <span className="text-muted-foreground">Your answer: {ev.selectedOption}</span>
                              )}
                            </div>
                            {ev.referenceAnswer && (
                              <div className="text-muted-foreground">
                                <span className="text-primary font-semibold text-xs block">Reference answer:</span>
                                <div className="prose prose-invert prose-sm max-w-none mt-1">
                                  <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                                    {ev.referenceAnswer}
                                  </ReactMarkdown>
                                </div>
                              </div>
                            )}
                            {!ev.isCorrect && ev.correctAnswer && ev.type === 'mcq' && (
                              <div className="text-muted-foreground">
                                <span className="text-primary font-semibold text-xs block">Correct option:</span>
                                {ev.correctAnswer}
                              </div>
                            )}
                            {ev.explanation && (
                              <div className="prose prose-invert prose-sm max-w-none mt-2 text-muted-foreground">
                                <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                                  {ev.explanation}
                                </ReactMarkdown>
                              </div>
                            )}
                          </div>
                        )}

                        {!ev?.evaluated && (
                          <p className="text-muted-foreground text-xs">
                            {q.type === 'mcq'
                              ? selected ? `Picked: ${selected} — submit your answer to get feedback.` : 'Pick an option, then submit your answer.'
                              : userAns ? `Draft answer entered — submit to reveal the reference answer.` : 'Type your answer above, then submit.'}
                          </p>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center text-muted-foreground py-12"><p>No questions generated yet.</p></div>
                )}

                {/* Education-site questions */}
                {eduQuestions.length > 0 && (
                  <div className="mt-10">
                    <h4 className="text-md font-semibold text-foreground mb-4 flex items-center space-x-2">
                      <ExternalLink className="w-4 h-4" /> <span>Browsed Education Questions</span>
                      <span className="ml-auto text-xs text-muted-foreground font-normal">NCERT / Vedantu / Byju's / Toppr</span>
                    </h4>
                    <div className="space-y-3">
                      {eduQuestions.map((q, idx) => (
                        <div key={idx} className="bg-muted/30 border border-border p-5 rounded-xl">
                          <h5 className="font-semibold text-foreground text-sm mb-2">{q.question}</h5>
                          <div className="bg-card p-3 rounded-lg text-sm text-muted-foreground border border-border">
                            <span className="text-primary font-semibold text-xs block">Solution:</span>
                            <div className="prose prose-invert prose-sm max-w-none mt-1">
                              <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                                {q.answer || 'Solution not available on the source page.'}
                              </ReactMarkdown>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2 mt-3 text-xs text-muted-foreground">
                            <span>Source: {q.source}</span>
                            <a href={q.url} target="_blank" rel="noreferrer" className="text-xs text-primary hover:text-accent underline">Open source page</a>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* HOMEWORK TAB */}
          {activeTab === 'homework' && (
            <div className="max-w-3xl mx-auto space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h4 className="text-md font-semibold text-foreground">📷 Homework Solver</h4>
                <span className="text-xs text-muted-foreground">Upload a photo of your homework → AI solves it step by step</span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-4 items-start">
                <div className="bg-card border border-border rounded-xl p-4 space-y-3">
                  <label className="block text-xs font-medium text-muted-foreground uppercase tracking-wider">Homework photo</label>
                  <input type="file" accept="image/*" onChange={handleHomeworkFile}
                    className="w-full text-xs text-muted-foreground file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-primary file:text-primary-foreground file:text-xs file:font-semibold hover:file:bg-primary/80 cursor-pointer" />
                  {homeworkImage && (
                    <div className="relative rounded-lg overflow-hidden border border-border">
                      <img src={homeworkImage} alt="Homework upload" className="w-full max-h-64 object-contain bg-muted" />
                      <button type="button" onClick={() => { setHomeworkImage(null); setHomeworkFileName(''); setHomeworkSolution(''); }}
                        className="absolute top-2 right-2 bg-black/70 hover:bg-black text-white text-xs px-2 py-1 rounded">Remove</button>
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input value={homeworkSubject} onChange={e => setHomeworkSubject(e.target.value)} placeholder="Subject (e.g. Physics)"
                      className="bg-muted/30 border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary" />
                    <input value={examType} onChange={e => setExamType(e.target.value)} placeholder="Exam (e.g. JEE / NEET)"
                      className="bg-muted/30 border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary" />
                  </div>
                  <button onClick={handleSolveHomework} disabled={homeworkLoading || !homeworkImage}
                    className="w-full bg-primary hover:bg-primary/80 disabled:opacity-50 disabled:cursor-not-allowed text-primary-foreground font-semibold py-3 rounded-lg text-sm flex items-center justify-center space-x-2 transition">
                    {homeworkLoading ? (<><Loader2 className="w-4 h-4 animate-spin" /><span>Solving...</span></>) : (<><Camera className="w-4 h-4" /><span>Solve with AI</span></>)}
                  </button>
                  {homeworkError && (
                    <div className="bg-destructive/20 border border-destructive/30 text-destructive text-xs rounded-lg p-3">{homeworkError}</div>
                  )}
                  <p className="text-[10px] text-muted-foreground">Images are sent to OpenRouter for AI processing only and are not stored. Max 6MB.</p>
                </div>

                <div className="bg-muted/20 border border-border rounded-xl p-4 min-h-[200px] max-h-[420px] overflow-y-auto">
                  {homeworkSolution ? (
                    <div className="prose prose-invert prose-sm max-w-none">
                      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                        {homeworkSolution}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground space-y-2">
                      <Upload className="w-10 h-10 opacity-50" /><p className="text-xs">Your step-by-step solution will appear here.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* CHAT TAB */}
          {activeTab === 'chat' && (
            <div className="bg-card border border-border rounded-2xl flex flex-col h-[600px] max-w-4xl mx-auto animate-fade-in">
              <div className="p-4 border-b border-border flex items-center space-x-3 bg-card/90 rounded-t-2xl">
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-xs">AI</div>
                <div className="flex-1"><h5 className="font-semibold text-foreground text-sm">Akshsam AI Personal Tutor</h5><p className="text-xs text-muted-foreground">Trained on Indian exam syllabi &amp; video transcripts</p></div>
                <button type="button" onClick={() => setVoiceMode(!voiceMode)} title={voiceMode ? 'Voice mode ON (click to mute)' : 'Voice mode OFF (click to enable)'}
                  className={cn('p-2 rounded-lg transition cursor-pointer border', voiceMode
                    ? 'bg-primary/10 text-primary border-primary/30 hover:bg-primary/20'
                    : 'bg-muted text-muted-foreground border-border hover:text-foreground')}>
                  {voiceMode ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {chatMessages.map((msg, idx) => (
                  <div key={idx} className={cn('flex items-start space-x-3', msg.role === 'user' ? 'flex-row-reverse space-x-reverse' : '')}>
                    <div className={cn('w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0', msg.role === 'user'
                      ? 'bg-primary text-primary-foreground' : 'bg-muted text-primary border border-border')}>
                      {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                    </div>
                    <div className={cn('max-w-[75%] p-4 rounded-2xl text-sm', msg.role === 'user'
                      ? 'bg-primary text-primary-foreground rounded-tr-none' : 'bg-muted/50 border border-border text-foreground rounded-tl-none')}>
                      <div className="prose prose-invert prose-sm max-w-none">
                        <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
                          {msg.content}
                        </ReactMarkdown>
                      </div>
                    </div>
                  </div>
                ))}
                {chatLoading && (
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-full bg-muted border border-border flex items-center justify-center text-primary"><Bot className="w-4 h-4" /></div>
                    <div className="bg-muted border border-border p-4 rounded-2xl rounded-tl-none text-muted-foreground text-xs flex items-center space-x-2">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" /><span>AI tutor is analyzing...</span>
                    </div>
                  </div>
                )}
              </div>

              <form onSubmit={handleSendMessage} className="p-4 border-t border-border flex gap-3 bg-card/90 rounded-b-2xl">
                <button type="button" onClick={startVoiceInput} title={isRecording ? 'Stop recording' : 'Voice input'}
                  className={cn('p-3 rounded-xl transition flex items-center justify-center cursor-pointer border', isRecording
                    ? 'bg-destructive text-white border-destructive animate-pulse' : 'bg-muted text-muted-foreground border-border hover:text-foreground hover:border-primary')}>
                  {isRecording ? <span className="w-3 h-3 bg-white rounded-full animate-pulse" /> : <Mic className="w-4 h-4" />}
                </button>
                <input type="text" value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(e as unknown as React.FormEvent); } }}
                  placeholder="Ask any doubt, numerical problem or concept clarification... (or tap the mic 🎤)"
                  className="flex-1 bg-muted border border-border rounded-xl px-4 py-3 text-foreground text-sm focus:outline-none focus:border-primary" />
                <button type="submit" disabled={chatLoading} className="bg-primary hover:bg-primary/80 text-primary-foreground px-6 py-3 rounded-xl font-semibold transition flex items-center justify-center cursor-pointer disabled:opacity-50">
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}

          {/* GOALS TAB */}
          {activeTab === 'goals' && (
            <GoalTracker
              goals={goals}
              currentStreak={currentStreak}
              totalStudyHours={totalStudyHours}
              onAddGoal={addGoal}
              onUpdateProgress={updateGoalProgress}
              onDeleteGoal={deleteGoal}
              onToggleComplete={toggleGoalComplete}
            />
          )}

          {/* TIMELINE TAB */}
          {activeTab === 'timeline' && (
            <StudyTimeline
              sessions={studySessions}
              milestones={milestones}
              onAddSession={addStudySession}
              onUpdateSession={updateStudySession}
              onDeleteSession={deleteStudySession}
              onAddMilestone={addMilestone}
              onUpdateMilestone={updateMilestone}
              onDeleteMilestone={deleteMilestone}
            />
          )}

          {/* TEXTBOOKS TAB */}
          {activeTab === 'textbooks' && (
            <div className="max-w-6xl mx-auto">
              <NCERTTextbooks
                compact={false}
                searchQuery={searchQuery}
                examType={examType}
              />
            </div>
          )}
        </div>
      </main>

      <footer className="border-t border-border bg-card/60 py-6 mt-12 text-center text-xs text-muted-foreground safe-area-inset-bottom">
        <p>Akshsam AI — Empowering Indian Students with AI-Driven Exam Preparation 🇮🇳</p>
      </footer>
    </div>
  );
}