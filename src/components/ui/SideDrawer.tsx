"use client";

import React, { useEffect, useRef } from 'react';
import { X, Home, Video, FileText, HelpCircle, MessageSquare, RotateCcw, LayoutGrid, BookOpen } from 'lucide-react';
import { cn } from '@/lib/utils';

export type TabId = 'overview' | 'videos' | 'notes' | 'questions' | 'homework' | 'chat' | 'flashcards' | 'textbooks';

interface SideDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: TabId;
  onTabSelect: (tab: TabId) => void;
}

const SIDE_DRAWER_TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: 'overview', label: 'Sources', icon: Home },
  { id: 'videos', label: 'Videos', icon: Video },
  { id: 'notes', label: 'Notes', icon: FileText },
  { id: 'questions', label: 'Questions', icon: HelpCircle },
  { id: 'homework', label: 'Homework', icon: LayoutGrid },
  { id: 'chat', label: 'AI Tutor', icon: MessageSquare },
  { id: 'flashcards', label: 'Flashcards', icon: RotateCcw },
  { id: 'textbooks', label: 'Textbooks', icon: BookOpen },
];

export function SideDrawer({ isOpen, onClose, activeTab, onTabSelect }: SideDrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const startX = useRef<number | null>(null);

  // Handle swipe to close
  const handleTouchStart = (e: React.TouchEvent) => {
    startX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (startX.current === null) return;
    const deltaX = e.touches[0].clientX - startX.current;
    // Swipe right to close (drawer opens from right)
    if (deltaX > 50) {
      onClose();
      startX.current = null;
    }
  };

  const handleTouchEnd = () => {
    startX.current = null;
  };

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  // Trap focus within drawer when open
  useEffect(() => {
    if (isOpen && panelRef.current) {
      panelRef.current.focus();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-40 animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Side Panel */}
      <div
        ref={panelRef}
        tabIndex={-1}
        className={cn(
          'fixed right-0 top-0 h-full w-[85%] max-w-[320px] bg-[#0B0E17] border-l border-[#1F273B] z-50 animate-slide-in-right flex flex-col',
          'md:hidden' // Only show on mobile
        )}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[#1F273B]">
          <h2 className="text-lg font-bold text-white">Navigation</h2>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-[#131826] border border-[#1F273B] flex items-center justify-center text-slate-300 hover:text-white hover:border-[#FF9500]/50 transition"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab List */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-2" role="navigation" aria-label="Main navigation">
          {SIDE_DRAWER_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  onTabSelect(tab.id);
                  onClose();
                }}
                className={cn(
                  'w-full flex items-center space-x-4 px-4 py-3.5 rounded-xl transition-all duration-200',
                  isActive
                    ? 'bg-gradient-to-r from-[#FF9500]/20 to-[#FF9500]/5 text-[#FF9500] border border-[#FF9500]/30 shadow-lg shadow-[#FF9500]/10'
                    : 'text-slate-400 hover:text-white hover:bg-[#131826] hover:border-[#1F273B] border border-transparent'
                )}
                role="tab"
                aria-selected={isActive}
                aria-controls={`panel-${tab.id}`}
              >
                <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center shrink-0', isActive ? 'bg-[#FF9500]/20' : 'bg-[#131826]')}>
                  <Icon className={cn('w-5 h-5', isActive ? 'text-[#FF9500]' : 'text-slate-400')} aria-hidden="true" />
                </div>
                <span className="font-medium text-base">{tab.label}</span>
                {isActive && (
                  <span className="ml-auto w-2 h-2 bg-[#FF9500] rounded-full" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-[#1F273B] bg-[#0B0E17]/80 backdrop-blur">
          <p className="text-xs text-slate-500 text-center">
            Akshsam AI • India Edition 🇮🇳
          </p>
        </div>
      </div>
    </>
  );
}