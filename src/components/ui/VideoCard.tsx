"use client";

import React from 'react';
import { Play, ExternalLink, Clock, Eye, Sparkles } from 'lucide-react';
import { VideoResult } from '@/app/page';
import { cn, formatViews } from '@/lib/utils';

interface VideoCardProps {
  vid: VideoResult;
  isRecommended?: boolean;
  onPlay: (video: VideoResult) => void;
}

export function VideoCard({ vid, isRecommended = false, onPlay }: VideoCardProps) {
  const aspectRatio = '16 / 9';

  return (
    <div
      className={cn(
        'group flex-shrink-0 bg-[#0B0E17] border border-[#1F273B] rounded-2xl overflow-hidden transition-all duration-300',
        'hover:border-orange-500/30 hover:shadow-lg hover:shadow-orange-500/10',
        'w-[280px] md:w-[320px]'
      )}
      onClick={() => onPlay(vid)}
    >
      {/* Recommended badge */}
      {isRecommended && (
        <div className="absolute top-2 right-2 z-10">
          <span className="bg-emerald-500 text-white text-xs px-2 py-0.5 rounded font-medium flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            Recommended
          </span>
        </div>
      )}

      {/* Thumbnail */}
      <div className="relative aspect-video overflow-hidden">
        <img
          src={vid.thumbnail}
          alt=""
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        {/* Duration badge */}
        {vid.duration && (
          <span className="absolute bottom-1.5 right-1.5 bg-black/90 text-white text-[10px] px-1.5 py-0.5 rounded font-mono">
            {vid.duration}
          </span>
        )}
        {/* Play overlay */}
        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="w-14 h-14 rounded-full bg-white/90 backdrop-blur flex items-center justify-center text-black shadow-xl transform group-hover:scale-110 transition-transform">
            <Play className="w-6 h-6 ml-1" />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-3 space-y-2">
        {/* Channel & Title */}
        <div className="space-y-1">
          <p className="text-xs text-orange-400 font-medium truncate">{vid.channelTitle}</p>
          <h4 className="font-semibold text-white text-sm line-clamp-2 group-hover:text-orange-300 transition-colors">
            {vid.title}
          </h4>
        </div>

        {/* Meta */}
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span className="flex items-center gap-1">
            <Eye className="w-3 h-3" />
            {formatViews(vid.views)}
          </span>
          <span className="text-emerald-400 font-medium flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            {vid.relevanceScore}%
          </span>
        </div>

        {/* Watch in-page hint */}
        <div className="pt-1 border-t border-[#1F273B] flex items-center justify-center gap-1 text-xs text-orange-400/70">
          <Play className="w-3 h-3" />
          <span>Tap to watch in-page</span>
        </div>
      </div>
    </div>
  );
}