/**
 * Multi-Agent Squad Definition & Storyboard Mapping.
 * Maps real backend pipeline stages (ResearchOrchestrator SSE step_names)
 * into distinct autonomous agents with clear handoff narratives.
 */

import type { ResearchDepth } from '../types/research';

export type AgentId =
  | 'commander'
  | 'scout'
  | 'browser'
  | 'archivist'
  | 'critic'
  | 'verifier'
  | 'synthesizer';

export interface AgentProfile {
  id: AgentId;
  code: string;
  name: string;
  role: string;
  shortLabel: string;
  accentHex: string;
  accentDarkHex: string;
  badgeBgClass: string;
  badgeTextClass: string;
  ringClass: string;
  handoffVerb: string;
  outputArtifact: string;
  description: string;
  /** Which backend step_name substrings activate this agent */
  stepMatchers: string[];
  /** Default depth availability */
  activeInDepths: ResearchDepth[];
}

export const AGENT_SQUAD: AgentProfile[] = [
  {
    id: 'commander',
    code: 'AGT-01',
    name: 'Mission Commander',
    role: 'Planner & Strategist',
    shortLabel: 'Commander',
    accentHex: '#315BFF',
    accentDarkHex: '#6C8CFF',
    badgeBgClass: 'bg-research-blue/12 border-research-blue/30',
    badgeTextClass: 'text-research-blue',
    ringClass: 'ring-research-blue/35 border-research-blue',
    handoffVerb: 'Dispatched mission angles to',
    outputArtifact: 'Research Plan & Query Matrix',
    description: 'Receives your prompt, decomposes it into orthogonal dimensions, and briefs the discovery squad.',
    stepMatchers: ['INIT', 'PLAN', 'UNDERSTAND', 'QUERY', 'EXPLORE'],
    activeInDepths: ['QUICK', 'STANDARD', 'DEEP'],
  },
  {
    id: 'scout',
    code: 'AGT-02',
    name: 'Web Scout',
    role: 'Search & Authority Filter',
    shortLabel: 'Scout',
    accentHex: '#0EA5E9',
    accentDarkHex: '#38BDF8',
    badgeBgClass: 'bg-sky-500/12 border-sky-500/30',
    badgeTextClass: 'text-sky-600 dark:text-sky-400',
    ringClass: 'ring-sky-500/35 border-sky-500',
    handoffVerb: 'Passed high-authority URLs to',
    outputArtifact: 'Tier-Scored Candidate Sources',
    description: 'Sweeps Tavily multi-query search, deduplicates URLs, and scores institutional source credibility.',
    stepMatchers: ['SEARCH', 'TAVILY', 'EVAL', 'ITERATION'],
    activeInDepths: ['QUICK', 'STANDARD', 'DEEP'],
  },
  {
    id: 'browser',
    code: 'AGT-03',
    name: 'Browser Operative',
    role: 'Playwright, HTTP & PDF',
    shortLabel: 'Browser',
    accentHex: '#8B5CF6',
    accentDarkHex: '#A78BFA',
    badgeBgClass: 'bg-violet-500/12 border-violet-500/30',
    badgeTextClass: 'text-violet-600 dark:text-violet-400',
    ringClass: 'ring-violet-500/35 border-violet-500',
    handoffVerb: 'Delivered extracted documents to',
    outputArtifact: 'DOM Tables, PDFs & Primary Text',
    description: 'Routes URLs across HTTP, PyMuPDF, and headless Chromium to expand accordions and capture tables.',
    stepMatchers: ['SCRAP', 'PLAYWRIGHT', 'ACQUISITION', 'BROWSER'],
    activeInDepths: ['QUICK', 'STANDARD', 'DEEP'],
  },
  {
    id: 'archivist',
    code: 'AGT-04',
    name: 'Vector Archivist',
    role: 'Chunker & ChromaDB Memory',
    shortLabel: 'Archivist',
    accentHex: '#14B8A6',
    accentDarkHex: '#2DD4BF',
    badgeBgClass: 'bg-teal-500/12 border-teal-500/30',
    badgeTextClass: 'text-teal-600 dark:text-teal-400',
    ringClass: 'ring-teal-500/35 border-teal-500',
    handoffVerb: 'Indexed semantic chunks for',
    outputArtifact: 'Session-Isolated Vector Space',
    description: 'Segments documents while keeping tables intact, generates dense embeddings, and retrieves top passages.',
    stepMatchers: ['EMBED', 'CHUNK', 'CHROMA', 'RETR'],
    activeInDepths: ['QUICK', 'STANDARD', 'DEEP'],
  },
  {
    id: 'critic',
    code: 'AGT-05',
    name: 'Dialectic Critic',
    role: 'Gap Reflex & Debate',
    shortLabel: 'Critic',
    accentHex: '#C88A16',
    accentDarkHex: '#FBBF24',
    badgeBgClass: 'bg-research-warningLight border-research-warning/35',
    badgeTextClass: 'text-research-warning',
    ringClass: 'ring-research-warning/40 border-research-warning',
    handoffVerb: 'Audited blindspots & tensions for',
    outputArtifact: 'Coverage Audit & Tension Matrix',
    description: 'Audits dimensional coverage (<45% triggers a Scout reflex loop) and isolates empirical disagreements.',
    stepMatchers: ['GAP', 'CONTRA', 'DEBATE'],
    activeInDepths: ['STANDARD', 'DEEP'],
  },
  {
    id: 'verifier',
    code: 'AGT-06',
    name: 'Fact Verifier',
    role: 'NLI Evidence Judge',
    shortLabel: 'Verifier',
    accentHex: '#168463',
    accentDarkHex: '#34D399',
    badgeBgClass: 'bg-research-greenLight border-research-green/35',
    badgeTextClass: 'text-research-green',
    ringClass: 'ring-research-green/40 border-research-green',
    handoffVerb: 'Sent grounded claim matrix to',
    outputArtifact: '5-Tier NLI Support Matrix',
    description: 'Extracts atomic factual assertions and cross-examines each claim against retrieved ChromaDB chunks.',
    stepMatchers: ['CLAIM', 'VERIF'],
    activeInDepths: ['QUICK', 'STANDARD', 'DEEP'],
  },
  {
    id: 'synthesizer',
    code: 'AGT-07',
    name: 'Chief Synthesizer',
    role: 'Dossier & PDF Architect',
    shortLabel: 'Synthesizer',
    accentHex: '#D85D4A',
    accentDarkHex: '#F87171',
    badgeBgClass: 'bg-research-coralLight border-research-coral/35',
    badgeTextClass: 'text-research-coral',
    ringClass: 'ring-research-coral/40 border-research-coral',
    handoffVerb: 'Compiled verified dossier for',
    outputArtifact: 'Publication Dossier & PDF',
    description: 'Authors the structured narrative report, computes the 5-factor confidence score, and compiles the PDF.',
    stepMatchers: ['SYNTH', 'CONF', 'REPORT', 'COMPLETE'],
    activeInDepths: ['QUICK', 'STANDARD', 'DEEP'],
  },
];

export function resolveAgentForStep(stepName?: string): AgentProfile {
  if (!stepName) return AGENT_SQUAD[0];
  const upper = stepName.toUpperCase();

  // Specific priority ordering so SYNTHESIZER doesn't match generic tokens and ITERATION maps cleanly
  if (upper.includes('COMPLETE') || upper.includes('SYNTH') || upper.includes('CONF') || upper.includes('REPORT')) {
    return AGENT_SQUAD[6]; // Synthesizer
  }
  if (upper.includes('CLAIM') || upper.includes('VERIF')) {
    return AGENT_SQUAD[5]; // Verifier
  }
  if (upper.includes('GAP') || upper.includes('CONTRA') || upper.includes('DEBATE')) {
    return AGENT_SQUAD[4]; // Critic
  }
  if (upper.includes('EMBED') || upper.includes('RETR') || upper.includes('CHROMA') || upper.includes('CHUNK')) {
    return AGENT_SQUAD[3]; // Archivist
  }
  if (upper.includes('PLAYWRIGHT') || upper.includes('SCRAP') || upper.includes('ACQUISITION') || upper.includes('BROWSER')) {
    return AGENT_SQUAD[2]; // Browser
  }
  if (upper.includes('SEARCH') || upper.includes('EVAL') || upper.includes('TAVILY') || upper.includes('ITERATION')) {
    return AGENT_SQUAD[1]; // Scout
  }
  return AGENT_SQUAD[0]; // Commander
}

export function getAgentById(id: AgentId): AgentProfile {
  return AGENT_SQUAD.find((a) => a.id === id) || AGENT_SQUAD[0];
}

export function getActiveSquadForDepth(depth: ResearchDepth): AgentProfile[] {
  return AGENT_SQUAD.filter((agent) => agent.activeInDepths.includes(depth));
}
