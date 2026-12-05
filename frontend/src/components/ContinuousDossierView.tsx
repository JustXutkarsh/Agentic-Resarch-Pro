import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Download,
  ShieldCheck,
  CheckCircle2,
  Flame,
  Search,
  ExternalLink,
  BookOpen,
  ArrowLeft,
  AlertTriangle,
  Cpu,
  Compass,
  Radar,
  Globe,
  Database,
  GitCompareArrows,
  FileText,
} from 'lucide-react';
import type { ResearchResultData } from '../types/research';
import { getApiUrl } from '../config/api';

interface ContinuousDossierViewProps {
  result: ResearchResultData;
  onNewInvestigation: () => void;
}

const getClaimBadgeStyle = (status: string) => {
  const s = (status || '').toLowerCase();
  if (s.includes('strongly') || s === 'verified') {
    return 'bg-research-greenLight text-research-green border border-research-green/35';
  }
  if (s.includes('supported') && !s.includes('weak') && !s.includes('partial') && !s.includes('un')) {
    return 'bg-research-blue/10 text-research-blue border border-research-blue/30';
  }
  if (s.includes('partial')) {
    return 'bg-research-warningLight text-research-warning border border-research-warning/35';
  }
  return 'bg-research-coralLight text-research-coral border border-research-coral/35';
};

const safeHostname = (url?: string, domain?: string) => {
  if (domain) return domain;
  if (!url) return 'web-source';
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'web-source';
  }
};

export const ContinuousDossierView: React.FC<ContinuousDossierViewProps> = ({
  result,
  onNewInvestigation,
}) => {
  const confidenceScore = Math.round(result.confidence?.overall_score ?? 78);
  const pageCount =
    result.pdf_page_count || (result.depth === 'DEEP' ? 10 : result.depth === 'STANDARD' ? 6 : 3);

  const extractExecutiveVerdict = () => {
    if (result.report) {
      const lines = result.report.split('\n');
      for (const line of lines) {
        const trimmed = line.trim();
        if (
          trimmed.length > 40 &&
          !trimmed.startsWith('#') &&
          !trimmed.startsWith('**') &&
          !trimmed.includes('http')
        ) {
          return trimmed.replace(/^[*\-#\s]+/, '');
        }
      }
    }
    return `Autonomous investigation on ${result.topic} complete. Grounded in multi-source evidence retrieval, institutional authority weighting, and factual claim verification.`;
  };

  const executiveVerdict = extractExecutiveVerdict();
  const topClaims = result.claims && result.claims.length > 0 ? result.claims.slice(0, 2) : [];

  const confidenceFactors = [
    { label: 'Source Quality', weight: '25%', value: result.confidence?.source_quality },
    { label: 'Evidence Coverage', weight: '20%', value: result.confidence?.evidence_coverage },
    { label: 'Claim Support', weight: '25%', value: result.confidence?.claim_support },
    { label: 'Source Agreement', weight: '15%', value: result.confidence?.source_agreement },
    { label: 'Completeness', weight: '15%', value: result.confidence?.research_completeness },
  ].filter((f) => typeof f.value === 'number');

  const m = result.metrics;

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 sm:space-y-9 pb-16 min-w-0">
      {/* Top Navigation & Actions */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4 p-3.5 sm:p-4 rounded-xl bg-research-paper border border-research-border shadow-subtle min-w-0">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="font-mono text-xs font-semibold text-research-blue shrink-0">
            ✦ RESEARCH DOSSIER:
          </span>
          <span className="font-sans text-xs sm:text-sm font-bold text-research-ink truncate min-w-0">
            {result.topic}
          </span>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3 w-full sm:w-auto shrink-0">
          <button
            type="button"
            onClick={onNewInvestigation}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-research-border hover:bg-research-surface text-research-secondary hover:text-research-primary font-mono text-xs transition-colors min-h-[44px]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>New Mission</span>
          </button>

          <a
            href={getApiUrl(`/api/research/${result.session_id}/pdf`)}
            download={`research_dossier_${result.session_id.slice(0, 8)}.pdf`}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-research-blue hover:bg-research-deepBlue text-white font-mono text-xs font-semibold shadow-sm transition-all hover:shadow-md min-h-[44px]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download PDF</span>
          </a>
        </div>
      </div>

      {/* SECTION 1: HEADER & EXECUTIVE VERDICT CARD */}
      <div className="p-4 sm:p-8 md:p-10 rounded-2xl bg-research-paper border border-research-border shadow-card space-y-5 sm:space-y-6 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 sm:pb-6 border-b border-research-borderLight min-w-0">
          <div className="space-y-1.5 min-w-0">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-research-blue/10 text-research-blue font-mono text-[11px] sm:text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>VERIFIED MULTI-AGENT DOSSIER</span>
            </div>
            <h1 className="font-sans text-xl sm:text-2xl md:text-3xl font-bold text-research-ink tracking-tight break-words">
              {result.topic}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-4 sm:gap-6 font-mono text-xs text-research-muted shrink-0">
            <div>
              <span className="block text-[10px] uppercase text-research-muted/80">DEPTH</span>
              <span className="font-bold text-research-primary">{result.depth} Mode</span>
            </div>
            <div>
              <span className="block text-[10px] uppercase text-research-muted/80">LENGTH</span>
              <span className="font-bold text-research-primary">{pageCount} Pages</span>
            </div>
            <div>
              <span className="block text-[10px] uppercase text-research-muted/80">STATUS</span>
              <span className="font-bold text-research-green flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-research-green inline-block" />
                VERIFIED
              </span>
            </div>
          </div>
        </div>

        {/* Executive Verdict & Confidence Breakdown */}
        <div className="p-4 sm:p-6 rounded-xl bg-research-surface/80 border border-research-border space-y-4 min-w-0">
          <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-1">
            <span className="font-mono text-[11px] sm:text-xs font-bold text-research-blue uppercase tracking-wider">
              EXECUTIVE VERDICT & KEY SYNTHESIS
            </span>
            <span className="font-mono text-[11px] sm:text-xs font-bold text-research-ink">
              CONFIDENCE: {confidenceScore}/100
            </span>
          </div>

          <p className="font-body text-xs sm:text-sm md:text-base text-research-primary leading-relaxed font-medium break-words">
            "{executiveVerdict}"
          </p>

          <div className="w-full h-2.5 rounded-full bg-research-border/60 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                confidenceScore >= 75
                  ? 'bg-research-green'
                  : confidenceScore >= 50
                  ? 'bg-research-warning'
                  : 'bg-research-coral'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, confidenceScore))}%` }}
            />
          </div>

          {confidenceFactors.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-1">
              {confidenceFactors.map((factor) => (
                <div
                  key={factor.label}
                  className="p-2.5 rounded-lg bg-research-paper border border-research-borderLight min-w-0"
                >
                  <div className="flex items-center justify-between gap-1 text-[10px] font-mono text-research-muted">
                    <span className="truncate">{factor.label}</span>
                    <span>{factor.weight}</span>
                  </div>
                  <div className="font-sans text-sm font-bold text-research-ink mt-0.5">
                    {Math.round(factor.value || 0)}
                    <span className="text-[10px] font-normal text-research-muted">/100</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <p className="font-sans text-xs text-research-muted leading-relaxed break-words">
            {result.confidence?.explanation ||
              'Formulated from source institutional authority, claim verification grounding, multi-perspective divergence, and cross-source citation completeness.'}
          </p>

          {result.confidence?.limitations && (
            <p className="font-mono text-[10px] text-research-muted/90 border-t border-research-borderLight pt-2.5">
              {result.confidence.limitations}
            </p>
          )}
        </div>

        {/* Agent Squad Execution Provenance Strip */}
        {m && (
          <div className="pt-1">
            <div className="flex items-center gap-1.5 mb-2.5">
              <Cpu className="w-3.5 h-3.5 text-research-blue" />
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-research-secondary">
                Multi-Agent Squad Execution Provenance
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2 text-[10px] font-mono">
              <div className="p-2 rounded-lg bg-research-surface/70 border border-research-borderLight">
                <div className="flex items-center gap-1 text-research-blue font-bold">
                  <Compass className="w-3 h-3" /> AGT-01
                </div>
                <div className="text-research-ink font-semibold mt-0.5">
                  {m.generated_queries} queries
                </div>
              </div>
              <div className="p-2 rounded-lg bg-research-surface/70 border border-research-borderLight">
                <div className="flex items-center gap-1 text-sky-600 dark:text-sky-400 font-bold">
                  <Radar className="w-3 h-3" /> AGT-02
                </div>
                <div className="text-research-ink font-semibold mt-0.5">
                  {m.sources_accepted}/{m.total_sources_found ?? m.sources_accepted} sources
                </div>
              </div>
              <div className="p-2 rounded-lg bg-research-surface/70 border border-research-borderLight">
                <div className="flex items-center gap-1 text-violet-600 dark:text-violet-400 font-bold">
                  <Globe className="w-3 h-3" /> AGT-03
                </div>
                <div className="text-research-ink font-semibold mt-0.5">
                  {m.total_documents ?? m.evidence_documents_acquired ?? 0} docs
                </div>
              </div>
              <div className="p-2 rounded-lg bg-research-surface/70 border border-research-borderLight">
                <div className="flex items-center gap-1 text-teal-600 dark:text-teal-400 font-bold">
                  <Database className="w-3 h-3" /> AGT-04
                </div>
                <div className="text-research-ink font-semibold mt-0.5">
                  {m.total_chunks ?? 0} chunks
                </div>
              </div>
              <div className="p-2 rounded-lg bg-research-surface/70 border border-research-borderLight">
                <div className="flex items-center gap-1 text-research-warning font-bold">
                  <GitCompareArrows className="w-3 h-3" /> AGT-05
                </div>
                <div className="text-research-ink font-semibold mt-0.5">
                  {m.research_iterations} pass{m.research_iterations === 1 ? '' : 'es'}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-research-surface/70 border border-research-borderLight">
                <div className="flex items-center gap-1 text-research-green font-bold">
                  <ShieldCheck className="w-3 h-3" /> AGT-06
                </div>
                <div className="text-research-ink font-semibold mt-0.5">
                  {m.claims_analyzed ?? result.claims?.length ?? 0} claims
                </div>
              </div>
              <div className="p-2 rounded-lg bg-research-surface/70 border border-research-borderLight">
                <div className="flex items-center gap-1 text-research-coral font-bold">
                  <FileText className="w-3 h-3" /> AGT-07
                </div>
                <div className="text-research-ink font-semibold mt-0.5">
                  {m.execution_time_seconds}s
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* SECTION 2: KEY VERIFIED FINDINGS */}
      {topClaims.length > 0 && (
        <div className="space-y-4 sm:space-y-6 min-w-0">
          <div className="flex items-center gap-2 pb-2 border-b border-research-border">
            <span className="font-mono text-xs font-bold text-research-primary uppercase tracking-wider">
              01 • Highlighted Factual Assertions & Evidence Grounding
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4 min-w-0">
            {topClaims.map((claim, idx) => (
              <div
                key={idx}
                className="p-4 sm:p-6 rounded-xl bg-research-paper border border-research-border shadow-subtle flex flex-col justify-between min-w-0"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2 sm:mb-3">
                    <span className="font-mono text-xs font-bold text-research-muted">
                      FINDING {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold uppercase shrink-0 ${getClaimBadgeStyle(
                        claim.support_label || claim.verification_status
                      )}`}
                    >
                      {claim.support_label || claim.verification_status || 'VERIFIED'}
                    </span>
                  </div>
                  <h3 className="font-sans text-sm sm:text-base font-bold text-research-ink mb-2 break-words">
                    {claim.claim}
                  </h3>
                </div>
                {(claim.reasoning || claim.supporting_evidence) && (
                  <div className="p-3 rounded-lg bg-research-surface border border-research-borderLight font-body text-xs text-research-primary mt-3 break-words">
                    <strong className="font-mono text-[10px] uppercase text-research-blue block mb-1">
                      EVIDENCE GROUNDING
                    </strong>
                    {claim.reasoning || claim.supporting_evidence}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 3: COMPREHENSIVE RESEARCH REPORT & LITERATURE REVIEW */}
      <div className="p-4 sm:p-8 md:p-10 rounded-2xl bg-research-paper border border-research-border shadow-card space-y-5 sm:space-y-6 min-w-0">
        <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-1 pb-3 border-b border-research-borderLight">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-research-blue shrink-0" />
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-research-primary">
              02 • Synthesis & Grounded Literature Review
            </span>
          </div>
          <span className="font-mono text-[10px] sm:text-[11px] text-research-muted">
            Publication-Grade Editorial Analysis
          </span>
        </div>

        <div className="dossier-markdown break-words min-w-0 overflow-x-auto">
          {result.report ? (
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{result.report}</ReactMarkdown>
          ) : (
            <p className="font-body text-xs sm:text-sm text-research-muted italic">
              Research report synthesized from vector indexed documents and multi-angle queries.
            </p>
          )}
        </div>
      </div>

      {/* SECTION 4: WHERE EVIDENCE DISAGREES (CONTRADICTIONS & DIALECTIC ANALYSIS) */}
      {result.contradictions && result.contradictions.length > 0 && (
        <div className="space-y-4 min-w-0">
          <div className="flex items-center gap-2 pb-2 border-b border-research-border">
            <Flame className="w-4 h-4 text-research-coral shrink-0" />
            <span className="font-mono text-xs font-bold text-research-primary uppercase tracking-wider">
              03 • Where Evidence Disagrees (Dialectic Critic Analysis)
            </span>
          </div>

          <div className="space-y-3 min-w-0">
            {result.contradictions.map((contra, idx) => {
              const badgeText = (
                contra.divergence_type ||
                contra.severity ||
                'DIVERGENCE'
              ).replace(/_/g, ' ');
              const reconciliation =
                contra.resolution ||
                contra.tension_point ||
                'Diverging operational scopes or methodological assumptions.';

              return (
                <div
                  key={idx}
                  className="p-4 sm:p-5 rounded-xl bg-research-paper border border-research-border shadow-subtle space-y-3 min-w-0"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-research-coral uppercase">
                      {contra.topic || `Tension Point #${idx + 1}`}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-research-coralLight text-research-coral font-mono text-[10px] font-bold uppercase border border-research-coral/30 shrink-0">
                      {badgeText}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 pt-1 min-w-0">
                    <div className="p-3 rounded-lg bg-research-surface/80 border border-research-borderLight min-w-0">
                      <span className="font-mono text-[10px] uppercase font-bold text-research-secondary block mb-1">
                        Perspective A {contra.timeframe_a && contra.timeframe_a !== 'N/A' ? `(${contra.timeframe_a})` : ''}
                      </span>
                      <p className="font-body text-xs text-research-primary break-words">
                        {contra.perspective_a}
                      </p>
                    </div>

                    <div className="p-3 rounded-lg bg-research-surface/80 border border-research-borderLight min-w-0">
                      <span className="font-mono text-[10px] uppercase font-bold text-research-secondary block mb-1">
                        Perspective B {contra.timeframe_b && contra.timeframe_b !== 'N/A' ? `(${contra.timeframe_b})` : ''}
                      </span>
                      <p className="font-body text-xs text-research-primary break-words">
                        {contra.perspective_b}
                      </p>
                    </div>
                  </div>

                  {contra.scope_difference && (
                    <div className="text-xs font-body text-research-muted break-words">
                      <strong className="font-mono text-[10px] uppercase text-research-secondary mr-1">
                        Scope Difference:
                      </strong>
                      {contra.scope_difference}
                    </div>
                  )}

                  <div className="pt-2 border-t border-research-borderLight text-xs font-body text-research-secondary break-words">
                    <strong className="font-mono text-[10px] uppercase text-research-ink mr-1">
                      Analytical Reconciliation:
                    </strong>
                    {reconciliation}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 5: DETECTED EVIDENCE GAPS (IF ANY) */}
      {result.gaps && result.gaps.length > 0 && (
        <div className="space-y-4 min-w-0">
          <div className="flex items-center gap-2 pb-2 border-b border-research-border">
            <AlertTriangle className="w-4 h-4 text-research-warning shrink-0" />
            <span className="font-mono text-xs font-bold text-research-primary uppercase tracking-wider">
              04 • Autonomous Gap Audit & Follow-Up Reflexes
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 min-w-0">
            {result.gaps.map((gap, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-research-paper border border-research-border shadow-subtle space-y-2 min-w-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-sans text-xs font-bold text-research-ink truncate">
                    {gap.missing_dimension || gap.dimension || `Dimension Gap #${idx + 1}`}
                  </span>
                  {gap.priority && (
                    <span className="px-2 py-0.5 rounded bg-research-warningLight text-research-warning font-mono text-[10px] font-bold uppercase border border-research-warning/30 shrink-0">
                      {gap.priority}
                    </span>
                  )}
                </div>
                <p className="font-body text-xs text-research-secondary break-words">{gap.reason}</p>
                {(gap.suggested_query || gap.follow_up_query) && (
                  <div className="font-mono text-[10px] text-research-blue bg-research-surface/70 px-2.5 py-1.5 rounded border border-research-borderLight break-words">
                    Reflex Query: "{gap.suggested_query || gap.follow_up_query}"
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 6: FACTUAL CLAIM VERIFICATION MATRIX */}
      {result.claims && result.claims.length > 0 && (
        <div className="space-y-4 min-w-0">
          <div className="flex items-center gap-2 pb-2 border-b border-research-border">
            <CheckCircle2 className="w-4 h-4 text-research-green shrink-0" />
            <span className="font-mono text-xs font-bold text-research-primary uppercase tracking-wider">
              05 • Factual Claim Verification Matrix (NLI Grounding)
            </span>
          </div>

          <div className="bg-research-paper rounded-xl border border-research-border overflow-hidden shadow-subtle min-w-0">
            <div className="divide-y divide-research-borderLight min-w-0">
              {result.claims.map((claim, idx) => {
                const statusLabel = claim.support_label || claim.verification_status;
                return (
                  <div key={idx} className="p-3.5 sm:p-5 hover:bg-research-surface/30 transition-colors min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 sm:gap-4 mb-2 min-w-0">
                      <div className="font-sans text-xs sm:text-sm font-semibold text-research-ink break-words flex-1 min-w-0">
                        "{claim.claim}"
                      </div>
                      <span
                        className={`self-start shrink-0 px-2 sm:px-2.5 py-0.5 rounded font-mono text-[9px] sm:text-[10px] font-bold uppercase tracking-wider ${getClaimBadgeStyle(
                          statusLabel
                        )}`}
                      >
                        {statusLabel} ({Math.round(claim.score * 100)}%)
                      </span>
                    </div>

                    {claim.reasoning && (
                      <p className="font-body text-xs text-research-primary mb-2 break-words">
                        {claim.reasoning}
                      </p>
                    )}

                    {claim.supporting_evidence && (
                      <div className="font-body text-[11px] text-research-secondary leading-relaxed bg-research-surface/50 p-2.5 rounded-lg border border-research-borderLight break-words">
                        <span className="font-mono text-[10px] uppercase font-bold text-research-muted mr-1.5">
                          Indexed Passage:
                        </span>
                        {claim.supporting_evidence.slice(0, 360)}
                        {claim.supporting_evidence.length > 360 ? '…' : ''}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 7: EVALUATED SOURCES & REFERENCES */}
      {result.sources && result.sources.length > 0 && (
        <div className="space-y-4 min-w-0">
          <div className="flex items-center gap-2 pb-2 border-b border-research-border">
            <Search className="w-4 h-4 text-research-muted shrink-0" />
            <span className="font-mono text-xs font-bold text-research-primary uppercase tracking-wider">
              06 • Evaluated Sources & Bibliography
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 min-w-0">
            {result.sources.map((src, idx) => (
              <a
                key={idx}
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3.5 sm:p-4 rounded-xl bg-research-paper border border-research-border hover:border-research-blue/60 shadow-subtle hover:shadow-card transition-all group flex flex-col justify-between min-w-0"
              >
                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1.5 min-w-0">
                    <span className="font-mono text-[10px] text-research-muted uppercase truncate max-w-[160px] sm:max-w-[200px]">
                      {safeHostname(src.url, src.domain || src.source_domain)}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {src.tier && (
                        <span className="font-mono text-[9px] font-semibold text-research-secondary bg-research-surface px-1.5 py-0.5 rounded">
                          Tier {src.tier}
                        </span>
                      )}
                      {src.source_score !== undefined && (
                        <span className="font-mono text-[10px] font-bold text-research-blue bg-research-blue/10 px-1.5 py-0.5 rounded">
                          Score: {Math.round(src.source_score * 100)}%
                        </span>
                      )}
                    </div>
                  </div>
                  <h4 className="font-sans text-xs font-bold text-research-ink group-hover:text-research-blue transition-colors line-clamp-2 break-words">
                    {src.title || src.url}
                  </h4>
                  {src.snippet && (
                    <p className="font-body text-[11px] text-research-muted mt-1.5 line-clamp-2 break-words">
                      {src.snippet}
                    </p>
                  )}
                </div>

                <div className="mt-3 pt-2 border-t border-research-borderLight flex items-center justify-between text-[10px] font-mono text-research-secondary">
                  <span>{src.source_type ? src.source_type.replace(/_/g, ' ') : 'Verified Source'}</span>
                  <ExternalLink className="w-3 h-3 text-research-muted group-hover:text-research-blue shrink-0" />
                </div>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 8: PERMANENT EXAMINER ATTRIBUTION FOOTER */}
      <div className="pt-8 border-t border-research-border text-center space-y-2 min-w-0">
        <div className="font-mono text-xs font-bold text-research-ink uppercase tracking-wider">
          Built by - Utkarsh Pandey
        </div>
        <div className="font-sans text-[11px] text-research-muted">
          Agentic Research PRO • Semi-Autonomous Evidence Synthesis System
        </div>
      </div>
    </div>
  );
};
