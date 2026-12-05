import React, { useEffect, useState, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { AlertCircle, RefreshCw, ArrowRight, Eye, EyeOff } from 'lucide-react';
import type { ProgressEvent, ResearchDepth } from '../types/research';
import { resolveAgentForStep, type AgentId } from '../data/agents';
import { AgentStoryStage } from './AgentStoryStage';
import { AgenticHeroGraph } from './AgenticHeroGraph';

interface LiveResearchTrailProps {
  topic: string;
  depth: ResearchDepth;
  startedAt: string;
  events: ProgressEvent[];
  isComplete: boolean;
  error?: string | null;
}

const STAGES = [
  { key: 'UNDERSTAND', label: 'Command', match: ['INIT'] },
  { key: 'EXPLORE', label: 'Plan', match: ['PLANNER', 'PLAN', 'QUERY', 'EXPLORE'] },
  { key: 'SEARCH', label: 'Scout', match: ['TAVILY', 'SEARCH', 'EVAL', 'ITERATION'] },
  { key: 'EVIDENCE', label: 'Acquire', match: ['SCRAP', 'PLAYWRIGHT', 'ACQUISITION', 'EMBED', 'CHROMA', 'RETR'] },
  { key: 'DEBATE', label: 'Critique', match: ['GAP', 'CONTRADICTION', 'CONTRA', 'DEBATE'] },
  { key: 'VERIFY', label: 'Verify', match: ['CLAIM', 'VERIF'] },
  { key: 'DOSSIER', label: 'Dossier', match: ['SYNTH', 'CONF', 'REPORT', 'COMPLETE'] },
];

export const LiveResearchTrail: React.FC<LiveResearchTrailProps> = ({
  topic,
  depth,
  startedAt,
  events,
  isComplete,
  error,
}) => {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [showGraph, setShowGraph] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const celebratedRef = useRef(false);

  // Celebrate dossier completion once (respecting reduced-motion preferences)
  useEffect(() => {
    if (!isComplete || celebratedRef.current) return;
    celebratedRef.current = true;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
      try {
        confetti({
          particleCount: 55,
          spread: 65,
          origin: { y: 0.65 },
          colors: ['#315BFF', '#168463', '#8B5CF6', '#FBBF24'],
        });
      } catch {
        // Confetti canvas optional
      }
    }
  }, [isComplete]);

  // Live wall-clock elapsed timer
  useEffect(() => {
    if (isComplete || error || !startedAt) {
      return;
    }
    const startTime = new Date(startedAt).getTime();
    if (isNaN(startTime)) {
      return;
    }

    const update = () => {
      const now = Date.now();
      const diff = Math.max(0, Math.floor((now - startTime) / 1000));
      setElapsedSeconds(diff);
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [startedAt, isComplete, error]);

  const displayedElapsedSeconds = startedAt ? elapsedSeconds : 0;

  // Auto-scroll to latest event as new dispatches arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [events]);

  const formatElapsed = (sec: number) => {
    if (isNaN(sec) || sec <= 0) return '00:00 elapsed';
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')} elapsed`;
  };

  const latestEvent = events.length > 0 ? events[events.length - 1] : null;

  // Determine current active stage
  const activeStageIndex = useMemo(() => {
    if (isComplete) return STAGES.length - 1;
    if (!latestEvent) return 0;
    const step = latestEvent.step_name.toUpperCase();
    for (let i = STAGES.length - 1; i >= 0; i--) {
      if (STAGES[i].match.some((m) => step.includes(m))) {
        return i;
      }
    }
    return 0;
  }, [isComplete, latestEvent]);

  // Completed agent IDs for live React Flow graph
  const completedAgentIds: AgentId[] = useMemo(() => {
    const activeId = resolveAgentForStep(latestEvent?.step_name).id;
    const seen = new Set<AgentId>();
    events.forEach((ev) => {
      const id = resolveAgentForStep(ev.step_name).id;
      if (id !== activeId || isComplete) {
        seen.add(id);
      }
    });
    return Array.from(seen);
  }, [events, latestEvent, isComplete]);

  const metrics = latestEvent?.metrics || {
    sources: 0,
    perspectives: depth === 'DEEP' ? 5 : 3,
    evidence: 0,
    iterations: 1,
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-4 sm:space-y-5 min-w-0">
      {/* Investigation Command Header */}
      <div className="p-4 sm:p-6 rounded-2xl bg-research-paper border border-research-border shadow-subtle min-w-0">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-research-blue">
                YOU COMMANDED
              </span>
              <span className="text-research-border">•</span>
              <span className="font-mono text-[11px] text-research-muted uppercase font-semibold">
                {depth} SQUAD MODE
              </span>
            </div>
            <h1 className="font-serif text-xl sm:text-2xl md:text-3xl text-research-ink italic font-normal break-words">
              "{topic}"
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
            <div className="flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 rounded-full bg-research-surface border border-research-border text-xs font-mono">
              <span
                className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full shrink-0 ${
                  isComplete
                    ? 'bg-research-green'
                    : error
                    ? 'bg-research-coral'
                    : 'bg-research-blue animate-ping'
                }`}
              />
              <span className="font-semibold text-research-primary uppercase tracking-wide text-[10px] sm:text-xs">
                {isComplete ? 'DOSSIER READY' : error ? 'INTERRUPTED' : 'AGENTS ACTIVE'}
              </span>
            </div>

            <div className="font-mono text-[11px] sm:text-xs font-semibold text-research-secondary px-2.5 sm:px-3 py-1.5 rounded-full bg-research-paper border border-research-borderLight whitespace-nowrap">
              {formatElapsed(displayedElapsedSeconds)}
            </div>

            <button
              type="button"
              onClick={() => setShowGraph((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-research-paper border border-research-borderLight hover:border-research-blue/50 text-[11px] font-mono font-semibold text-research-secondary hover:text-research-primary transition-colors min-h-[32px]"
            >
              {showGraph ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{showGraph ? 'Hide Network' : 'Show Network'}</span>
            </button>
          </div>
        </div>

        {/* 7-Stage Progression Bar */}
        <div className="mt-5 pt-4 border-t border-research-borderLight min-w-0">
          <div className="grid grid-cols-7 gap-1 sm:gap-2 min-w-0">
            {STAGES.map((stage, idx) => {
              const isPassed = idx < activeStageIndex || isComplete;
              const isCurrent = idx === activeStageIndex && !isComplete;

              return (
                <div key={stage.key} className="text-center group min-w-0">
                  <div
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      isPassed
                        ? 'bg-research-blue'
                        : isCurrent
                        ? 'bg-research-blue/70 animate-pulse'
                        : 'bg-research-border/60'
                    }`}
                  />
                  <div
                    className={`font-mono text-[8px] xs:text-[9px] sm:text-[10px] mt-1.5 uppercase font-medium truncate block ${
                      isPassed
                        ? 'text-research-blue font-semibold'
                        : isCurrent
                        ? 'text-research-primary font-bold'
                        : 'text-research-muted'
                    }`}
                  >
                    {stage.label}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Narrative Agent-to-Agent Handoff Theater */}
      <AgentStoryStage
        topic={topic}
        depth={depth}
        events={events}
        isComplete={isComplete}
        error={error}
      />

      {/* Live Multi-Agent Relay Network Graph */}
      {showGraph && (
        <AgenticHeroGraph
          mode="live"
          isResearching={!isComplete && !error}
          isComplete={isComplete}
          activeStepName={latestEvent?.step_name}
          activeMessage={latestEvent?.friendly_message}
          topic={topic}
          depth={depth}
          completedAgentIds={completedAgentIds}
          iteration={metrics.iterations}
        />
      )}

      {/* Live Compact Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 min-w-0">
        <div className="p-3 sm:p-3.5 rounded-xl bg-research-paper border border-research-borderLight shadow-subtle min-w-0">
          <div className="font-mono text-[9px] sm:text-[10px] text-research-muted uppercase font-semibold truncate">
            Sources Found
          </div>
          <div className="font-sans text-xl sm:text-2xl font-bold text-research-ink mt-0.5">
            {metrics.sources.toString().padStart(2, '0')}
          </div>
        </div>

        <div className="p-3 sm:p-3.5 rounded-xl bg-research-paper border border-research-borderLight shadow-subtle min-w-0">
          <div className="font-mono text-[9px] sm:text-[10px] text-research-muted uppercase font-semibold truncate">
            Perspectives
          </div>
          <div className="font-sans text-xl sm:text-2xl font-bold text-research-blue mt-0.5">
            {metrics.perspectives.toString().padStart(2, '0')}
          </div>
        </div>

        <div className="p-3 sm:p-3.5 rounded-xl bg-research-paper border border-research-borderLight shadow-subtle min-w-0">
          <div className="font-mono text-[9px] sm:text-[10px] text-research-muted uppercase font-semibold truncate">
            Evidence Chunks
          </div>
          <div className="font-sans text-xl sm:text-2xl font-bold text-research-green mt-0.5">
            {metrics.evidence.toString().padStart(2, '0')}
          </div>
        </div>

        <div className="p-3 sm:p-3.5 rounded-xl bg-research-paper border border-research-borderLight shadow-subtle min-w-0">
          <div className="font-mono text-[9px] sm:text-[10px] text-research-muted uppercase font-semibold truncate">
            Iterations
          </div>
          <div className="font-sans text-xl sm:text-2xl font-bold text-research-warning mt-0.5">
            {metrics.iterations.toString().padStart(2, '0')}
          </div>
        </div>
      </div>

      {/* Chronological Agent Dispatch Log */}
      <div className="p-4 sm:p-6 rounded-2xl bg-research-paper border border-research-border shadow-subtle min-w-0">
        <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-1 pb-3.5 mb-4 border-b border-research-borderLight">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-research-blue animate-pulse shrink-0" />
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-research-primary">
              Inter-Agent Dispatch Log
            </span>
          </div>
          <span className="font-mono text-[11px] text-research-muted">
            {events.length} dispatches recorded
          </span>
        </div>

        {events.length === 0 ? (
          <div className="py-10 text-center text-research-muted font-mono text-xs flex flex-col items-center gap-2">
            <RefreshCw className="w-5 h-5 text-research-blue animate-spin" />
            <span>Mission Commander is analyzing your directive and briefing Web Scout...</span>
          </div>
        ) : (
          <div ref={scrollRef} className="max-h-[340px] overflow-y-auto pr-1 sm:pr-2 space-y-3">
            <AnimatePresence initial={false}>
              {events.map((event, idx) => {
                const isLatest = idx === events.length - 1 && !isComplete;
                const agent = resolveAgentForStep(event.step_name);
                const prevAgent = idx > 0 ? resolveAgentForStep(events[idx - 1].step_name) : null;
                const isHandoff = prevAgent && prevAgent.id !== agent.id;

                return (
                  <motion.div
                    key={`${event.clock_time}-${idx}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, ease: 'easeOut' }}
                    className={`flex items-start gap-2.5 sm:gap-3.5 p-2.5 sm:p-3 rounded-xl border transition-colors min-w-0 ${
                      isLatest
                        ? 'bg-research-blue/[0.04] border-research-blue/35'
                        : 'bg-research-surface/40 border-research-borderLight'
                    }`}
                  >
                    <div className="font-mono text-[10px] sm:text-xs font-medium text-research-muted w-16 sm:w-20 shrink-0 pt-0.5 truncate">
                      {event.clock_time}
                    </div>

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {isHandoff && prevAgent && (
                          <span className="inline-flex items-center gap-1 font-mono text-[9px] text-research-muted">
                            <span>{prevAgent.shortLabel}</span>
                            <ArrowRight className="w-2.5 h-2.5" />
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border font-mono text-[9px] font-bold uppercase ${agent.badgeBgClass} ${agent.badgeTextClass}`}
                        >
                          {agent.code} · {agent.shortLabel}
                        </span>
                      </div>

                      <div
                        className={`font-sans text-xs sm:text-sm leading-snug break-words ${
                          isLatest ? 'font-bold text-research-ink' : 'font-medium text-research-primary'
                        }`}
                      >
                        {event.friendly_message}
                        {isLatest && (
                          <span className="inline-block w-1.5 h-3.5 bg-research-blue ml-1.5 align-middle animate-pulse" />
                        )}
                      </div>

                      {event.details && event.details !== event.friendly_message && (
                        <div className="font-body text-[11px] text-research-muted break-words">
                          {event.details}
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}

        {/* Error notification if pipeline encountered issues */}
        {error && (
          <div
            role="alert"
            className="mt-5 p-4 rounded-xl bg-research-coralLight border border-research-coral/40 flex items-start gap-3 text-research-coral min-w-0"
          >
            <AlertCircle className="w-5 h-5 text-research-coral shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="font-sans text-xs font-bold uppercase tracking-wider">
                Research Pipeline Interrupted
              </div>
              <div className="font-body text-xs mt-0.5 break-words text-research-primary">{error}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
