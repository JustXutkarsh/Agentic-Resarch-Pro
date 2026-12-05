import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  Compass,
  Radar,
  Globe,
  Database,
  GitCompareArrows,
  ShieldCheck,
  FileText,
  CheckCircle2,
  RotateCcw,
  Terminal,
} from 'lucide-react';
import {
  AGENT_SQUAD,
  resolveAgentForStep,
  type AgentId,
  type AgentProfile,
} from '../data/agents';
import type { ProgressEvent, ResearchDepth } from '../types/research';

interface AgentStoryStageProps {
  topic: string;
  depth: ResearchDepth;
  events: ProgressEvent[];
  isComplete: boolean;
  error?: string | null;
}

const AGENT_ICON_MAP: Record<AgentId, React.FC<{ className?: string }>> = {
  commander: Compass,
  scout: Radar,
  browser: Globe,
  archivist: Database,
  critic: GitCompareArrows,
  verifier: ShieldCheck,
  synthesizer: FileText,
};

export const AgentStoryStage: React.FC<AgentStoryStageProps> = ({
  topic,
  depth,
  events,
  isComplete,
  error,
}) => {
  const latestEvent = events.length > 0 ? events[events.length - 1] : null;
  const activeAgent: AgentProfile = isComplete
    ? AGENT_SQUAD[6]
    : resolveAgentForStep(latestEvent?.step_name);

  // Find the most recent distinct previous agent that handed off to the active agent
  const previousAgent: AgentProfile | null = React.useMemo(() => {
    if (events.length === 0) return null;
    for (let i = events.length - 2; i >= 0; i--) {
      const candidate = resolveAgentForStep(events[i].step_name);
      if (candidate.id !== activeAgent.id) {
        return candidate;
      }
    }
    return null;
  }, [events, activeAgent.id]);

  // Track which agents have executed so far
  const seenAgentIds = React.useMemo(() => {
    const set = new Set<AgentId>();
    events.forEach((ev) => {
      set.add(resolveAgentForStep(ev.step_name).id);
    });
    if (isComplete) {
      AGENT_SQUAD.forEach((a) => {
        if (depth !== 'QUICK' || a.id !== 'critic') set.add(a.id);
      });
    }
    return set;
  }, [events, isComplete, depth]);

  const isReflexLoop = Boolean(
    latestEvent &&
      (latestEvent.step_name.toUpperCase().includes('ITERATION_2') ||
        latestEvent.step_name.toUpperCase().includes('ITERATION_3'))
  );

  const ActiveIcon = AGENT_ICON_MAP[activeAgent.id];
  const PrevIcon = previousAgent ? AGENT_ICON_MAP[previousAgent.id] : Terminal;

  const handoffStoryText = React.useMemo(() => {
    if (error) {
      return `Mission paused because an execution error occurred: ${error}`;
    }
    if (isComplete) {
      return `Chief Synthesizer assembled all grounded findings, confidence metrics, and citations into your final dossier.`;
    }
    if (!latestEvent) {
      return `You commanded Mission Commander to investigate "${topic}". Initializing squad briefings...`;
    }
    if (isReflexLoop) {
      return `Dialectic Critic spotted coverage gaps and dispatched Web Scout on a targeted follow-up sweep.`;
    }
    if (previousAgent) {
      return `${previousAgent.name} ${previousAgent.handoffVerb.toLowerCase()} ${activeAgent.name}: ${latestEvent.friendly_message}.`;
    }
    return `${activeAgent.name} accepted your directive and is now executing: ${latestEvent.friendly_message}.`;
  }, [error, isComplete, latestEvent, topic, isReflexLoop, previousAgent, activeAgent]);

  return (
    <div className="space-y-4 min-w-0">
      {/* Narrative Handoff Theater */}
      <div
        className="p-4 sm:p-5 rounded-2xl bg-research-paper border border-research-border shadow-card space-y-4 min-w-0 overflow-hidden relative"
        aria-live="polite"
      >
        {/* Top subtle progress shimmer while active */}
        {!isComplete && !error && (
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-research-borderLight overflow-hidden">
            <div className="w-1/3 h-full bg-gradient-to-r from-transparent via-research-blue to-transparent agent-shimmer-bar" />
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-research-blue/10 text-research-blue">
              AGENT HANDOFF RELAY
            </span>
            {isReflexLoop && (
              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-research-warningLight text-research-warning border border-research-warning/30">
                <RotateCcw className="w-3 h-3" />
                REFLEX LOOP
              </span>
            )}
          </div>
          <span className="font-mono text-[11px] text-research-muted">
            {isComplete
              ? 'All handoffs complete'
              : `Active Agent: ${activeAgent.code} (${activeAgent.name})`}
          </span>
        </div>

        {/* Animated Baton Pass Row */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`${previousAgent?.id || 'cmd'}-${activeAgent.id}-${isComplete ? 'done' : 'run'}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="flex flex-col md:flex-row items-stretch md:items-center gap-3 p-3.5 rounded-xl bg-research-surface/75 border border-research-borderLight min-w-0"
          >
            {/* Sender / Origin */}
            <div className="flex items-center gap-2.5 md:w-[34%] min-w-0">
              <div className="w-9 h-9 rounded-xl bg-research-paper border border-research-border flex items-center justify-center text-research-secondary shrink-0 shadow-subtle">
                <PrevIcon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="font-mono text-[9px] uppercase text-research-muted font-semibold">
                  {previousAgent ? `${previousAgent.code} • HANDED OFF` : 'YOUR COMMAND'}
                </div>
                <div className="font-sans text-xs sm:text-sm font-bold text-research-primary truncate">
                  {previousAgent ? previousAgent.name : 'Research Directive'}
                </div>
              </div>
            </div>

            {/* Baton / Artifact Arrow */}
            <div className="flex items-center justify-center gap-2 md:flex-1 px-2 py-1 min-w-0">
              <div className="hidden md:block flex-1 h-[1.5px] bg-gradient-to-r from-research-border via-research-blue to-research-blue" />
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-research-paper border border-research-blue/35 font-mono text-[10px] font-semibold text-research-blue shadow-subtle shrink-0 max-w-full truncate">
                <span>{previousAgent ? previousAgent.outputArtifact : 'Mission Brief'}</span>
                <ArrowRight className="w-3 h-3 shrink-0" />
              </span>
              <div className="hidden md:block flex-1 h-[1.5px] bg-gradient-to-r from-research-blue to-research-border" />
            </div>

            {/* Receiver / Active Agent */}
            <div className="flex items-center gap-2.5 md:w-[34%] md:justify-end min-w-0">
              <div
                className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 shadow-sm ${activeAgent.badgeBgClass} ${activeAgent.badgeTextClass}`}
              >
                <ActiveIcon className="w-4 h-4" />
              </div>
              <div className="min-w-0 md:text-right">
                <div className="font-mono text-[9px] uppercase font-bold text-research-blue">
                  {isComplete ? 'MISSION COMPLETE' : `${activeAgent.code} • WORKING NOW`}
                </div>
                <div className="font-sans text-xs sm:text-sm font-bold text-research-ink truncate">
                  {activeAgent.name}
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Story Narrative Caption */}
        <p className="font-body text-xs sm:text-sm text-research-primary leading-relaxed break-words">
          {handoffStoryText}
        </p>

        {/* 7-Agent Squad Roster Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 pt-1">
          {AGENT_SQUAD.map((agent) => {
            const Icon = AGENT_ICON_MAP[agent.id];
            const isSkipped = depth === 'QUICK' && agent.id === 'critic';
            const isCurrent = !isComplete && !error && activeAgent.id === agent.id && !isSkipped;
            const isDone = (isComplete && !isSkipped) || (seenAgentIds.has(agent.id) && !isCurrent);

            return (
              <div
                key={agent.id}
                className={`relative p-2.5 rounded-xl border transition-all duration-200 min-w-0 ${
                  isCurrent
                    ? `bg-research-paper ${agent.ringClass} ring-2 shadow-sm`
                    : isDone
                    ? 'bg-research-paper/90 border-research-green/45'
                    : isSkipped
                    ? 'bg-research-surface/40 border-research-borderLight opacity-50'
                    : 'bg-research-surface/50 border-research-borderLight'
                }`}
              >
                {isCurrent && (
                  <motion.div
                    layoutId="active-squad-indicator"
                    className="absolute inset-x-2 -top-[1px] h-[2.5px] rounded-full bg-research-blue"
                    transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                  />
                )}

                <div className="flex items-center justify-between gap-1 mb-1">
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isCurrent
                        ? agent.badgeTextClass
                        : isDone
                        ? 'text-research-green'
                        : 'text-research-muted'
                    }`}
                  />
                  {isDone ? (
                    <CheckCircle2 className="w-3 h-3 text-research-green shrink-0" />
                  ) : isCurrent ? (
                    <span className="w-2 h-2 rounded-full bg-research-blue animate-ping shrink-0" />
                  ) : (
                    <span className="font-mono text-[8px] text-research-muted uppercase">
                      {isSkipped ? 'OFF' : 'WAIT'}
                    </span>
                  )}
                </div>

                <div className="font-sans text-[11px] font-bold text-research-ink truncate">
                  {agent.shortLabel}
                </div>
                <div className="font-mono text-[9px] text-research-muted truncate">
                  {isCurrent ? 'Working...' : isDone ? 'Handed off' : isSkipped ? 'Skipped' : 'Standby'}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
