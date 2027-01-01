"use client";

import React from 'react';
import { ChevronRight, ChevronDown, Share2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MindMapNode {
  id: string;
  label: string;
  children: MindMapNode[];
}

interface MindMapTreeProps {
  root: MindMapNode;
  className?: string;
}

function MindMapNodeComponent({ node, depth = 0 }: { node: MindMapNode; depth: number }) {
  const [expanded, setExpanded] = React.useState(depth < 2); // Auto-expand first 2 levels
  const hasChildren = node.children && node.children.length > 0;

  const indentSize = depth === 0 ? 0 : depth * 1.5;
  const connectorColor = depth === 0 ? 'text-orange-500' : depth === 1 ? 'text-teal-500' : 'text-slate-500';
  const labelColor = depth === 0 ? 'text-white' : depth === 1 ? 'text-slate-200' : 'text-slate-300';
  const labelSize = depth === 0 ? 'text-lg' : depth === 1 ? 'text-base' : 'text-sm';

  return (
    <div className="flex flex-col" style={{ marginLeft: `${indentSize}rem` }}>
      {/* Node */}
      <div className="flex items-center gap-2 group">
        {hasChildren && (
          <button
            onClick={() => setExpanded(!expanded)}
            className={cn(
              'p-1 rounded transition-colors flex-shrink-0',
              'hover:bg-slate-800/50',
              expanded ? 'rotate-90' : ''
            )}
            aria-label={expanded ? 'Collapse' : 'Expand'}
            aria-expanded={expanded}
          >
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </button>
        )}
        {!hasChildren && <div className="w-6 flex-shrink-0" />}

        {/* Connector line for child nodes */}
        {depth > 0 && (
          <div className={cn('w-1 flex-shrink-0', connectorColor)}>
            <div className="h-full w-0.5 bg-current rounded" />
          </div>
        )}

        {/* Node content */}
        <div className={cn(
          'flex-1 min-w-0 py-1.5 px-2 rounded-lg transition-colors',
          depth === 0 ? 'bg-orange-500/10 border border-orange-500/20' :
          depth === 1 ? 'bg-teal-500/10 border border-teal-500/20' :
          'bg-slate-800/50 border border-slate-700/50 hover:border-orange-500/30'
        )}>
          <div className="flex items-center gap-2">
            {depth === 0 && <Share2 className="w-4 h-4 text-orange-500 flex-shrink-0" />}
            {depth === 1 && <div className="w-2 h-2 rounded-full bg-teal-500 flex-shrink-0 mt-1" />}
            {depth >= 2 && <div className="w-1.5 h-1.5 rounded-full bg-slate-500 flex-shrink-0 mt-1.5" />}
            <span className={cn('font-medium truncate', labelColor, labelSize)}>
              {node.label}
            </span>
          </div>
        </div>
      </div>

      {/* Children */}
      {expanded && hasChildren && (
        <div className="mt-2 space-y-2 border-l border-slate-800/50 pl-2">
          {node.children.map((child) => (
            <MindMapNodeComponent key={child.id} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function MindMapTree({ root, className }: MindMapTreeProps) {
  return (
    <div className={cn('space-y-3', className)}>
      <MindMapNodeComponent node={root} depth={0} />
    </div>
  );
}