"use client";

import React, { useEffect, useRef } from 'react';
import { X, Home, Video, FileText, HelpCircle, MessageSquare, LayoutGrid, BookOpen, Target, Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';

export type TabId = 'overview' | 'videos' | 'notes' | 'questions' | 'homework' | 'chat' | 'goals' | 'textbooks' | 'timeline';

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
  { id: 'goals', label: 'Goals', icon: Target },
  { id: 'textbooks', label: 'Textbooks', icon: BookOpen },
  { id: 'timeline', label: 'Timeline', icon: Calendar },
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
          'fixed right-0 top-0 h-full w-[85%] max-w-[320px] bg-background border-l border-border z-50 animate-slide-in-right flex flex-col',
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
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-lg font-bold text-foreground">Navigation</h2>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/50 transition"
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
                    ? 'bg-gradient-to-r from-primary/20 to-primary/5 text-primary border border-primary/30 shadow-lg shadow-primary/10'
                    : 'text-muted-foreground hover:text-foreground hover:bg-card hover:border-border border border-transparent'
                )}
                role="tab"
                aria-selected={isActive}
                aria-controls={`panel-${tab.id}`}
              >
                <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center shrink-0', isActive ? 'bg-primary/20' : 'bg-card')}>
                  <Icon className={cn('w-5 h-5', isActive ? 'text-primary' : 'text-muted-foreground')} aria-hidden="true" />
                </div>
                <span className="font-medium text-base">{tab.label}</span>
                {isActive && (
                  <span className="ml-auto w-2 h-2 bg-primary rounded-full" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-border bg-background/80 backdrop-blur">
          <p className="text-xs text-muted-foreground text-center">
            Akshsam AI • India Edition 🇮🇳
          </p>
        </div>
      </div>
    </>
  );
}