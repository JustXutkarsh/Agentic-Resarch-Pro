import React, { useState } from 'react';
import { Search, Zap, Compass, Brain, ArrowRight, Sparkles, Terminal } from 'lucide-react';
import type { ResearchDepth } from '../types/research';
import { getActiveSquadForDepth } from '../data/agents';

interface ResearchComposerProps {
  onStartResearch: (topic: string, depth: ResearchDepth) => void;
  onOpenWhyDifferent: () => void;
  onDraftChange?: (topic: string) => void;
  onDepthChange?: (depth: ResearchDepth) => void;
  disabled?: boolean;
}

export const ResearchComposer: React.FC<ResearchComposerProps> = ({
  onStartResearch,
  onOpenWhyDifferent,
  onDraftChange,
  onDepthChange,
  disabled = false,
}) => {
  const [topic, setTopic] = useState('');
  const [depth, setDepth] = useState<ResearchDepth>('STANDARD');

  const exampleTopics = [
    'Will the AI bubble burst?',
    'Is quantum computing commercially viable?',
    'How autonomous AI agents transform software engineering',
    'Global nuclear fusion commercialization roadmap',
  ];

  const handleTopicUpdate = (val: string) => {
    setTopic(val);
    onDraftChange?.(val);
  };

  const handleDepthSelect = (selected: ResearchDepth) => {
    setDepth(selected);
    onDepthChange?.(selected);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || disabled) return;
    onStartResearch(topic.trim(), depth);
  };

  const activeSquad = getActiveSquadForDepth(depth);

  return (
    <div className="w-full max-w-3xl mx-auto min-w-0">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Command Surface Input Box */}
        <div className="relative group min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <label
              htmlFor="research-topic-input"
              className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-research-secondary tracking-wider uppercase"
            >
              <Terminal className="w-3.5 h-3.5 text-research-blue" />
              <span>Command Agent-01 · What should the squad investigate?</span>
            </label>
            <span className="font-mono text-[10px] text-research-blue bg-research-blue/10 px-2 py-0.5 rounded-full font-semibold">
              {activeSquad.length} Agents Armed
            </span>
          </div>

          <div className="relative flex items-center bg-research-paper rounded-2xl border border-research-border shadow-composer transition-all duration-300 focus-within:border-research-blue focus-within:shadow-composerFocus focus-within:-translate-y-0.5 min-h-[58px]">
            <div className="pl-4 pr-2 text-research-muted group-focus-within:text-research-blue transition-colors shrink-0">
              <Search className="w-5 h-5" />
            </div>
            <input
              id="research-topic-input"
              type="text"
              value={topic}
              onChange={(e) => handleTopicUpdate(e.target.value)}
              placeholder="Direct the Commander: e.g. Will the AI bubble burst?"
              disabled={disabled}
              className="w-full py-3.5 sm:py-4 pr-4 bg-transparent font-sans text-base sm:text-lg text-research-ink placeholder:text-research-muted/75 focus:outline-none min-w-0"
              autoFocus
            />
          </div>

          {/* Prompt pills for quick exploration */}
          <div className="-mx-1 px-1 flex items-center gap-2 mt-2.5 overflow-x-auto pb-1 text-xs no-scrollbar touch-pan-x">
            <span className="font-mono text-[10px] text-research-muted shrink-0 uppercase pl-1">
              Missions:
            </span>
            {exampleTopics.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => handleTopicUpdate(example)}
                className="shrink-0 px-3 py-1.5 min-h-[34px] sm:min-h-0 rounded-full bg-research-paper/90 border border-research-borderLight text-research-secondary hover:text-research-primary hover:border-research-blue/50 transition-colors text-[11px] font-sans flex items-center shadow-subtle"
              >
                {example}
              </button>
            ))}
          </div>
        </div>

        {/* Depth Cards (Native buttons for full keyboard & screen reader accessibility) */}
        <div className="min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-2.5 gap-1">
            <span className="font-mono text-[11px] font-semibold text-research-secondary tracking-wider uppercase">
              Squad Deployment Depth
            </span>
            <span className="font-sans text-xs text-research-muted">
              Choose how many agents, passes & debate loops run
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-3.5">
            {/* Quick Card */}
            <button
              type="button"
              onClick={() => handleDepthSelect('QUICK')}
              aria-pressed={depth === 'QUICK'}
              className={`relative p-3.5 sm:p-4 rounded-xl border transition-all duration-200 cursor-pointer text-left select-none min-h-[96px] flex flex-col justify-between ${
                depth === 'QUICK'
                  ? 'bg-research-paper border-research-blue shadow-card ring-1 ring-research-blue'
                  : 'bg-research-paper/75 border-research-border hover:bg-research-paper shadow-subtle'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        depth === 'QUICK'
                          ? 'bg-research-blue text-white'
                          : 'bg-research-surface text-research-secondary'
                      }`}
                    >
                      <Zap className="w-3.5 h-3.5" />
                    </div>
                    <span className="font-sans font-bold text-sm text-research-ink">
                      QUICK
                    </span>
                  </div>
                  <span className="font-mono text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-research-surface text-research-secondary">
                    6 AGENTS · 1 PASS
                  </span>
                </div>
                <div className="font-mono text-[10px] text-research-muted uppercase font-semibold mb-1">
                  Fast Orientation • ~3 Pages
                </div>
                <div className="font-body text-xs text-research-secondary leading-snug">
                  Rapid Scout sweep, Browser capture, Vector indexing & NLI verification.
                </div>
              </div>
            </button>

            {/* Standard Card (Recommended) */}
            <button
              type="button"
              onClick={() => handleDepthSelect('STANDARD')}
              aria-pressed={depth === 'STANDARD'}
              className={`relative p-3.5 sm:p-4 rounded-xl border transition-all duration-200 cursor-pointer text-left select-none min-h-[96px] flex flex-col justify-between ${
                depth === 'STANDARD'
                  ? 'bg-research-paper border-research-blue shadow-card ring-1 ring-research-blue'
                  : 'bg-research-paper/75 border-research-border hover:bg-research-paper shadow-subtle'
              }`}
            >
              <div className="absolute -top-2.5 right-3 px-2 py-0.5 rounded-full bg-research-blue text-white font-mono text-[9px] font-bold uppercase tracking-wider shadow-sm">
                RECOMMENDED
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        depth === 'STANDARD'
                          ? 'bg-research-blue text-white'
                          : 'bg-research-surface text-research-secondary'
                      }`}
                    >
                      <Compass className="w-3.5 h-3.5" />
                    </div>
                    <span className="font-sans font-bold text-sm text-research-ink">
                      STANDARD
                    </span>
                  </div>
                  <span className="font-mono text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-research-blue/10 text-research-blue">
                    7 AGENTS · REFLEX
                  </span>
                </div>
                <div className="font-mono text-[10px] text-research-muted uppercase font-semibold mb-1">
                  Balanced Relay • ~5-6 Pages
                </div>
                <div className="font-body text-xs text-research-secondary leading-snug">
                  Full squad with Dialectic Critic gap-detection reflex loop & claim matrix.
                </div>
              </div>
            </button>

            {/* Deep Card */}
            <button
              type="button"
              onClick={() => handleDepthSelect('DEEP')}
              aria-pressed={depth === 'DEEP'}
              className={`relative p-3.5 sm:p-4 rounded-xl border transition-all duration-200 cursor-pointer text-left select-none min-h-[96px] flex flex-col justify-between ${
                depth === 'DEEP'
                  ? 'bg-research-paper border-research-blue shadow-card ring-1 ring-research-blue'
                  : 'bg-research-paper/75 border-research-border hover:bg-research-paper shadow-subtle'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        depth === 'DEEP'
                          ? 'bg-research-blue text-white'
                          : 'bg-research-surface text-research-secondary'
                      }`}
                    >
                      <Brain className="w-3.5 h-3.5" />
                    </div>
                    <span className="font-sans font-bold text-sm text-research-ink">
                      DEEP
                    </span>
                  </div>
                  <span className="font-mono text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-research-surface text-research-secondary">
                    7 AGENTS · DEBATE
                  </span>
                </div>
                <div className="font-mono text-[10px] text-research-muted uppercase font-semibold mb-1">
                  Extended Investigation • ~10+ Pages
                </div>
                <div className="font-body text-xs text-research-secondary leading-snug">
                  Up to 3 passes, adversarial contradiction debate & 20 grounded claims.
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Primary CTA & Secondary Action */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
          <button
            type="button"
            onClick={onOpenWhyDifferent}
            className="group flex items-center gap-1.5 text-xs font-sans font-semibold text-research-secondary hover:text-research-primary transition-colors min-h-[44px] py-2 px-1"
          >
            <Sparkles className="w-3.5 h-3.5 text-research-blue group-hover:rotate-12 transition-transform" />
            <span>✦ Why this multi-agent flow is different</span>
          </button>

          <button
            type="submit"
            disabled={!topic.trim() || disabled}
            className="group w-full sm:w-auto px-8 py-3.5 rounded-xl bg-research-primary text-white dark:bg-white dark:text-[#101114] font-sans text-sm font-bold tracking-wide flex items-center justify-center gap-2 shadow-md hover:bg-black dark:hover:bg-gray-100 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0 transition-all duration-200 min-h-[48px]"
          >
            <span>DISPATCH SQUAD</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </button>
        </div>
      </form>
    </div>
  );
};
