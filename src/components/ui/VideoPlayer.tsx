"use client";

import React, { useEffect, useRef, useState } from 'react';
import { X, Maximize2, Minimize2, ExternalLink, Volume2, VolumeX, Settings, Play, Pause } from 'lucide-react';
import { VideoResult } from '@/app/page';
import { cn } from '@/lib/utils';

interface VideoPlayerProps {
  video: VideoResult | null;
  onClose: () => void;
  onMinimize: () => void;
  isMinimized: boolean;
  recentlyPlayed: VideoResult[];
  onSelectRecent: (video: VideoResult) => void;
  onClearRecent: () => void;
}

const ASPECT_RATIOS = {
  mobile: '9 / 19.5',  // Tall mobile aspect (9:19.5 ≈ 0.46)
  desktop: '16 / 9',   // Standard widescreen
};

export function VideoPlayer({
  video,
  onClose,
  onMinimize,
  isMinimized,
  recentlyPlayed,
  onSelectRecent,
  onClearRecent,
}: VideoPlayerProps) {
  const playerRef = useRef<HTMLDivElement>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [showRecent, setShowRecent] = useState(false);
  const [quality, setQuality] = useState<'auto' | '720' | '480' | '360'>('auto');

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showRecent) setShowRecent(false);
        else onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose, showRecent]);

  // Handle click outside recent videos dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (playerRef.current && !playerRef.current.contains(e.target as Node)) {
        setShowRecent(false);
      }
    };
    if (showRecent) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showRecent]);

  if (!video) return null;

  const embedUrl = `${video.embedUrl}&autoplay=1${isMuted ? '&mute=1' : ''}`;

  const minimizedPlayer = (
    <div
      ref={playerRef}
      className={cn(
        'fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-80 z-50 bg-[#0B0E17] border border-[#1F273B] rounded-2xl shadow-2xl overflow-hidden animate-slide-in-up',
        'transition-all duration-300'
      )}
      role="dialog"
      aria-label="Video player minimized"
    >
      <div className="flex items-center gap-3 p-3">
        {/* Thumbnail */}
        <div className="relative w-24 h-13.5 md:w-28 md:h-15.75 flex-shrink-0 rounded-lg overflow-hidden">
          <img
            src={video.thumbnail}
            alt=""
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <Play className="w-6 h-6 text-white/90" />
          </div>
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-white truncate">{video.title}</p>
          <p className="text-xs text-slate-400 truncate">{video.channelTitle}</p>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsMuted(!isMuted)}
            className="p-2 rounded-lg bg-slate-800/50 text-slate-300 hover:text-white hover:bg-slate-700 transition"
            aria-label={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            onClick={onMinimize}
            className="p-2 rounded-lg bg-slate-800/50 text-slate-300 hover:text-white hover:bg-slate-700 transition"
            aria-label="Maximize player"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800/50 text-slate-300 hover:text-red-400 hover:bg-slate-700 transition"
            aria-label="Close player"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Recent videos dropdown when minimized */}
      {showRecent && recentlyPlayed.length > 0 && (
        <div className="border-t border-[#1F273B] max-h-64 overflow-y-auto">
          <div className="flex items-center justify-between px-3 py-2 border-b border-[#1F273B]">
            <span className="text-xs font-medium text-slate-300">Continue Watching</span>
            {recentlyPlayed.length > 1 && (
              <button
                onClick={onClearRecent}
                className="text-xs text-slate-400 hover:text-white"
              >
                Clear all
              </button>
            )}
          </div>
          {recentlyPlayed.map((v, i) => (
            <button
              key={v.id}
              onClick={() => onSelectRecent(v)}
              className="w-full flex items-center gap-3 px-3 py-2 hover:bg-slate-800/50 transition text-left"
            >
              <img src={v.thumbnail} alt="" className="w-16 h-9 rounded object-cover" />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white truncate">{v.title}</p>
                <p className="text-xs text-slate-400 truncate">{v.channelTitle}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  const fullPlayer = (
    <div
      ref={playerRef}
      className={cn(
        'fixed inset-0 z-50 bg-black animate-fade-in flex flex-col',
        'md:inset-auto md:right-0 md:top-0 md:h-full md:w-[420px] md:max-w-[90vw] md:rounded-none md:border-l md:border-[#1F273B]'
      )}
      role="dialog"
      aria-label="Video player"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-3 md:p-4 bg-black/90 backdrop-blur border-b border-[#1F273B]">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onMinimize}
            className="p-2 rounded-lg bg-slate-800/50 text-slate-300 hover:text-white hover:bg-slate-700 transition shrink-0"
            aria-label="Minimize player"
          >
            <Minimize2 className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <p className="text-sm md:text-base font-semibold text-white truncate">{video.title}</p>
            <p className="text-xs text-slate-400 truncate">{video.channelTitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowRecent(!showRecent)}
            className="p-2 rounded-lg bg-slate-800/50 text-slate-300 hover:text-white hover:bg-slate-700 transition"
            aria-label="Recent videos"
            aria-expanded={showRecent}
          >
            <Play className="w-4 h-4" />
          </button>
          <a
            href={video.url}
            target="_blank"
            rel="noreferrer"
            className="p-2 rounded-lg bg-slate-800/50 text-slate-300 hover:text-white hover:bg-slate-700 transition"
            aria-label="Watch on YouTube"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800/50 text-slate-300 hover:text-red-400 hover:bg-slate-700 transition"
            aria-label="Close player"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Video iframe */}
      <div className="flex-1 relative bg-black">
        <div
          className="w-full h-full"
          style={{
            aspectRatio: typeof window !== 'undefined' && window.innerWidth < 768 ? ASPECT_RATIOS.mobile : ASPECT_RATIOS.desktop,
          }}
        >
          <iframe
            src={embedUrl}
            title={video.title}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            frameBorder="0"
          />
        </div>
      </div>

      {/* Recent videos dropdown */}
      {showRecent && recentlyPlayed.length > 0 && (
        <div className="border-t border-[#1F273B] bg-[#0B0E17] max-h-[300px] overflow-y-auto">
          <div className="flex items-center justify-between px-3 py-2 border-b border-[#1F273B] sticky top-0 bg-[#0B0E17] z-10">
            <span className="text-xs font-medium text-slate-300">Continue Watching</span>
            {recentlyPlayed.length > 1 && (
              <button
                onClick={onClearRecent}
                className="text-xs text-slate-400 hover:text-white"
              >
                Clear all
              </button>
            )}
          </div>
          {recentlyPlayed.map((v, i) => (
            <button
              key={v.id}
              onClick={() => onSelectRecent(v)}
              className="w-full flex items-center gap-3 px-3 py-2 hover:bg-slate-800/50 transition text-left border-b border-[#1F273B]/50"
            >
              <img src={v.thumbnail} alt="" className="w-16 h-9 rounded object-cover flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white truncate">{v.title}</p>
                <p className="text-xs text-slate-400 truncate">{v.channelTitle}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return isMinimized ? minimizedPlayer : fullPlayer;
}