"use client";

import React, { useState } from 'react';
import {
  Target, Plus, Trash2, CheckCircle, Circle,
  Clock, Flame, Award, ArrowUp, ArrowDown,
  Calendar, Sun, Moon, Star, Zap, Trophy
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Goal {
  id: string;
  title: string;
  description: string;
  targetHours: number;
  completedHours: number;
  category: 'daily' | 'weekly' | 'monthly';
  createdAt: Date;
  completed: boolean;
}

interface GoalTrackerProps {
  goals: Goal[];
  currentStreak: number;
  totalStudyHours: number;
  onAddGoal: (title: string, description: string, targetHours: number, category: 'daily' | 'weekly' | 'monthly') => void;
  onUpdateProgress: (goalId: string, hours: number) => void;
  onDeleteGoal: (goalId: string) => void;
  onToggleComplete: (goalId: string) => void;
}

const CATEGORY_CONFIG = {
  daily: { label: 'Daily', icon: Sun, color: 'bg-orange-500', borderColor: 'border-orange-500', textColor: 'text-orange-400' },
  weekly: { label: 'Weekly', icon: Calendar, color: 'bg-blue-500', borderColor: 'border-blue-500', textColor: 'text-blue-400' },
  monthly: { label: 'Monthly', icon: Moon, color: 'bg-purple-500', borderColor: 'border-purple-500', textColor: 'text-purple-400' },
};

export function GoalTracker({
  goals,
  currentStreak,
  totalStudyHours,
  onAddGoal,
  onUpdateProgress,
  onDeleteGoal,
  onToggleComplete
}: GoalTrackerProps) {
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalDescription, setNewGoalDescription] = useState('');
  const [newGoalTargetHours, setNewGoalTargetHours] = useState(1);
  const [newGoalCategory, setNewGoalCategory] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const dailyGoals = goals.filter(g => g.category === 'daily');
  const weeklyGoals = goals.filter(g => g.category === 'weekly');
  const monthlyGoals = goals.filter(g => g.category === 'monthly');

  const getCategoryStats = (categoryGoals: Goal[]) => {
    const completed = categoryGoals.filter(g => g.completed).length;
    const total = categoryGoals.length;
    const totalTarget = categoryGoals.reduce((sum, g) => sum + g.targetHours, 0);
    const totalCompleted = categoryGoals.reduce((sum, g) => sum + g.completedHours, 0);
    return { completed, total, totalTarget, totalCompleted };
  };

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoalTitle.trim()) return;
    onAddGoal(newGoalTitle.trim(), newGoalDescription.trim(), newGoalTargetHours, newGoalCategory);
    setShowAddGoal(false);
    setNewGoalTitle('');
    setNewGoalDescription('');
    setNewGoalTargetHours(1);
    setNewGoalCategory('daily');
  };

  const renderGoalsSection = (category: 'daily' | 'weekly' | 'monthly', categoryGoals: Goal[]) => {
    const config = CATEGORY_CONFIG[category];
    const stats = getCategoryStats(categoryGoals);
    const Icon = config.icon;

    if (categoryGoals.length === 0 && !showAddGoal) {
      return (
        <div className="bg-slate-900/40 border border-slate-800/60 rounded-2xl p-8 text-center">
          <div className={cn('w-12 h-12 rounded-xl mx-auto mb-3 flex items-center justify-center', config.color + '/20')}>
            <Icon className={cn('w-6 h-6', config.textColor)} />
          </div>
          <p className="text-slate-400 mb-4">No {config.label.toLowerCase()} goals yet.</p>
          <button
            onClick={() => { setNewGoalCategory(category); setShowAddGoal(true); }}
            className={cn('bg-slate-800/60 text-slate-300 hover:text-white hover:border-orange-500/50 border border-slate-700/60 px-6 py-2.5 rounded-lg text-sm font-medium transition flex items-center space-x-2 mx-auto')}
          >
            <Plus className="w-4 h-4" />
            <span>Add {config.label} Goal</span>
          </button>
        </div>
      );
    }

    return (
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', config.color + '/20')}>
              <Icon className={cn('w-5 h-5', config.textColor)} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white md:text-xl">{config.label} Goals</h3>
              <p className="text-xs text-slate-400">
                {stats.completed}/{stats.total} completed • {stats.totalCompleted}/{stats.totalTarget} hrs
              </p>
            </div>
          </div>
          <button
            onClick={() => { setNewGoalCategory(category); setShowAddGoal(true); }}
            className="bg-slate-800/60 text-slate-300 hover:text-white hover:border-orange-500/50 border border-slate-700/60 px-4 py-2 rounded-lg text-xs font-medium transition flex items-center space-x-1"
          >
            <Plus className="w-3 h-3" />
            <span>Add</span>
          </button>
        </div>

        {categoryGoals.map((goal) => (
          <div key={goal.id} className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden animate-fade-in-up">
            <div className="p-4 border-b border-slate-800 bg-slate-950/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center space-x-3 flex-1 min-w-0">
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0', config.color + '/20')}>
                  <Icon className={cn('w-5 h-5', config.textColor)} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center space-x-2">
                    <h4 className="font-semibold text-white truncate">{goal.title}</h4>
                    <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium border', config.borderColor + '/30', config.textColor)}>
                      {Math.round((goal.completedHours / goal.targetHours) * 100)}%
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 truncate">{goal.description || 'No description'}</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                {!goal.completed && (
                  <button
                    onClick={() => onUpdateProgress(goal.id, 0.5)}
                    className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 hover:text-white hover:border-orange-500/50 transition"
                    title="Add 30 min"
                  >
                    <Clock className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => onToggleComplete(goal.id)}
                  className={cn('w-8 h-8 rounded-xl flex items-center justify-center transition', goal.completed
                    ? 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white hover:border-orange-500/50'
                  )}
                >
                  {goal.completed ? <CheckCircle className="w-5 h-5 fill-current" /> : <Circle className="w-5 h-5" />}
                </button>
                <button
                  onClick={() => onDeleteGoal(goal.id)}
                  className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 hover:text-red-400 hover:border-red-500/50 transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-6 space-y-3">
              {/* Progress Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Progress</span>
                  <span className="font-medium text-white">
                    {goal.completedHours.toFixed(1)} / {goal.targetHours} hrs
                  </span>
                </div>
                <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={cn('h-full rounded-full transition-all duration-500', config.color)}
                    style={{ width: `${Math.min((goal.completedHours / goal.targetHours) * 100, 100)}%` }}
                  />
                </div>
              </div>

              {/* Quick Add Time Buttons */}
              {!goal.completed && (
                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    onClick={() => onUpdateProgress(goal.id, 0.25)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800/60 border border-slate-700/60 text-slate-300 hover:border-orange-500/50 hover:text-white text-xs font-medium transition"
                  >
                    +15 min
                  </button>
                  <button
                    onClick={() => onUpdateProgress(goal.id, 0.5)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800/60 border border-slate-700/60 text-slate-300 hover:border-orange-500/50 hover:text-white text-xs font-medium transition"
                  >
                    +30 min
                  </button>
                  <button
                    onClick={() => onUpdateProgress(goal.id, 1)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800/60 border border-slate-700/60 text-slate-300 hover:border-orange-500/50 hover:text-white text-xs font-medium transition"
                  >
                    +1 hr
                  </button>
                  <button
                    onClick={() => onUpdateProgress(goal.id, 2)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800/60 border border-slate-700/60 text-slate-300 hover:border-orange-500/50 hover:text-white text-xs font-medium transition"
                  >
                    +2 hrs
                  </button>
                </div>
              )}

              {goal.completed && (
                <div className="flex items-center justify-center space-x-2 text-emerald-400 pt-2">
                  <CheckCircle className="w-5 h-5 fill-current" />
                  <span className="font-medium">Goal Completed! 🎉</span>
                </div>
              )}
            </div>
          </div>
        ))}

        {categoryGoals.length === 0 && (
          <div className="bg-slate-900/40 border border-slate-800/60 rounded-2xl p-8 text-center">
            <div className={cn('w-12 h-12 rounded-xl mx-auto mb-3 flex items-center justify-center', config.color + '/20')}>
              <Icon className={cn('w-6 h-6', config.textColor)} />
            </div>
            <p className="text-slate-400 mb-4">No {config.label.toLowerCase()} goals yet.</p>
            <button
              onClick={() => { setNewGoalCategory(category); setShowAddGoal(true); }}
              className={cn('bg-slate-800/60 text-slate-300 hover:text-white hover:border-orange-500/50 border border-slate-700/60 px-6 py-2.5 rounded-lg text-sm font-medium transition flex items-center space-x-2 mx-auto')}
            >
              <Plus className="w-4 h-4" />
              <span>Add {config.label} Goal</span>
            </button>
          </div>
        )}
      </section>
    );
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fade-in">
      {/* Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-xl bg-orange-500/20 flex items-center justify-center">
              <Flame className="w-6 h-6 text-orange-400" />
            </div>
            <div>
              <p className="text-xs text-slate-400">Current Streak</p>
              <p className="text-2xl font-bold text-orange-400">{currentStreak} days</p>
            </div>
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center">
              <Clock className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <p className="text-xs text-slate-400">Total Study Time</p>
              <p className="text-2xl font-bold text-emerald-400">{totalStudyHours}h</p>
            </div>
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center">
              <Target className="w-6 h-6 text-blue-400" />
            </div>
            <div>
              <p className="text-xs text-slate-400">Active Goals</p>
              <p className="text-2xl font-bold text-blue-400">
                {goals.filter(g => !g.completed).length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Add Goal Modal */}
      {showAddGoal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in">
          <div className="bg-[#0B0E17] border border-[#1F273B] rounded-2xl w-full max-w-md animate-slide-up">
            <div className="p-4 border-b border-[#1F273B] flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Add New Goal</h3>
              <button
                onClick={() => setShowAddGoal(false)}
                className="w-8 h-8 rounded-xl bg-[#131826] border border-[#1F273B] flex items-center justify-center text-slate-300 hover:text-white hover:border-[#FF9500]/50 transition"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <form onSubmit={handleAddGoal} className="p-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-2">Goal Title</label>
                <input
                  type="text"
                  value={newGoalTitle}
                  onChange={e => setNewGoalTitle(e.target.value)}
                  placeholder="e.g. Complete Physics Chapter 1"
                  className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-orange-500"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-2">Description (Optional)</label>
                <textarea
                  value={newGoalDescription}
                  onChange={e => setNewGoalDescription(e.target.value)}
                  placeholder="What do you want to achieve?"
                  rows={3}
                  className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-orange-500 resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-2">Target Hours</label>
                  <input
                    type="number"
                    min="0.5"
                    max="50"
                    step="0.5"
                    value={newGoalTargetHours}
                    onChange={e => setNewGoalTargetHours(Number(e.target.value))}
                    className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-orange-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-2">Category</label>
                  <select
                    value={newGoalCategory}
                    onChange={e => setNewGoalCategory(e.target.value as 'daily' | 'weekly' | 'monthly')}
                    className="w-full bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-orange-500 appearance-none"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
              </div>
              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddGoal(false)}
                  className="flex-1 bg-slate-800/60 text-slate-300 hover:text-white hover:border-orange-500/50 border border-slate-700/60 py-3 rounded-xl font-medium transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-[#FF9500] to-[#FF6B00] text-white py-3 rounded-xl font-semibold transition hover:opacity-90"
                >
                  Add Goal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Goals Sections */}
      <div className="space-y-8">
        {renderGoalsSection('daily', dailyGoals)}
        {renderGoalsSection('weekly', weeklyGoals)}
        {renderGoalsSection('monthly', monthlyGoals)}
      </div>

      {goals.length === 0 && !showAddGoal && (
        <div className="bg-slate-900/40 border border-slate-800/60 rounded-2xl p-10 text-center">
          <Target className="w-16 h-16 text-slate-600 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">No Goals Yet</h3>
          <p className="text-slate-400 mb-6 max-w-md mx-auto">
            Set study goals to track your progress and build a consistent learning habit.
            Start with a daily goal and watch your streak grow!
          </p>
          <button
            onClick={() => setShowAddGoal(true)}
            className="bg-gradient-to-r from-[#FF9500] to-[#FF6B00] text-white px-8 py-3 rounded-xl font-semibold transition hover:opacity-90 flex items-center space-x-2 mx-auto"
          >
            <Plus className="w-5 h-5" />
            <span>Create Your First Goal</span>
          </button>
        </div>
      )}
    </div>
  );
}