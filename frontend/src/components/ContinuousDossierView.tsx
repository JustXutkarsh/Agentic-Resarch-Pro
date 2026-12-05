import React, { useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Download,
  ExternalLink,
  BookOpen,
  ArrowLeft,
  Calendar,
  Globe,
  FileText,
} from 'lucide-react';
import type { ResearchResultData } from '../types/research';
import { getApiUrl } from '../config/api';

interface ContinuousDossierViewProps {
  result: ResearchResultData;
  onNewInvestigation: () => void;
}

const safeHostname = (url?: string, domain?: string) => {
  if (domain) return domain.replace(/^www\./, '');
  if (!url) return 'source';
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'source';
  }
};

const slugifyHeading = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const ContinuousDossierView: React.FC<ContinuousDossierViewProps> = ({
  result,
  onNewInvestigation,
}) => {
  const pageCount =
    result.pdf_page_count || (result.depth === 'DEEP' ? 10 : result.depth === 'STANDARD' ? 6 : 3);
  const sources = result.sources || [];
  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
    []
  );

  // Strip redundant leading H1 (# Topic) so the paper title isn't duplicated under the header
  const cleanedReport = useMemo(() => {
    if (!result.report) return '';
    return result.report.replace(/^\s*#\s+[^\n]+\n+/, '').trim();
  }, [result.report]);

  // Extract ## headings for quick academic section navigation
  const sections = useMemo(() => {
    if (!cleanedReport) return [];
    const matches = cleanedReport.match(/^##\s+(.+)$/gm) || [];
    return matches.map((line) => {
      const title = line.replace(/^##\s+/, '').trim();
      return {
        title,
        id: slugifyHeading(title),
      };
    });
  }, [cleanedReport]);

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 sm:space-y-8 pb-16 min-w-0">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4 p-3.5 sm:p-4 rounded-xl bg-research-paper border border-research-border shadow-subtle min-w-0">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <BookOpen className="w-4 h-4 text-research-blue shrink-0" />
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
            <span>New Research</span>
          </button>

          <a
            href={getApiUrl(`/api/research/${result.session_id}/pdf`)}
            download={`research_paper_${result.session_id.slice(0, 8)}.pdf`}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-research-blue hover:bg-research-deepBlue text-white font-mono text-xs font-semibold shadow-sm transition-all hover:shadow-md min-h-[44px]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download PDF</span>
          </a>
        </div>
      </div>

      {/* Research Paper Header & Section Index */}
      <article className="p-5 sm:p-9 md:p-12 rounded-2xl bg-research-paper border border-research-border shadow-card space-y-6 min-w-0">
        <header className="space-y-4 pb-6 border-b border-research-border">
          <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-research-blue font-semibold">
            Research Monograph • News, Industry &amp; Literature Synthesis
          </div>

          <h1 className="font-sans text-2xl sm:text-3xl md:text-[34px] font-bold text-research-ink tracking-tight leading-[1.18] break-words">
            {result.topic}
          </h1>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-mono text-research-secondary pt-1">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-research-muted" />
              <span>{todayFormatted}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-research-muted" />
              <span>{sources.length} Cited Sources &amp; Articles</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-research-muted" />
              <span>{pageCount} Pages (PDF)</span>
            </span>
          </div>

          {/* Section Navigation Pills */}
          {sections.length > 0 && (
            <nav aria-label="Paper sections" className="pt-3 flex flex-wrap gap-1.5">
              {sections.map((sec) => (
                <a
                  key={sec.id}
                  href={`#${sec.id}`}
                  className="px-2.5 py-1 rounded-md bg-research-surface/80 border border-research-borderLight hover:border-research-blue/50 text-[11px] font-sans font-medium text-research-secondary hover:text-research-primary transition-colors"
                >
                  {sec.title}
                </a>
              ))}
            </nav>
          )}
        </header>

        {/* Full Publication-Grade Research Paper Markdown Body */}
        <div className="dossier-markdown break-words min-w-0 overflow-x-auto">
          {cleanedReport ? (
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                h2: ({ children, ...props }) => {
                  const text = String(children);
                  return (
                    <h2 id={slugifyHeading(text)} className="scroll-mt-20" {...props}>
                      {children}
                    </h2>
                  );
                },
              }}
            >
              {cleanedReport}
            </ReactMarkdown>
          ) : (
            <p className="font-body text-sm text-research-muted italic">
              No synthesis content was generated for this topic.
            </p>
          )}
        </div>
      </article>

      {/* Cited Internet News Articles & Literature */}
      {sources.length > 0 && (
        <section
          aria-label="Cited Articles and Literature"
          className="p-5 sm:p-8 rounded-2xl bg-research-paper border border-research-border shadow-subtle space-y-5 min-w-0"
        >
          <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-2 pb-3 border-b border-research-borderLight">
            <h2 className="font-sans text-base sm:text-lg font-bold text-research-ink">
              References &amp; Cited Internet Articles
            </h2>
            <span className="font-mono text-[11px] text-research-muted">
              {sources.length} primary sources consulted
            </span>
          </div>

          <ol className="space-y-3.5 min-w-0">
            {sources.map((src, idx) => {
              const domain = safeHostname(src.url, src.domain || src.source_domain);
              return (
                <li
                  key={idx}
                  className="p-4 rounded-xl bg-research-surface/50 border border-research-borderLight hover:border-research-blue/50 transition-colors min-w-0"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="font-mono text-xs font-bold text-research-blue bg-research-blue/10 px-2 py-0.5 rounded shrink-0 mt-0.5">
                      [{idx + 1}]
                    </span>

                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-mono text-research-muted">
                        <span className="font-semibold text-research-secondary uppercase">
                          {domain}
                        </span>
                        {src.published_date && (
                          <>
                            <span>•</span>
                            <span>{src.published_date}</span>
                          </>
                        )}
                      </div>

                      <h3 className="font-sans text-sm font-bold text-research-ink leading-snug break-words">
                        {src.title || src.url}
                      </h3>

                      {src.snippet && (
                        <p className="font-body text-xs text-research-secondary leading-relaxed break-words">
                          {src.snippet}
                        </p>
                      )}

                      {src.url && (
                        <div className="pt-1">
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-research-blue hover:underline break-all"
                          >
                            <span>Read Full Article</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {/* Permanent Footer */}
      <div className="pt-6 border-t border-research-border text-center space-y-1.5 min-w-0">
        <div className="font-mono text-xs font-bold text-research-ink uppercase tracking-wider">
          Built by - Utkarsh Pandey
        </div>
        <div className="font-sans text-[11px] text-research-muted">
          Agentic Research PRO • Publication Synthesis &amp; Reference Monograph
        </div>
      </div>
    </div>
  );
};
