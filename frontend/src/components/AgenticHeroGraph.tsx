import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  type Node,
  type Edge,
  type EdgeProps,
  Position,
  Handle,
  Background,
  BackgroundVariant,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  Terminal,
  Compass,
  Radar,
  Globe,
  Database,
  GitCompareArrows,
  ShieldCheck,
  FileText,
  Play,
  Pause,
  Check,
  Sparkles,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { AGENT_SQUAD, resolveAgentForStep, type AgentId } from '../data/agents';
import type { ResearchDepth } from '../types/research';

export interface AgenticHeroGraphProps {
  mode?: 'preview' | 'live';
  isResearching?: boolean;
  isComplete?: boolean;
  activeStepName?: string;
  activeMessage?: string;
  topic?: string;
  draftTopic?: string;
  depth?: ResearchDepth;
  completedAgentIds?: AgentId[];
  iteration?: number;
}

const AGENT_ICONS: Record<string, React.FC<{ className?: string }>> = {
  user: Terminal,
  commander: Compass,
  scout: Radar,
  browser: Globe,
  archivist: Database,
  critic: GitCompareArrows,
  verifier: ShieldCheck,
  synthesizer: FileText,
};

interface AgentNodeData {
  agentKey: string;
  code: string;
  label: string;
  role: string;
  status: 'idle' | 'active' | 'done' | 'standby' | 'skipped';
  accentHex: string;
  compact?: boolean;
  subText?: string;
  selected?: boolean;
}

const AgentNetworkNode = ({ data }: { data: AgentNodeData }) => {
  const Icon = AGENT_ICONS[data.agentKey] || Sparkles;
  const isActive = data.status === 'active';
  const isDone = data.status === 'done';
  const isSkipped = data.status === 'skipped';

  return (
    <div
      data-active={isActive ? 'true' : 'false'}
      className={`agent-node-card relative rounded-xl border px-2.5 py-2 transition-all duration-300 select-none backdrop-blur-sm ${
        isActive
          ? 'bg-research-paper border-research-blue shadow-[0_0_24px_rgba(49,91,255,0.22)] ring-2 ring-research-blue/30 scale-[1.03]'
          : isDone
          ? 'bg-research-paper/95 border-research-green/60 shadow-subtle'
          : isSkipped
          ? 'bg-research-surface/50 border-research-borderLight opacity-50'
          : data.selected
          ? 'bg-research-paper border-research-blue/70 shadow-card'
          : 'bg-research-paper/90 border-research-border shadow-subtle hover:border-research-blue/50'
      }`}
      style={{
        width: data.compact ? 128 : 164,
      }}
    >
      <Handle type="target" position={Position.Left} id="l" className="!opacity-0 !w-1 !h-1" />
      <Handle type="target" position={Position.Top} id="t" className="!opacity-0 !w-1 !h-1" />

      <div className="flex items-center justify-between gap-1.5 mb-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <div
            className="w-5 h-5 rounded-md flex items-center justify-center shrink-0 border"
            style={{
              backgroundColor: isActive
                ? `${data.accentHex}22`
                : isDone
                ? 'rgba(22, 132, 99, 0.12)'
                : 'rgba(var(--research-surface-rgb), 0.9)',
              borderColor: isActive
                ? `${data.accentHex}66`
                : isDone
                ? 'rgba(22, 132, 99, 0.35)'
                : 'rgba(var(--research-border-rgb), 0.7)',
              color: isActive ? data.accentHex : isDone ? 'rgb(var(--research-green-rgb))' : 'rgb(var(--research-secondary-rgb))',
            }}
          >
            <Icon className="w-3 h-3" />
          </div>
          <span className="font-mono text-[9px] font-bold tracking-wider uppercase text-research-muted truncate">
            {data.code}
          </span>
        </div>

        {/* Status Indicator (shape + color, never color alone) */}
        {isActive ? (
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-research-blue/12 text-research-blue font-mono text-[8px] font-bold uppercase shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-research-blue animate-ping" />
            LIVE
          </span>
        ) : isDone ? (
          <span
            className="w-4 h-4 rounded-full bg-research-green/15 text-research-green flex items-center justify-center shrink-0"
            title="Completed"
          >
            <Check className="w-2.5 h-2.5" />
          </span>
        ) : isSkipped ? (
          <span className="font-mono text-[8px] uppercase text-research-muted">SKIP</span>
        ) : (
          <span className="w-1.5 h-1.5 rounded-full bg-research-border shrink-0" />
        )}
      </div>

      <div className="font-sans text-[11px] sm:text-xs font-bold text-research-ink leading-tight truncate">
        {data.label}
      </div>
      <div className="font-body text-[9px] sm:text-[10px] text-research-secondary leading-tight truncate mt-0.5">
        {data.subText || data.role}
      </div>

      <Handle type="source" position={Position.Right} id="r" className="!opacity-0 !w-1 !h-1" />
      <Handle type="source" position={Position.Bottom} id="b" className="!opacity-0 !w-1 !h-1" />
    </div>
  );
};

interface RelayEdgeData {
  active?: boolean;
  completed?: boolean;
  label?: string;
  accentHex?: string;
  isReflex?: boolean;
  animateMotion?: boolean;
}

const AgentRelayEdge: React.FC<EdgeProps> = ({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
}) => {
  const edgeData = (data || {}) as RelayEdgeData;
  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 14,
  });

  const strokeColor = edgeData.active
    ? edgeData.accentHex || '#315BFF'
    : edgeData.completed
    ? '#168463'
    : 'rgba(138, 139, 145, 0.32)';

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          stroke: strokeColor,
          strokeWidth: edgeData.active ? 2.4 : edgeData.completed ? 1.8 : 1.25,
          strokeDasharray: edgeData.active ? '6 5' : edgeData.isReflex ? '4 4' : undefined,
          transition: 'stroke 250ms ease, stroke-width 250ms ease',
        }}
        className={edgeData.active ? 'signal-edge' : undefined}
      />

      {/* Animated data packet traveling along the active handoff edge */}
      {edgeData.active && edgeData.animateMotion && (
        <circle r={4} fill={edgeData.accentHex || '#315BFF'} className="pointer-events-none">
          <animateMotion dur="1.15s" repeatCount="indefinite" path={edgePath} />
        </circle>
      )}

      {edgeData.active && edgeData.label && (
        <EdgeLabelRenderer>
          <div
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            }}
            className="nodrag nopan pointer-events-none absolute z-20 px-2 py-0.5 rounded-full bg-research-paper border border-research-blue/40 shadow-sm font-mono text-[9px] font-semibold text-research-blue whitespace-nowrap"
          >
            {edgeData.label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
};

const nodeTypes = {
  agentNode: AgentNetworkNode,
};

const edgeTypes = {
  relayEdge: AgentRelayEdge,
};

const PREVIEW_SEQUENCE: {
  agentId: AgentId | 'user';
  edgeId: string;
  caption: string;
}[] = [
  {
    agentId: 'user',
    edgeId: 'e-user-commander',
    caption: 'You issue one research directive → Mission Commander receives the command.',
  },
  {
    agentId: 'commander',
    edgeId: 'e-commander-scout',
    caption: 'Commander decomposes the question into angles and dispatches Web Scout.',
  },
  {
    agentId: 'scout',
    edgeId: 'e-scout-browser',
    caption: 'Web Scout filters authoritative sources and hands verified URLs to Browser Operative.',
  },
  {
    agentId: 'browser',
    edgeId: 'e-browser-archivist',
    caption: 'Browser Operative extracts JS tables & PDFs, passing documents to Vector Archivist.',
  },
  {
    agentId: 'archivist',
    edgeId: 'e-archivist-critic',
    caption: 'Vector Archivist indexes ChromaDB chunks and asks Dialectic Critic to audit coverage.',
  },
  {
    agentId: 'critic',
    edgeId: 'e-critic-verifier',
    caption: 'Dialectic Critic spots blindspots/tensions and hands refined evidence to Fact Verifier.',
  },
  {
    agentId: 'verifier',
    edgeId: 'e-verifier-synthesizer',
    caption: 'Fact Verifier grounds claims via NLI and delivers verified facts to Chief Synthesizer.',
  },
  {
    agentId: 'synthesizer',
    edgeId: '',
    caption: 'Chief Synthesizer compiles the continuous publication dossier & verified PDF.',
  },
];

const AgenticHeroGraphContent: React.FC<AgenticHeroGraphProps> = ({
  mode = 'preview',
  isResearching = false,
  isComplete = false,
  activeStepName,
  activeMessage,
  topic,
  draftTopic,
  depth = 'STANDARD',
  completedAgentIds = [],
  iteration = 1,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isCompact, setIsCompact] = useState(false);
  const [previewStepIdx, setPreviewStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const { fitView } = useReactFlow();
  const { isDark } = useTheme();

  // Listen for OS prefers-reduced-motion changes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const listener = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener?.('change', listener);
    return () => mq.removeEventListener?.('change', listener);
  }, []);

  // Auto-advance preview storyboard when in preview mode & playing
  useEffect(() => {
    if (mode !== 'preview' || !isPlaying || prefersReducedMotion) return;
    if (draftTopic && draftTopic.trim().length > 0) return;

    const timer = window.setInterval(() => {
      setPreviewStepIdx((prev) => (prev + 1) % PREVIEW_SEQUENCE.length);
    }, 2300);

    return () => window.clearInterval(timer);
  }, [mode, isPlaying, prefersReducedMotion, draftTopic]);

  // Responsive container width detection
  useEffect(() => {
    if (!containerRef.current) return;
    const checkWidth = (width: number) => setIsCompact(width < 640);
    checkWidth(containerRef.current.clientWidth);

    let rafId: number;
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => checkWidth(entry.contentRect.width));
      }
    });
    resizeObserver.observe(containerRef.current);
    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
    };
  }, []);

  // Smooth auto-fit on compact/desktop switch and window resize
  useEffect(() => {
    const timer = setTimeout(() => {
      fitView({ padding: isCompact ? 0.08 : 0.12, duration: 240 });
    }, 60);
    return () => clearTimeout(timer);
  }, [isCompact, fitView, mode]);

  useEffect(() => {
    let rafId: number;
    const handleWindowResize = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        fitView({ padding: isCompact ? 0.08 : 0.12, duration: 180 });
      });
    };
    window.addEventListener('resize', handleWindowResize);
    window.addEventListener('orientationchange', handleWindowResize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleWindowResize);
      window.removeEventListener('orientationchange', handleWindowResize);
    };
  }, [isCompact, fitView]);

  // Determine active agent & edge based on mode
  const liveActiveAgent = useMemo(() => {
    if (mode !== 'live') return null;
    if (isComplete) return AGENT_SQUAD[6];
    return resolveAgentForStep(activeStepName);
  }, [mode, isComplete, activeStepName]);

  const currentPreview = PREVIEW_SEQUENCE[previewStepIdx];
  const hasDraft = Boolean(draftTopic && draftTopic.trim().length > 0);

  const activeKey: string = useMemo(() => {
    if (mode === 'live') {
      if (isComplete) return 'synthesizer';
      return liveActiveAgent?.id || 'commander';
    }
    if (hasDraft) return 'user';
    return currentPreview.agentId;
  }, [mode, isComplete, liveActiveAgent, hasDraft, currentPreview]);

  const completedSet = useMemo(() => {
    const set = new Set<string>(completedAgentIds);
    if (mode === 'live' && isComplete) {
      set.add('user');
      AGENT_SQUAD.forEach((a) => {
        if (depth !== 'QUICK' || a.id !== 'critic') {
          set.add(a.id);
        }
      });
    } else if (mode === 'live') {
      set.add('user');
    } else if (!hasDraft) {
      for (let i = 0; i < previewStepIdx; i++) {
        set.add(PREVIEW_SEQUENCE[i].agentId);
      }
    }
    return set;
  }, [mode, isComplete, completedAgentIds, depth, hasDraft, previewStepIdx]);

  const nodes: Node[] = useMemo(() => {
    const resolveStatus = (key: string): AgentNodeData['status'] => {
      if (key === 'critic' && depth === 'QUICK' && mode === 'live') return 'skipped';
      if (mode === 'live' && isComplete) return 'done';
      if (activeKey === key) return 'active';
      if (completedSet.has(key)) return 'done';
      return 'standby';
    };

    // Coordinate layout: Clean 2-row serpentine squad flow on desktop, compact 2-col grid on mobile
    const pos = isCompact
      ? {
          user: { x: 10, y: 12 },
          commander: { x: 162, y: 12 },
          scout: { x: 162, y: 104 },
          browser: { x: 10, y: 104 },
          archivist: { x: 10, y: 196 },
          critic: { x: 162, y: 196 },
          verifier: { x: 162, y: 288 },
          synthesizer: { x: 10, y: 288 },
        }
      : {
          user: { x: 16, y: 22 },
          commander: { x: 220, y: 22 },
          scout: { x: 424, y: 22 },
          browser: { x: 628, y: 22 },
          archivist: { x: 628, y: 158 },
          critic: { x: 424, y: 158 },
          verifier: { x: 220, y: 158 },
          synthesizer: { x: 16, y: 158 },
        };

    const userSubtext =
      mode === 'live' && topic
        ? `"${topic.slice(0, 26)}${topic.length > 26 ? '…' : ''}"`
        : hasDraft && draftTopic
        ? `"${draftTopic.slice(0, 26)}${draftTopic.length > 26 ? '…' : ''}"`
        : 'Prompt & Depth Mode';

    const userNode: Node = {
      id: 'user',
      type: 'agentNode',
      position: pos.user,
      data: {
        agentKey: 'user',
        code: 'CMD-00',
        label: 'Your Command',
        role: 'Research Directive',
        subText: userSubtext,
        status: mode === 'live' ? 'done' : hasDraft ? 'active' : resolveStatus('user'),
        accentHex: isDark ? '#6C8CFF' : '#315BFF',
        compact: isCompact,
        selected: selectedAgentId === 'user',
      },
    };

    const agentNodes: Node[] = AGENT_SQUAD.map((agent) => {
      const isCurrentlyActive = activeKey === agent.id && !(mode === 'live' && isComplete);
      return {
        id: agent.id,
        type: 'agentNode',
        position: pos[agent.id],
        data: {
          agentKey: agent.id,
          code: agent.code,
          label: agent.shortLabel,
          role: agent.role,
          subText:
            isCurrentlyActive && mode === 'live' && activeMessage
              ? activeMessage
              : agent.role,
          status: resolveStatus(agent.id),
          accentHex: isDark ? agent.accentDarkHex : agent.accentHex,
          compact: isCompact,
          selected: selectedAgentId === agent.id,
        },
      };
    });

    return [userNode, ...agentNodes];
  }, [
    isCompact,
    mode,
    topic,
    hasDraft,
    draftTopic,
    activeKey,
    isComplete,
    completedSet,
    depth,
    isDark,
    activeMessage,
    selectedAgentId,
  ]);

  const edges: Edge[] = useMemo(() => {
    const animateMotion = !prefersReducedMotion && (mode === 'live' ? !isComplete : isPlaying);
    const activeEdgeId =
      mode === 'live'
        ? activeKey === 'commander'
          ? 'e-user-commander'
          : activeKey === 'scout'
          ? iteration > 1 && (activeStepName || '').toUpperCase().includes('ITERATION')
            ? 'e-critic-scout-reflex'
            : 'e-commander-scout'
          : activeKey === 'browser'
          ? 'e-scout-browser'
          : activeKey === 'archivist'
          ? 'e-browser-archivist'
          : activeKey === 'critic'
          ? 'e-archivist-critic'
          : activeKey === 'verifier'
          ? 'e-critic-verifier'
          : activeKey === 'synthesizer' && !isComplete
          ? 'e-verifier-synthesizer'
          : ''
        : hasDraft
        ? 'e-user-commander'
        : currentPreview.edgeId;

    const specs: {
      id: string;
      source: string;
      target: string;
      label: string;
      accent: string;
      sourceHandle?: string;
      targetHandle?: string;
      isReflex?: boolean;
    }[] = [
      {
        id: 'e-user-commander',
        source: 'user',
        target: 'commander',
        label: 'Directive',
        accent: '#315BFF',
      },
      {
        id: 'e-commander-scout',
        source: 'commander',
        target: 'scout',
        label: 'Query Matrix',
        accent: '#0EA5E9',
      },
      {
        id: 'e-scout-browser',
        source: 'scout',
        target: 'browser',
        label: 'Verified URLs',
        accent: '#8B5CF6',
      },
      {
        id: 'e-browser-archivist',
        source: 'browser',
        target: 'archivist',
        sourceHandle: isCompact ? 'b' : 'b',
        targetHandle: isCompact ? 't' : 't',
        label: 'Evidence Docs',
        accent: '#14B8A6',
      },
      {
        id: 'e-archivist-critic',
        source: 'archivist',
        target: 'critic',
        label: 'Vector Passages',
        accent: '#C88A16',
      },
      {
        id: 'e-critic-scout-reflex',
        source: 'critic',
        target: 'scout',
        sourceHandle: 't',
        targetHandle: 'b',
        label: 'Gap Reflex Loop',
        accent: '#C88A16',
        isReflex: true,
      },
      {
        id: 'e-critic-verifier',
        source: 'critic',
        target: 'verifier',
        label: 'Audit & Tensions',
        accent: '#168463',
      },
      {
        id: 'e-verifier-synthesizer',
        source: 'verifier',
        target: 'synthesizer',
        label: 'Grounded Claims',
        accent: '#D85D4A',
      },
    ];

    return specs.map((s) => {
      const isEdgeActive = s.id === activeEdgeId && (mode === 'live' ? !isComplete : true);
      const isCompleted = completedSet.has(s.source) && completedSet.has(s.target) && !s.isReflex;

      return {
        id: s.id,
        source: s.source,
        target: s.target,
        sourceHandle: s.sourceHandle,
        targetHandle: s.targetHandle,
        type: 'relayEdge',
        data: {
          active: isEdgeActive,
          completed: isCompleted,
          label: s.label,
          accentHex: s.accent,
          isReflex: s.isReflex,
          animateMotion,
        },
      };
    });
  }, [
    prefersReducedMotion,
    mode,
    isComplete,
    isPlaying,
    activeKey,
    iteration,
    activeStepName,
    hasDraft,
    currentPreview.edgeId,
    isCompact,
    completedSet,
  ]);

  const inspectedAgent = useMemo(() => {
    if (!selectedAgentId) return null;
    if (selectedAgentId === 'user') {
      return {
        code: 'CMD-00',
        name: 'Your Research Command',
        description:
          'Enter any question and select depth. Mission Commander receives your directive and orchestrates the squad.',
        outputArtifact: 'Mission Prompt & Depth Preset',
      };
    }
    return AGENT_SQUAD.find((a) => a.id === selectedAgentId) || null;
  }, [selectedAgentId]);

  const storyCaption = useMemo(() => {
    if (inspectedAgent) {
      return `${inspectedAgent.code} · ${inspectedAgent.name}: ${inspectedAgent.description}`;
    }
    if (mode === 'live') {
      if (isComplete) {
        return 'All specialized agents completed handoffs — Chief Synthesizer delivered your verified dossier.';
      }
      const curr = liveActiveAgent || AGENT_SQUAD[0];
      return `${curr.code} · ${curr.name} is active: ${activeMessage || curr.description}`;
    }
    if (hasDraft) {
      return `Armed for dispatch: "${draftTopic?.trim()}" → Press BEGIN RESEARCH to brief Mission Commander.`;
    }
    return currentPreview.caption;
  }, [inspectedAgent, mode, isComplete, liveActiveAgent, activeMessage, hasDraft, draftTopic, currentPreview]);

  return (
    <div
      ref={containerRef}
      className="relative w-full rounded-2xl border border-research-border bg-research-paper/85 overflow-hidden shadow-card min-w-0"
    >
      {/* Header Bar */}
      <div className="flex items-center justify-between gap-2 px-3.5 sm:px-4 py-2.5 border-b border-research-borderLight bg-research-surface/60">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isComplete
                ? 'bg-research-green'
                : isResearching || (mode === 'preview' && isPlaying)
                ? 'bg-research-blue animate-pulse-glow'
                : 'bg-research-muted'
            }`}
          />
          <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-wider text-research-ink font-semibold truncate">
            {mode === 'live'
              ? `Live Multi-Agent Relay • Pass ${iteration}`
              : 'Autonomous Multi-Agent Relay Topology'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {selectedAgentId && (
            <button
              type="button"
              onClick={() => setSelectedAgentId(null)}
              className="px-2 py-1 rounded-md text-[10px] font-mono font-semibold text-research-secondary hover:text-research-primary bg-research-paper border border-research-borderLight"
            >
              Reset Focus
            </button>
          )}
          {mode === 'preview' && !prefersReducedMotion && (
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-research-paper border border-research-border text-[10px] font-mono font-semibold text-research-secondary hover:text-research-primary hover:border-research-blue/50 transition-colors min-h-[28px]"
              aria-label={isPlaying ? 'Pause agent relay animation' : 'Play agent relay animation'}
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3 h-3" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3 h-3" />
                  <span>Play</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* React Flow Relay Canvas */}
      <div className="relative w-full h-[350px] sm:h-[310px] agentic-canvas-surface">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          fitView
          fitViewOptions={{ padding: isCompact ? 0.08 : 0.12 }}
          onNodeClick={(_, node) =>
            setSelectedAgentId((prev) => (prev === node.id ? null : node.id))
          }
          proOptions={{ hideAttribution: true }}
          zoomOnScroll={false}
          panOnScroll={false}
          panOnDrag={!isCompact}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={true}
          preventScrolling={false}
          minZoom={0.45}
          maxZoom={1.35}
        >
          <Background
            variant={BackgroundVariant.Dots}
            gap={20}
            size={1}
            color={isDark ? '#2B2E38' : '#D4D1C7'}
          />
        </ReactFlow>
      </div>

      {/* Bottom Narrative Story Ticker */}
      <div className="px-3.5 sm:px-4 py-2.5 border-t border-research-borderLight bg-research-paper flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-research-blue/10 text-research-blue shrink-0">
            {inspectedAgent ? 'AGENT BRIEF' : mode === 'live' ? 'RELAY LIVE' : 'STORY PREVIEW'}
          </span>
          <p className="font-body text-xs text-research-primary truncate sm:whitespace-normal">
            {storyCaption}
          </p>
        </div>
        <span className="font-mono text-[10px] text-research-muted shrink-0">
          Click any agent to inspect role
        </span>
      </div>
    </div>
  );
};

export const AgenticHeroGraph: React.FC<AgenticHeroGraphProps> = (props) => {
  return (
    <ReactFlowProvider>
      <AgenticHeroGraphContent {...props} />
    </ReactFlowProvider>
  );
};
