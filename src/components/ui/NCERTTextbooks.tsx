"use client";

import React, { useState, useEffect } from 'react';
import { BookOpen, ChevronDown, ChevronRight, Download, ExternalLink, Search, Loader2, Filter, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface NCERTTextbook {
  class: string;
  subject: string;
  chapter: string;
  chapterNumber: number;
  pdfUrl: string;
  title: string;
}

interface NCERTTextbooksProps {
  searchQuery?: string;
  examType?: string;
  compact?: boolean;
  isFullScreen?: boolean;
  onClose?: () => void;
}

const CLASSES = ['6', '7', '8', '9', '10', '11', '12'];
const SUBJECTS = {
  '6': ['Science', 'Mathematics', 'Social Science', 'English', 'Hindi', 'Sanskrit'],
  '7': ['Science', 'Mathematics', 'Social Science', 'English', 'Hindi', 'Sanskrit'],
  '8': ['Science', 'Mathematics', 'Social Science', 'English', 'Hindi', 'Sanskrit'],
  '9': ['Science', 'Mathematics', 'Social Science', 'English', 'Hindi', 'Sanskrit'],
  '10': ['Science', 'Mathematics', 'Social Science', 'English', 'Hindi', 'Sanskrit'],
  '11': ['Physics', 'Chemistry', 'Mathematics', 'Biology', 'English', 'Hindi', 'Accountancy', 'Business Studies', 'Economics', 'History', 'Geography', 'Political Science', 'Psychology', 'Sociology'],
  '12': ['Physics', 'Chemistry', 'Mathematics', 'Biology', 'English', 'Hindi', 'Accountancy', 'Business Studies', 'Economics', 'History', 'Geography', 'Political Science', 'Psychology', 'Sociology'],
};

const SUBJECT_CODES: Record<string, Record<string, string>> = {
  '11': {
    'Physics': 'leph', 'Chemistry': 'lech', 'Mathematics': 'lemh', 'Biology': 'lebo',
    'English': 'lenh', 'Hindi': 'lehh', 'Accountancy': 'leac', 'Business Studies': 'lebs',
    'Economics': 'leec', 'History': 'lehi', 'Geography': 'lego', 'Political Science': 'lepo',
    'Psychology': 'lepy', 'Sociology': 'leso',
  },
  '12': {
    'Physics': 'leph', 'Chemistry': 'lech', 'Mathematics': 'lemh', 'Biology': 'lebo',
    'English': 'lenh', 'Hindi': 'lehh', 'Accountancy': 'leac', 'Business Studies': 'lebs',
    'Economics': 'leec', 'History': 'lehi', 'Geography': 'lego', 'Political Science': 'lepo',
    'Psychology': 'lepy', 'Sociology': 'leso',
  },
  '9': { 'Science': 'iesc', 'Mathematics': 'iemh', 'Social Science': 'iess', 'English': 'ienh', 'Hindi': 'iehh', 'Sanskrit': 'iesa' },
  '10': { 'Science': 'iesc', 'Mathematics': 'iemh', 'Social Science': 'iess', 'English': 'ienh', 'Hindi': 'iehh', 'Sanskrit': 'iesa' },
  '6': { 'Science': 'iesc', 'Mathematics': 'iemh', 'Social Science': 'iess', 'English': 'ienh', 'Hindi': 'iehh', 'Sanskrit': 'iesa' },
  '7': { 'Science': 'iesc', 'Mathematics': 'iemh', 'Social Science': 'iess', 'English': 'ienh', 'Hindi': 'iehh', 'Sanskrit': 'iesa' },
  '8': { 'Science': 'iesc', 'Mathematics': 'iemh', 'Social Science': 'iess', 'English': 'ienh', 'Hindi': 'iehh', 'Sanskrit': 'iesa' },
};

const CHAPTER_COUNTS: Record<string, Record<string, number>> = {
  '11': { 'Physics': 15, 'Chemistry': 16, 'Mathematics': 16, 'Biology': 22, 'English': 8, 'Hindi': 20, 'Accountancy': 11, 'Business Studies': 12, 'Economics': 12, 'History': 12, 'Geography': 10, 'Political Science': 10, 'Psychology': 9, 'Sociology': 8 },
  '12': { 'Physics': 15, 'Chemistry': 16, 'Mathematics': 13, 'Biology': 16, 'English': 8, 'Hindi': 20, 'Accountancy': 12, 'Business Studies': 13, 'Economics': 12, 'History': 15, 'Geography': 10, 'Political Science': 10, 'Psychology': 9, 'Sociology': 8 },
  '9': { 'Science': 15, 'Mathematics': 15, 'Social Science': 20, 'English': 11, 'Hindi': 17, 'Sanskrit': 15 },
  '10': { 'Science': 16, 'Mathematics': 14, 'Social Science': 25, 'English': 11, 'Hindi': 17, 'Sanskrit': 15 },
  '6': { 'Science': 16, 'Mathematics': 14, 'Social Science': 29, 'English': 10, 'Hindi': 18, 'Sanskrit': 15 },
  '7': { 'Science': 18, 'Mathematics': 15, 'Social Science': 30, 'English': 10, 'Hindi': 18, 'Sanskrit': 15 },
  '8': { 'Science': 18, 'Mathematics': 16, 'Social Science': 27, 'English': 10, 'Hindi': 18, 'Sanskrit': 15 },
};

function buildPdfUrl(classNum: string, subject: string, chapter: number): string {
  const subjectCode = SUBJECT_CODES[classNum]?.[subject];
  if (!subjectCode) return '';

  const chapterStr = chapter.toString().padStart(2, '0');
  // NCERT official PDF URL pattern
  return `https://ncert.nic.in/textbook/pdf/${subjectCode}${chapterStr}.pdf`;
}

function getChapterTitle(classNum: string, subject: string, chapter: number): string {
  // Generic chapter titles - in a real app, these would come from NCERT API
  const titles: Record<string, Record<string, string[]>> = {
    '11': {
      'Physics': [
        'Physical World', 'Units and Measurements', 'Motion in a Straight Line',
        'Motion in a Plane', 'Laws of Motion', 'Work, Energy and Power',
        'System of Particles and Rotational Motion', 'Gravitation',
        'Mechanical Properties of Solids', 'Mechanical Properties of Fluids',
        'Thermal Properties of Matter', 'Thermodynamics', 'Kinetic Theory',
        'Oscillations', 'Waves'
      ],
      'Chemistry': [
        'Some Basic Concepts of Chemistry', 'Structure of Atom', 'Classification of Elements and Periodicity',
        'Chemical Bonding and Molecular Structure', 'States of Matter', 'Thermodynamics',
        'Equilibrium', 'Redox Reactions', 'Hydrogen', 'The s-Block Elements',
        'The p-Block Elements', 'Organic Chemistry - Some Basic Principles',
        'Hydrocarbons', 'Environmental Chemistry'
      ],
      'Mathematics': [
        'Sets', 'Relations and Functions', 'Trigonometric Functions',
        'Principle of Mathematical Induction', 'Complex Numbers and Quadratic Equations',
        'Linear Inequalities', 'Permutations and Combinations', 'Binomial Theorem',
        'Sequences and Series', 'Straight Lines', 'Conic Sections',
        'Introduction to Three Dimensional Geometry', 'Limits and Derivatives',
        'Mathematical Reasoning', 'Statistics', 'Probability'
      ],
    },
    '12': {
      'Physics': [
        'Electric Charges and Fields', 'Electrostatic Potential and Capacitance',
        'Current Electricity', 'Moving Charges and Magnetism', 'Magnetism and Matter',
        'Electromagnetic Induction', 'Alternating Current', 'Electromagnetic Waves',
        'Ray Optics and Optical Instruments', 'Wave Optics',
        'Dual Nature of Radiation and Matter', 'Atoms', 'Nuclei',
        'Semiconductor Electronics', 'Communication Systems'
      ],
      'Chemistry': [
        'The Solid State', 'Solutions', 'Electrochemistry', 'Chemical Kinetics',
        'Surface Chemistry', 'General Principles and Processes of Isolation of Elements',
        'The p-Block Elements', 'The d- and f-Block Elements',
        'Coordination Compounds', 'Haloalkanes and Haloarenes',
        'Alcohols, Phenols and Ethers', 'Aldehydes, Ketones and Carboxylic Acids',
        'Amines', 'Biomolecules', 'Polymers', 'Chemistry in Everyday Life'
      ],
      'Mathematics': [
        'Relations and Functions', 'Inverse Trigonometric Functions', 'Matrices',
        'Determinants', 'Continuity and Differentiability', 'Application of Derivatives',
        'Integrals', 'Application of Integrals', 'Differential Equations',
        'Vector Algebra', 'Three Dimensional Geometry', 'Linear Programming',
        'Probability'
      ],
    },
  };

  return titles[classNum]?.[subject]?.[chapter - 1] || `Chapter ${chapter}`;
}

export function NCERTTextbooks({ searchQuery, isFullScreen = false, onClose }: NCERTTextbooksProps) {
  const [selectedClass, setSelectedClass] = useState<string>('12');
  const [selectedSubject, setSelectedSubject] = useState<string>('Physics');
  const [chapters, setChapters] = useState<NCERTTextbook[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedChapters, setExpandedChapters] = useState<Set<number>>(new Set());

  // Update chapters when class/subject changes
  useEffect(() => {
    const subjectList = SUBJECTS[selectedClass as keyof typeof SUBJECTS] || [];
    if (subjectList.length > 0 && !subjectList.includes(selectedSubject)) {
      setSelectedSubject(subjectList[0]);
    }
  }, [selectedClass]);

  useEffect(() => {
    const count = CHAPTER_COUNTS[selectedClass]?.[selectedSubject] || 0;
    const newChapters: NCERTTextbook[] = [];

    for (let i = 1; i <= count; i++) {
      newChapters.push({
        class: selectedClass,
        subject: selectedSubject,
        chapter: `Chapter ${i}`,
        chapterNumber: i,
        pdfUrl: buildPdfUrl(selectedClass, selectedSubject, i),
        title: getChapterTitle(selectedClass, selectedSubject, i),
      });
    }
    setChapters(newChapters);
  }, [selectedClass, selectedSubject]);

  const filteredChapters = chapters.filter(chapter =>
    chapter.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    chapter.chapter.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleChapter = (chapterNum: number) => {
    setExpandedChapters(prev => {
      const next = new Set(prev);
      if (next.has(chapterNum)) next.delete(chapterNum);
      else next.add(chapterNum);
      return next;
    });
  };

  const handleDownload = async (pdfUrl: string, title: string) => {
    try {
      const response = await fetch(pdfUrl);
      if (!response.ok) throw new Error('Failed to fetch PDF');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${title}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (e) {
      // Fallback: open in new tab
      window.open(pdfUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleView = (pdfUrl: string) => {
    window.open(pdfUrl, '_blank', 'noopener,noreferrer');
  };

  if (isFullScreen) {
    return (
      <div className="flex flex-col h-full bg-[#0B0E17]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[#1F273B] bg-[#0B0E17]/95 backdrop-blur sticky top-0 z-10">
          <div className="flex items-center gap-3">
            {onClose && (
              <button
                onClick={onClose}
                className="w-10 h-10 rounded-xl bg-[#131826] border border-[#1F273B] flex items-center justify-center text-slate-300 hover:text-white hover:border-[#FF9500]/50 transition"
                aria-label="Close textbooks"
              >
                <X className="w-5 h-5" />
              </button>
            )}
            <div className="w-10 h-10 rounded-xl bg-orange-500/20 flex items-center justify-center text-orange-500">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">NCERT Textbooks</h2>
              <p className="text-xs text-slate-400">Official PDF chapters for Classes 6-12</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* Class & Subject Selectors */}
          <div className="bg-[#131826] border border-[#1F273B] rounded-2xl p-4 space-y-4">
            <div>
              <label className="text-xs font-medium text-slate-400 uppercase tracking-wider block mb-2">Class</label>
              <div className="flex flex-wrap gap-2">
                {CLASSES.map(cls => (
                  <button
                    key={cls}
                    onClick={() => { setSelectedClass(cls); setSearchTerm(''); }}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-sm font-medium transition',
                      selectedClass === cls
                        ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                        : 'bg-slate-800/50 text-slate-300 hover:bg-slate-700 hover:text-white border border-transparent'
                    )}
                  >
                    Class {cls}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-400 uppercase tracking-wider block mb-2">Subject</label>
              <div className="flex flex-wrap gap-2">
                {(SUBJECTS[selectedClass as keyof typeof SUBJECTS] || []).map(subj => (
                  <button
                    key={subj}
                    onClick={() => { setSelectedSubject(subj); setSearchTerm(''); }}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-sm font-medium transition',
                      selectedSubject === subj
                        ? 'bg-teal-500/20 text-teal-400 border border-teal-500/30'
                        : 'bg-slate-800/50 text-slate-300 hover:bg-slate-700 hover:text-white border border-transparent'
                    )}
                  >
                    {subj}
                  </button>
                ))}
              </div>
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Search chapters..."
                className="w-full pl-10 pr-4 py-2 bg-slate-800/50 border border-[#1F273B] rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-orange-500/50 focus:bg-slate-800"
              />
            </div>
          </div>

          {/* Chapters List */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-orange-500" />
              {selectedSubject} - Class {selectedClass} ({filteredChapters.length} chapters)
            </h3>

            {filteredChapters.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <Search className="w-12 h-12 mx-auto mb-3 text-slate-600" />
                <p>No chapters match your search</p>
              </div>
            ) : (
              filteredChapters.map(chapter => (
                <div
                  key={chapter.chapterNumber}
                  className="bg-[#131826] border border-[#1F273B] rounded-xl overflow-hidden transition-all"
                >
                  <button
                    onClick={() => toggleChapter(chapter.chapterNumber)}
                    className="w-full flex items-center justify-between p-4 hover:bg-slate-800/50 transition text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-10 h-10 rounded-lg bg-orange-500/15 flex items-center justify-center text-orange-500 shrink-0">
                        <span className="text-sm font-bold">{chapter.chapterNumber}</span>
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-white truncate">{chapter.title}</p>
                        <p className="text-xs text-slate-400">{chapter.chapter}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {expandedChapters.has(chapter.chapterNumber) ? (
                        <ChevronDown className="w-5 h-5 text-slate-400" />
                      ) : (
                        <ChevronRight className="w-5 h-5 text-slate-400" />
                      )}
                    </div>
                  </button>

                  {expandedChapters.has(chapter.chapterNumber) && (
                    <div className="px-4 pb-4 border-t border-[#1F273B]/50 bg-slate-950/50 animate-slide-in-up">
                      <div className="flex flex-wrap gap-2 pt-3">
                        <button
                          onClick={() => handleView(chapter.pdfUrl)}
                          className="flex items-center gap-2 px-3 py-2 bg-teal-500/20 text-teal-400 border border-teal-500/30 rounded-lg text-sm font-medium hover:bg-teal-500/30 transition"
                        >
                          <ExternalLink className="w-4 h-4" />
                          <span>View PDF</span>
                        </button>
                        <button
                          onClick={() => handleDownload(chapter.pdfUrl, `${selectedSubject}_Class${selectedClass}_Ch${chapter.chapterNumber}`)}
                          className="flex items-center gap-2 px-3 py-2 bg-orange-500/20 text-orange-400 border border-orange-500/30 rounded-lg text-sm font-medium hover:bg-orange-500/30 transition"
                        >
                          <Download className="w-4 h-4" />
                          <span>Download</span>
                        </button>
                        <a
                          href={chapter.pdfUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-2 px-3 py-2 bg-slate-800/50 text-slate-300 border border-slate-700 rounded-lg text-sm font-medium hover:bg-slate-700 hover:text-white transition"
                        >
                          <ExternalLink className="w-4 h-4" />
                          <span>Open on NCERT</span>
                        </a>
                      </div>
                      <p className="text-xs text-slate-500 mt-3 text-center">
                        Official NCERT textbook PDF • {chapter.pdfUrl}
                      </p>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  // Compact version for Notes tab
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
      <div className="p-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-orange-500" />
          <h4 className="font-semibold text-white">NCERT Textbooks (Official PDFs)</h4>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={selectedClass}
            onChange={e => setSelectedClass(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-orange-500"
          >
            {CLASSES.map(cls => <option key={cls} value={cls}>Class {cls}</option>)}
          </select>
          <select
            value={selectedSubject}
            onChange={e => setSelectedSubject(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-teal-500"
          >
            {(SUBJECTS[selectedClass as keyof typeof SUBJECTS] || []).map(subj => <option key={subj} value={subj}>{subj}</option>)}
          </select>
        </div>
      </div>

      <div className="p-4 space-y-2 max-h-96 overflow-y-auto">
        {filteredChapters.slice(0, 10).map(chapter => (
          <div
            key={chapter.chapterNumber}
            className="flex items-center justify-between p-3 bg-slate-950/50 border border-slate-800/50 rounded-xl hover:border-orange-500/30 transition group"
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-8 h-8 rounded-lg bg-orange-500/15 flex items-center justify-center text-orange-500 shrink-0 text-xs font-bold">
                {chapter.chapterNumber}
              </div>
              <div className="min-w-0">
                <p className="font-medium text-white text-sm truncate">{chapter.title}</p>
                <p className="text-xs text-slate-400">{chapter.chapter}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <a
                href={chapter.pdfUrl}
                target="_blank"
                rel="noreferrer"
                className="p-2 rounded-lg bg-teal-500/20 text-teal-400 hover:bg-teal-500/30 transition"
                title="View PDF"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
              <button
                onClick={() => handleDownload(chapter.pdfUrl, `${selectedSubject}_Class${selectedClass}_Ch${chapter.chapterNumber}`)}
                className="p-2 rounded-lg bg-orange-500/20 text-orange-400 hover:bg-orange-500/30 transition"
                title="Download PDF"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
        {filteredChapters.length > 10 && (
          <div className="text-center pt-2">
            <button className="text-sm text-orange-400 hover:text-orange-300 font-medium flex items-center gap-1 mx-auto">
              <BookOpen className="w-4 h-4" />
              View all {filteredChapters.length} chapters in Textbooks tab
            </button>
          </div>
        )}
      </div>
    </div>
  );
}