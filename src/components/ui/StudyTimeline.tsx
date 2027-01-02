"use client";

import React, { useState, useEffect } from 'react';
import {
  Calendar, Clock, CheckCircle, Circle, Plus, Trash2,
  ChevronLeft, ChevronRight, Star, Flag, Target,
  ArrowUp, ArrowDown, Activity, Moon, Sun,
  BookOpen, RotateCcw, GraduationCap, Award
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface StudySession {
  id: string;
  date: string;
  subject: string;
  topic: string;
  plannedHours: number;
  actualHours: number;
  completed: boolean;
  type: 'study' | 'review' | 'practice' | 'mock-test';
}

interface Milestone {
  id: string;
  title: string;
  description: string;
  targetDate: string;
  completed: boolean;
  completedDate?: string;
  type: 'exam' | 'chapter' | 'mock-test' | 'goal';
}

interface StudyTimelineProps {
  sessions: StudySession[];
  milestones: Milestone[];
  onAddSession: (session: Omit<StudySession, 'id'>) => void;
  onUpdateSession: (id: string, updates: Partial<StudySession>) => void;
  onDeleteSession: (id: string) => void;
  onAddMilestone: (milestone: Omit<Milestone, 'id'>) => void;
  onUpdateMilestone: (id: string, updates: Partial<Milestone>) => void;
  onDeleteMilestone: (id: string) => void;
}

const SUBJECT_COLORS: Record<string, string> = {
  physics: 'bg-primary',
  chemistry: 'bg-emerald-500',
  mathematics: 'bg-accent',
  biology: 'bg-destructive',
  history: 'bg-accent',
  geography: 'bg-primary',
  polity: 'bg-primary',
  economics: 'bg-accent',
  english: 'bg-accent',
  general: 'bg-muted',
};

const TYPE_CONFIG = {
  study: { label: 'Study', icon: BookOpen, color: 'bg-primary' },
  review: { label: 'Review', icon: RotateCcw, color: 'bg-emerald-500' },
  practice: { label: 'Practice', icon: Target, color: 'bg-accent' },
  'mock-test': { label: 'Mock Test', icon: Award, color: 'bg-accent' },
};

const MILESTONE_CONFIG = {
  exam: { label: 'Exam', icon: GraduationCap, color: 'bg-destructive' },
  chapter: { label: 'Chapter', icon: BookOpen, color: 'bg-primary' },
  'mock-test': { label: 'Mock Test', icon: Award, color: 'bg-accent' },
  goal: { label: 'Goal', icon: Flag, color: 'bg-accent' },
};

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function StudyTimeline({
  sessions,
  milestones,
  onAddSession,
  onUpdateSession,
  onDeleteSession,
  onAddMilestone,
  onUpdateMilestone,
  onDeleteMilestone,
}: StudyTimelineProps) {
  const [currentWeek, setCurrentWeek] = useState<Date>(new Date());
  const [showAddSession, setShowAddSession] = useState(false);
  const [showAddMilestone, setShowAddMilestone] = useState(false);
  const [viewMode, setViewMode] = useState<'week' | 'timeline'>('week');

  const [newSession, setNewSession] = useState({
    date: new Date().toISOString().split('T')[0],
    subject: 'physics',
    topic: '',
    plannedHours: 2,
    actualHours: 0,
    type: 'study' as const,
  });

  const [newMilestone, setNewMilestone] = useState({
    title: '',
    description: '',
    targetDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    type: 'chapter' as const,
  });

  // Get start of week (Monday)
  const getWeekStart = (date: Date): Date => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday as first day
    d.setDate(diff);
    d.setHours(0, 0, 0, 0);
    return d;
  };

  const weekStart = getWeekStart(currentWeek);
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d;
  });

  const getSessionsForDay = (date: Date): StudySession[] => {
    const dateStr = date.toISOString().split('T')[0];
    return sessions.filter(s => s.date === dateStr).sort((a, b) =>
      a.plannedHours - b.plannedHours
    );
  };

  const getTotalHoursForDay = (date: Date): number => {
    return getSessionsForDay(date).reduce((sum, s) => sum + s.actualHours, 0);
  };

  const getMilestonesForWeek = (): Milestone[] => {
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);
    return milestones.filter(m => {
      const mDate = new Date(m.targetDate);
      return mDate >= weekStart && mDate <= weekEnd;
    });
  };

  const handleAddSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSession.topic.trim()) return;
    onAddSession({ ...newSession, completed: false });
    setShowAddSession(false);
    setNewSession({
      date: new Date().toISOString().split('T')[0],
      subject: 'physics',
      topic: '',
      plannedHours: 2,
      actualHours: 0,
      type: 'study',
    });
  };

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMilestone.title.trim()) return;
    onAddMilestone({ ...newMilestone, completed: false });
    setShowAddMilestone(false);
    setNewMilestone({
      title: '',
      description: '',
      targetDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      type: 'chapter',
    });
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  };

  const formatTime = (hours: number) => {
    if (hours < 1) return `${Math.round(hours * 60)}m`;
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  };

  const getWeekStats = () => {
    let totalPlanned = 0;
    let totalActual = 0;
    let completed = 0;

    weekDays.forEach(day => {
      const daySessions = getSessionsForDay(day);
      daySessions.forEach(s => {
        totalPlanned += s.plannedHours;
        totalActual += s.actualHours;
        if (s.completed) completed++;
      });
    });

    return { totalPlanned, totalActual, completed, totalSessions: sessions.filter(s => {
      const d = new Date(s.date);
      return d >= weekStart && d <= new Date(weekStart.getTime() + 6 * 24 * 60 * 60 * 1000);
    }).length };
  };

  const stats = getWeekStats();

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fade-in">
      {/* Header with Week Navigation */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => setCurrentWeek(d => {
              const nd = new Date(d);
              nd.setDate(nd.getDate() - 7);
              return nd;
            })}
            className="w-10 h-10 rounded-xl bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="text-center">
            <p className="text-sm text-muted-foreground">Week of</p>
            <p className="text-lg font-bold text-foreground">
              {weekStart.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
              {' '}–{' '}
              {new Date(weekStart.getTime() + 6 * 24 * 60 * 60 * 1000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
            </p>
          </div>
          <button
            onClick={() => setCurrentWeek(d => {
              const nd = new Date(d);
              nd.setDate(nd.getDate() + 7);
              return nd;
            })}
            className="w-10 h-10 rounded-xl bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setCurrentWeek(new Date())}
            className="px-4 py-2 rounded-lg bg-card border border-border text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition"
          >
            This Week
          </button>
          <button
            onClick={() => setShowAddSession(true)}
            className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition flex items-center space-x-2"
          >
            <Plus className="w-4 h-4" />
            <span>Add Session</span>
          </button>
          <button
            onClick={() => setShowAddMilestone(true)}
            className="px-4 py-2 rounded-lg bg-card border border-border text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition flex items-center space-x-2"
          >
            <Flag className="w-4 h-4" />
            <span>Milestone</span>
          </button>
        </div>
      </div>

      {/* Weekly Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-card border border-border rounded-2xl p-5">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
              <Clock className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Planned</p>
              <p className="text-2xl font-bold text-foreground">{formatTime(stats.totalPlanned)}</p>
            </div>
          </div>
        </div>
        <div className="bg-card border border-border rounded-2xl p-5">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Completed</p>
              <p className="text-2xl font-bold text-emerald-400">{formatTime(stats.totalActual)}</p>
            </div>
          </div>
        </div>
        <div className="bg-card border border-border rounded-2xl p-5">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-xl bg-accent/20 flex items-center justify-center">
              <Target className="w-6 h-6 text-accent" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Completion</p>
              <p className="text-2xl font-bold text-foreground">
                {stats.totalPlanned > 0 ? Math.round((stats.totalActual / stats.totalPlanned) * 100) : 0}%
              </p>
            </div>
          </div>
        </div>
        <div className="bg-card border border-border rounded-2xl p-5">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-xl bg-accent/20 flex items-center justify-center">
              <Activity className="w-6 h-6 text-accent" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Sessions</p>
              <p className="text-2xl font-bold text-foreground">{stats.totalSessions}</p>
            </div>
          </div>
        </div>
      </div>

      {/* View Toggle */}
      <div className="flex items-center justify-between">
        <div className="flex space-x-2 bg-card border border-border rounded-xl p-1">
          <button
            onClick={() => setViewMode('week')}
            className={cn('px-4 py-2 rounded-lg text-sm font-medium transition', viewMode === 'week'
              ? 'bg-primary text-primary-foreground shadow'
              : 'text-muted-foreground hover:text-foreground'
            )}
          >
            Weekly Grid
          </button>
          <button
            onClick={() => setViewMode('timeline')}
            className={cn('px-4 py-2 rounded-lg text-sm font-medium transition', viewMode === 'timeline'
              ? 'bg-primary text-primary-foreground shadow'
              : 'text-muted-foreground hover:text-foreground'
            )}
          >
            Timeline View
          </button>
        </div>
      </div>

      {/* Weekly Grid View */}
      {viewMode === 'week' && (
        <div className="grid grid-cols-7 gap-3">
          {weekDays.map((day, dayIndex) => {
            const isToday = day.toDateString() === new Date().toDateString();
            const daySessions = getSessionsForDay(day);
            const totalHours = getTotalHoursForDay(day);
            const dateStr = day.toISOString().split('T')[0];

            return (
              <div
                key={dateStr}
                className={cn('bg-card border border-border rounded-2xl overflow-hidden flex flex-col', isToday ? 'border-primary/50 shadow-lg shadow-primary/10' : '')}
              >
                {/* Day Header */}
                <div className={cn('p-3 flex items-center justify-between', isToday ? 'bg-primary/10' : 'bg-muted/30')}>
                  <span className={cn('font-semibold text-sm', isToday ? 'text-primary' : 'text-foreground')}>
                    {WEEK_DAYS[dayIndex]}
                  </span>
                  <span className={cn('text-xs px-2 py-0.5 rounded-full', isToday ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground')}>
                    {day.getDate()}
                  </span>
                </div>

                {/* Sessions */}
                <div className="flex-1 p-3 space-y-2 overflow-y-auto max-h-[300px]">
                  {daySessions.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground/50">
                      <Clock className="w-8 h-8 mx-auto mb-2 opacity-30" />
                      <p className="text-xs">No sessions</p>
                    </div>
                  ) : (
                    daySessions.map((session) => {
                      const typeConfig = TYPE_CONFIG[session.type];
                      const TypeIcon = typeConfig.icon;
                      const subjectColor = SUBJECT_COLORS[session.subject] || SUBJECT_COLORS.general;

                      return (
                        <div
                          key={session.id}
                          className="bg-muted/30 border border-border rounded-xl p-3 hover:border-primary/30 transition"
                        >
                          <div className="flex items-start space-x-2">
                            <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0', typeConfig.color + '/20')}>
                              <TypeIcon className={cn('w-4 h-4', typeConfig.color.replace('bg-', 'text-'))} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center space-x-2">
                                <h4 className="font-medium text-sm text-foreground truncate">{session.topic}</h4>
                                <span className={cn('text-[10px] px-1.5 py-0.5 rounded font-medium', subjectColor + '/20', subjectColor.replace('bg-', 'text-'))}>
                                  {session.subject}
                                </span>
                              </div>
                              <div className="flex items-center space-x-3 mt-1 text-xs text-muted-foreground">
                                <span className="flex items-center space-x-1">
                                  <Clock className="w-3 h-3" />
                                  <span>Planned: {formatTime(session.plannedHours)}</span>
                                </span>
                                <span className="flex items-center space-x-1">
                                  <CheckCircle className="w-3 h-3" />
                                  <span>Done: {formatTime(session.actualHours)}</span>
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center justify-between mt-2 pt-2 border-t border-border/50">
                            <button
                              onClick={() => onUpdateSession(session.id, { completed: !session.completed })}
                              className={cn('w-8 h-8 rounded-lg flex items-center justify-center transition', session.completed
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : 'bg-muted text-muted-foreground hover:text-foreground'
                              )}
                            >
                              {session.completed ? <CheckCircle className="w-5 h-5 fill-current" /> : <Circle className="w-5 h-5" />}
                            </button>
                            <button
                              onClick={() => onDeleteSession(session.id)}
                              className="w-8 h-8 rounded-lg bg-muted text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Day Total */}
                <div className={cn('p-3 border-t border-border/50', isToday ? 'bg-primary/5' : 'bg-muted/30')}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Total</span>
                    <span className="font-bold text-sm text-foreground">{formatTime(totalHours)}</span>
                  </div>
                  {totalHours > 0 && (
                    <div className="h-1.5 bg-muted rounded-full mt-1 overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all duration-500"
                        style={{ width: `${Math.min((totalHours / 8) * 100, 100)}%` }}
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Timeline View */}
      {viewMode === 'timeline' && (
        <div className="space-y-6">
          {/* Upcoming Milestones */}
          {(milestones.length > 0 || getMilestonesForWeek().length > 0) && (
            <section className="space-y-4">
              <h3 className="text-lg font-bold text-foreground flex items-center space-x-2">
                <Flag className="w-5 h-5 text-primary" />
                <span>Upcoming Milestones</span>
              </h3>
              <div className="space-y-3">
                {[
                  ...getMilestonesForWeek(),
                  ...milestones.filter(m => !getMilestonesForWeek().includes(m))
                ].slice(0, 5).map((milestone) => {
                  const config = MILESTONE_CONFIG[milestone.type];
                  const MilestoneIcon = config.icon;
                  const isOverdue = !milestone.completed && new Date(milestone.targetDate) < new Date();

                  return (
                    <div
                      key={milestone.id}
                      className={cn('bg-card border border-border rounded-2xl p-4 flex items-start space-x-4', milestone.completed ? 'border-emerald-500/30 bg-emerald-500/5' : isOverdue ? 'border-destructive/30 bg-destructive/5' : '')}
                    >
                      <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0', config.color + '/20')}>
                        <MilestoneIcon className={cn('w-6 h-6', config.color.replace('bg-', 'text-'))} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h4 className={cn('font-semibold text-foreground', milestone.completed ? 'line-through text-muted-foreground' : '')}>
                            {milestone.title}
                          </h4>
                          <div className="flex items-center space-x-2">
                            {milestone.completed && (
                              <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-medium">Completed</span>
                            )}
                            {isOverdue && !milestone.completed && (
                              <span className="text-xs px-2 py-0.5 rounded-full bg-destructive/20 text-destructive font-medium">Overdue</span>
                            )}
                            <button
                              onClick={() => onUpdateMilestone(milestone.id, { completed: !milestone.completed })}
                              className="w-8 h-8 rounded-lg bg-muted text-muted-foreground hover:text-primary hover:bg-primary/10 transition"
                            >
                              {milestone.completed ? <ArrowUp className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                            </button>
                            <button
                              onClick={() => onDeleteMilestone(milestone.id)}
                              className="w-8 h-8 rounded-lg bg-muted text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{milestone.description}</p>
                        <div className="flex items-center space-x-4 mt-2 text-xs text-muted-foreground">
                          <span className="flex items-center space-x-1">
                            <Calendar className="w-3 h-3" />
                            <span>{formatDate(milestone.targetDate)}</span>
                          </span>
                          <span className={cn('flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-medium', config.color + '/20', config.color.replace('bg-', 'text-'))}>
                            {config.label}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* All Sessions Timeline */}
          <section className="space-y-4">
            <h3 className="text-lg font-bold text-foreground flex items-center space-x-2">
              <Activity className="w-5 h-5 text-primary" />
              <span>Study Timeline</span>
            </h3>
            <div className="space-y-3">
              {sessions.length === 0 ? (
                <div className="bg-card border border-border rounded-2xl p-10 text-center">
                  <Activity className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
                  <h4 className="text-lg font-semibold text-foreground mb-2">No study sessions yet</h4>
                  <p className="text-muted-foreground mb-6">Start tracking your study sessions to see your progress over time.</p>
                  <button
                    onClick={() => setShowAddSession(true)}
                    className="bg-primary text-primary-foreground px-6 py-3 rounded-xl font-semibold hover:opacity-90 transition"
                  >
                    Add Your First Session
                  </button>
                </div>
              ) : (
                sessions
                  .slice()
                  .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                  .slice(0, 20)
                  .map((session) => {
                    const typeConfig = TYPE_CONFIG[session.type];
                    const TypeIcon = typeConfig.icon;
                    const subjectColor = SUBJECT_COLORS[session.subject] || SUBJECT_COLORS.general;

                    return (
                      <div
                        key={session.id}
                        className="bg-card border border-border rounded-2xl p-4 flex items-start space-x-4"
                      >
                        <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0', typeConfig.color + '/20')}>
                          <TypeIcon className={cn('w-6 h-6', typeConfig.color.replace('bg-', 'text-'))} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <h4 className="font-semibold text-foreground truncate">{session.topic}</h4>
                            <div className="flex items-center space-x-2">
                              <button
                                onClick={() => onUpdateSession(session.id, { completed: !session.completed })}
                                className={cn('w-8 h-8 rounded-lg flex items-center justify-center transition', session.completed
                                  ? 'bg-emerald-500/20 text-emerald-400'
                                  : 'bg-muted text-muted-foreground hover:text-foreground'
                                )}
                              >
                                {session.completed ? <CheckCircle className="w-5 h-5 fill-current" /> : <Circle className="w-5 h-5" />}
                              </button>
                              <button
                                onClick={() => onDeleteSession(session.id)}
                                className="w-8 h-8 rounded-lg bg-muted text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 mt-2 text-sm">
                            <span className={cn('px-2 py-1 rounded-lg font-medium', subjectColor + '/20', subjectColor.replace('bg-', 'text-'))}>
                              {session.subject}
                            </span>
                            <span className="text-muted-foreground flex items-center space-x-1">
                              <Calendar className="w-3 h-3" />
                              <span>{formatDate(session.date)}</span>
                            </span>
                            <span className="text-muted-foreground flex items-center space-x-1">
                              <Clock className="w-3 h-3" />
                              <span>{formatTime(session.plannedHours)} planned</span>
                            </span>
                            <span className="text-emerald-400 flex items-center space-x-1">
                              <CheckCircle className="w-3 h-3" />
                              <span>{formatTime(session.actualHours)} done</span>
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          </section>
        </div>
      )}

      {/* Add Session Modal */}
      {showAddSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in">
          <div className="bg-background border border-border rounded-2xl w-full max-w-md animate-slide-up">
            <div className="p-4 border-b border-border flex items-center justify-between">
              <h3 className="text-lg font-bold text-foreground">Add Study Session</h3>
              <button
                onClick={() => setShowAddSession(false)}
                className="w-8 h-8 rounded-xl bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/50 transition"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <form onSubmit={handleAddSession} className="p-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-2">Date</label>
                  <input
                    type="date"
                    value={newSession.date}
                    onChange={e => setNewSession({...newSession, date: e.target.value})}
                    className="w-full bg-card border border-border rounded-xl px-4 py-3 text-foreground text-sm focus:outline-none focus:border-primary"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-2">Type</label>
                  <select
                    value={newSession.type}
                    onChange={e => setNewSession({...newSession, type: e.target.value as any})}
                    className="w-full bg-card border border-border rounded-xl px-4 py-3 text-foreground text-sm focus:outline-none focus:border-primary appearance-none"
                  >
                    <option value="study">Study</option>
                    <option value="review">Review</option>
                    <option value="practice">Practice</option>
                    <option value="mock-test">Mock Test</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-2">Subject</label>
                <select
                  value={newSession.subject}
                  onChange={e => setNewSession({...newSession, subject: e.target.value})}
                  className="w-full bg-card border border-border rounded-xl px-4 py-3 text-foreground text-sm focus:outline-none focus:border-primary appearance-none"
                >
                  <option value="physics">Physics</option>
                  <option value="chemistry">Chemistry</option>
                  <option value="mathematics">Mathematics</option>
                  <option value="biology">Biology</option>
                  <option value="history">History</option>
                  <option value="geography">Geography</option>
                  <option value="polity">Polity</option>
                  <option value="economics">Economics</option>
                  <option value="english">English</option>
                  <option value="general">General</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-2">Topic</label>
                <input
                  type="text"
                  value={newSession.topic}
                  onChange={e => setNewSession({...newSession, topic: e.target.value})}
                  placeholder="e.g. Thermodynamics, Organic Chemistry, Calculus"
                  className="w-full bg-card border border-border rounded-xl px-4 py-3 text-foreground text-sm focus:outline-none focus:border-primary"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-2">Planned Hours</label>
                  <input
                    type="number"
                    min="0.25"
                    max="12"
                    step="0.25"
                    value={newSession.plannedHours}
                    onChange={e => setNewSession({...newSession, plannedHours: Number(e.target.value)})}
                    className="w-full bg-card border border-border rounded-xl px-4 py-3 text-foreground text-sm focus:outline-none focus:border-primary"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-2">Actual Hours</label>
                  <input
                    type="number"
                    min="0"
                    max="12"
                    step="0.25"
                    value={newSession.actualHours}
                    onChange={e => setNewSession({...newSession, actualHours: Number(e.target.value)})}
                    className="w-full bg-card border border-border rounded-xl px-4 py-3 text-foreground text-sm focus:outline-none focus:border-primary"
                  />
                </div>
              </div>
              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddSession(false)}
                  className="flex-1 bg-card border border-border text-muted-foreground hover:text-foreground hover:border-primary/50 py-3 rounded-xl font-medium transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-primary text-primary-foreground py-3 rounded-xl font-semibold transition hover:opacity-90"
                >
                  Add Session
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Milestone Modal */}
      {showAddMilestone && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in">
          <div className="bg-background border border-border rounded-2xl w-full max-w-md animate-slide-up">
            <div className="p-4 border-b border-border flex items-center justify-between">
              <h3 className="text-lg font-bold text-foreground">Add Milestone</h3>
              <button
                onClick={() => setShowAddMilestone(false)}
                className="w-8 h-8 rounded-xl bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/50 transition"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <form onSubmit={handleAddMilestone} className="p-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-2">Title</label>
                <input
                  type="text"
                  value={newMilestone.title}
                  onChange={e => setNewMilestone({...newMilestone, title: e.target.value})}
                  placeholder="e.g. Complete Physics Mechanics, JEE Mock Test 1"
                  className="w-full bg-card border border-border rounded-xl px-4 py-3 text-foreground text-sm focus:outline-none focus:border-primary"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-2">Description</label>
                <textarea
                  value={newMilestone.description}
                  onChange={e => setNewMilestone({...newMilestone, description: e.target.value})}
                  placeholder="Details about this milestone..."
                  rows={3}
                  className="w-full bg-card border border-border rounded-xl px-4 py-3 text-foreground text-sm focus:outline-none focus:border-primary resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-2">Target Date</label>
                  <input
                    type="date"
                    value={newMilestone.targetDate}
                    onChange={e => setNewMilestone({...newMilestone, targetDate: e.target.value})}
                    className="w-full bg-card border border-border rounded-xl px-4 py-3 text-foreground text-sm focus:outline-none focus:border-primary"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-2">Type</label>
                  <select
                    value={newMilestone.type}
                    onChange={e => setNewMilestone({...newMilestone, type: e.target.value as any})}
                    className="w-full bg-card border border-border rounded-xl px-4 py-3 text-foreground text-sm focus:outline-none focus:border-primary appearance-none"
                  >
                    <option value="exam">Exam</option>
                    <option value="chapter">Chapter</option>
                    <option value="mock-test">Mock Test</option>
                    <option value="goal">Goal</option>
                  </select>
                </div>
              </div>
              <div className="flex space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddMilestone(false)}
                  className="flex-1 bg-card border border-border text-muted-foreground hover:text-foreground hover:border-primary/50 py-3 rounded-xl font-medium transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-primary text-primary-foreground py-3 rounded-xl font-semibold transition hover:opacity-90"
                >
                  Add Milestone
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}