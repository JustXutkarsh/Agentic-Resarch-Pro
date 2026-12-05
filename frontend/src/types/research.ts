/**
 * Type definitions for Agentic Research PRO.
 * Aligned with backend ResearchResult.to_dict() & SSE event schemas.
 */

export type ResearchDepth = 'QUICK' | 'STANDARD' | 'DEEP';

export interface ResearchPlan {
  main_question?: string;
  sub_questions?: string[];
  research_dimensions: string[];
  search_queries: string[];
  target_perspectives?: string[];
  methodology_summary?: string;
}

export interface ResearchGap {
  missing_dimension?: string;
  dimension?: string;
  reason: string;
  priority?: string;
  suggested_query?: string;
  follow_up_query?: string;
  coverage_score?: number;
  status?: string;
}

export interface ClaimVerification {
  claim: string;
  support_label?: string;
  support_score?: number;
  score: number;
  verification_status: string;
  supporting_evidence: string;
  reasoning?: string;
  evidence_chunks?: string[];
  evidence_snippets?: string[];
  source_urls?: string[];
  source_count?: number;
  claim_type?: string;
  authority_tier?: number | null;
  is_roadmap_target?: boolean;
  confidence_label?: string;
}

export interface Contradiction {
  topic?: string;
  perspective_a: string;
  perspective_b: string;
  supporting_sources_a?: string[];
  supporting_sources_b?: string[];
  resolution?: string;
  divergence_type?: string;
  scope_difference?: string;
  timeframe_a?: string;
  timeframe_b?: string;
  // Legacy optional fields
  tension_point?: string;
  severity?: string;
}

export interface ResearchConfidence {
  overall_score: number;
  source_quality?: number;
  evidence_coverage?: number;
  claim_support?: number;
  source_agreement?: number;
  research_completeness?: number;
  category_scores?: Record<string, number>;
  explanation: string;
  limitations?: string;
}

export interface ResearchMetrics {
  session_id: string;
  topic: string;
  depth: string;
  start_time?: string;
  end_time?: string;
  execution_time_seconds: number;
  generated_queries: number;
  total_sources_found?: number;
  duplicate_sources_removed?: number;
  sources_accepted: number;
  sources_rejected: number;
  scraping_failures?: number;
  research_iterations: number;
  total_documents?: number;
  total_chunks?: number;
  retrieved_evidence_chunks?: number;
  research_gaps?: number;
  claims_analyzed?: number;
  supported_claims?: number;
  weakly_supported_claims?: number;
  contradictions_detected?: number;
  llm_calls_made?: number;
  http_acquisitions?: number;
  pdf_acquisitions?: number;
  playwright_acquisitions?: number;
  successful_playwright_acquisitions?: number;
  failed_playwright_acquisitions?: number;
  pages_visited?: number;
  evidence_documents_acquired?: number;
  llm_model?: string;
  llm_provider?: string;
  embedding_model?: string;
  app_version?: string;
  // Legacy optional fields
  sources_evaluated?: number;
  scraped_pages?: number;
  extracted_chunks?: number;
  identified_gaps?: number;
  verified_claims?: number;
  detected_contradictions?: number;
}

export interface SourceEvaluation {
  authority_score: number;
  relevance_score: number;
  recency_score: number;
  evidence_quality_score: number;
  reputation_score: number;
  overall_score: number;
  recency_unknown?: boolean;
  explanation?: string;
  tier?: number;
  source_type?: string;
}

export interface AcceptedSource {
  title?: string;
  url?: string;
  snippet?: string;
  published_date?: string;
  domain?: string;
  source_domain?: string;
  source_score?: number;
  tier?: number;
  source_type?: string;
  evaluation?: SourceEvaluation;
}

export interface ResearchResultData {
  session_id: string;
  topic: string;
  depth: ResearchDepth;
  plan?: ResearchPlan;
  report: string;
  sources_accepted: number;
  sources_rejected: number;
  sources?: AcceptedSource[];
  gaps?: ResearchGap[];
  claims?: ClaimVerification[];
  contradictions?: Contradiction[];
  confidence?: ResearchConfidence;
  metrics?: ResearchMetrics;
  pdf_path?: string;
  pdf_page_count?: number;
  pdf_size_bytes?: number;
}

export interface ProgressEvent {
  type: 'progress' | 'complete' | 'error';
  step_name: string;
  pct: number;
  clock_time: string;
  elapsed_sec: number;
  elapsed_str: string;
  friendly_message: string;
  details?: string;
  metrics?: {
    sources: number;
    perspectives: number;
    evidence: number;
    iterations: number;
  };
  result?: ResearchResultData;
  pdf_url?: string;
  error?: string;
  status: 'running' | 'complete' | 'error';
}
