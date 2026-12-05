"""
Research Report Synthesis Writer for Agentic Research PRO.
Synthesizes retrieved web articles, news reports, and academic papers into an
IEEE-caliber publication monograph with inline numbered citations [1], [2],
strict topical fidelity, and zero internal system/verification jargon.
"""

import logging
from typing import List, Dict, Any, Optional
from urllib.parse import urlparse
from openai import OpenAI
from src.config import LLM_MODEL
from src.research_planner import ResearchPlan
from src.llm import LLMProvider, get_llm_provider, OpenAICompatibleClientAdapter

logger = logging.getLogger(__name__)


def _extract_domain(url: str) -> str:
    try:
        return urlparse(url).netloc.lower().replace("www.", "")
    except Exception:
        return ""


def _build_ieee_reference_block(sources: Optional[List[Dict[str, Any]]], limit: int = 20) -> str:
    """Format discovered internet articles and papers into numbered IEEE reference entries."""
    if not sources:
        return "No external source metadata provided."

    lines = []
    for idx, src in enumerate(sources[:limit], start=1):
        url = (src.get("url") or "").strip()
        if not url:
            continue
        title = (src.get("title") or "").strip() or url
        domain = (src.get("source_domain") or src.get("domain") or _extract_domain(url)).strip()
        pub_date = (src.get("published_date") or "").strip()
        snippet = (src.get("snippet") or "").strip()

        date_part = f", {pub_date}" if pub_date else ""
        snippet_part = f"\n    Excerpt: {snippet[:320]}" if snippet else ""
        lines.append(f"[{idx}] \"{title},\" {domain}{date_part}. URL: {url}{snippet_part}")

    return "\n".join(lines) if lines else "No external source URLs provided."


class Summarizer:
    """Synthesizes IEEE-grade research papers from retrieved internet articles and studies."""

    def __init__(
        self,
        client: Optional[Any] = None,
        llm_provider: Optional[LLMProvider] = None,
        session_id: Optional[str] = None,
    ):
        self.client = client
        self._provider = llm_provider
        self.session_id = session_id

    def _get_provider(self) -> LLMProvider:
        if self._provider is not None:
            return self._provider
        if self.client is not None:
            self._provider = OpenAICompatibleClientAdapter(self.client, model=LLM_MODEL)
            return self._provider
        self._provider = get_llm_provider(session_id=self.session_id)
        return self._provider

    def _get_client(self) -> Any:
        if self.client is None:
            self.client = OpenAI()
        return self.client

    def summarize(
        self,
        topic: str,
        documents: List[str],
        depth: str = "Standard",
        plan: Optional[ResearchPlan] = None,
        sources: Optional[List[Dict[str, Any]]] = None,
    ) -> str:
        """
        Generate an IEEE-grade research monograph synthesizing detailed articles,
        news reports, and empirical studies strictly about `topic`.
        """
        if not documents:
            return (
                f"# {topic}\n\n"
                "## Abstract\nNo retrievable external articles were available to compile a synthesis for this topic.\n\n"
                "## References\n- No external articles retrieved."
            )

        d_upper = depth.upper()

        if "DEEP" in d_upper:
            doc_limit = 30
            max_tokens = 5000
            char_limit = 2000
            temperature = 0.2
        elif "QUICK" in d_upper:
            doc_limit = 10
            max_tokens = 2000
            char_limit = 1600
            temperature = 0.2
        else:  # STANDARD
            doc_limit = 20
            max_tokens = 3600
            char_limit = 1800
            temperature = 0.2

        joined_articles = ""
        for idx, doc in enumerate(documents[:doc_limit]):
            joined_articles += f"\n--- ARTICLE EXCERPT {idx+1:02d} ---\n{doc[:char_limit]}\n"

        plan_context = ""
        if plan:
            plan_context = (
                f"CORE QUESTION: {plan.main_question}\n"
                f"ANALYTICAL DIMENSIONS: {', '.join(plan.research_dimensions)}\n"
            )

        references_block = _build_ieee_reference_block(sources, limit=20)

        shared_rules = f"""
STRICT AUTHORING STANDARDS (IEEE TRANSACTIONS & INVESTIGATIVE JOURNALISM STYLE):
1. SUBJECT PURITY — ZERO SYSTEM/META JARGON:
   - Write EXCLUSIVELY about '{topic}'.
   - NEVER mention internal AI pipelines, vector stores, chunks, embeddings, NLI, confidence heuristics, source tiers, claim verification matrices, evidence passage IDs ([EVP-XX]), or how many queries/sources were processed.
   - NEVER write phrases like "This report analyzed...", "Empirical evidence identified alongside notable perspective divergence", "Heuristic grounded in institutional source authority", or "Information gaps in our retrieval".
2. REAL NEWS ARTICLES & LITERATURE SYNTHESIS:
   - Ground every paragraph in concrete facts, named organizations, dates, numbers, benchmarks, policies, and findings reported in the provided internet articles and papers.
   - Cite sources inline using IEEE bracketed numbering matching the Reference list (e.g., "...as reported by Reuters in 2026 [2]", "...demonstrated in recent benchmarks [1], [4]").
3. FORMAL IEEE ACADEMIC STYLE:
   - Maintain crisp, authoritative, publication-grade prose with Roman-numeral section headings (## I., ## II., etc.), comparative Markdown tables where quantitative/structural comparisons exist, and zero fluff or filler.
"""

        if "DEEP" in d_upper:
            prompt = f"""
You are a senior IEEE fellow and investigative domain researcher authoring a comprehensive, publication-grade research paper on '{topic}'.

TOPIC: {topic}
{plan_context}

NUMBERED REFERENCE SOURCES (use these exact [N] indices for inline IEEE citations):
{references_block}

COLLECTED ARTICLE & PAPER CONTENT:
{joined_articles}

{shared_rules}

Follow this exact IEEE monograph structure:

# {topic}

## Abstract
<180-250 word rigorous abstract summarizing the core question, scope of recent industry/news developments and literature reviewed, key quantitative findings, and primary conclusions.>

## I. Introduction
<Detailed background, real-world context, and why '{topic}' is currently pivotal across technical, economic, or societal dimensions. Cite foundational sources inline [1], [2].>

## II. Current Landscape & Recent News Synthesis
<Comprehensive synthesis of recent news coverage, announcements, policy shifts, market reports, and published studies found in the collected articles. Include exact dates, figures, named entities, and inline IEEE citations [1]–[N].>

## III. Comparative Technical & Structural Analysis
<Deep analytical examination across the core dimensions of '{topic}'. Include at least one clean Markdown comparison table summarizing key metrics, approaches, organizations, or trade-offs supported by the articles.>

## IV. Competing Perspectives & Active Debates
<Rigorous discussion of where industry leaders, economists, researchers, or news reports disagree—contrasting distinct timeframes, methodologies, assumptions, and risk assessments with citations.>

## V. Unresolved Challenges & Future Outlook
<Concrete domain-level challenges, regulatory/engineering bottlenecks, and projected trajectory strictly within '{topic}'.>

## VI. Conclusion
<Decisive, balanced synthesis directly answering the core question.>

## References
<Complete IEEE-style numbered reference list [1] through [N] matching the inline citations, formatted as: [1] "Article Title," Publisher/Domain, Date (if known). Available: URL>
"""
        elif "QUICK" in d_upper:
            prompt = f"""
You are an IEEE technical analyst authoring a focused, publication-grade research brief on '{topic}'.

TOPIC: {topic}
{plan_context}

NUMBERED REFERENCE SOURCES (use these exact [N] indices for inline IEEE citations):
{references_block}

COLLECTED ARTICLE & PAPER CONTENT:
{joined_articles}

{shared_rules}

Follow this crisp IEEE brief structure:

# {topic}

## Abstract
<120-160 word concise executive abstract summarizing the current reality, key news developments, and primary conclusion.>

## I. Key Findings from Recent Reports & Articles
<Detailed bullet points and analytical prose highlighting concrete news events, figures, dates, and studies with inline IEEE citations [1], [2].>

## II. Comparative Analysis & Outlook
<Analytical examination of major drivers, constraints, and near-term outlook with a Markdown table if quantitative comparisons apply.>

## III. Conclusion
<Clear, direct answer to '{topic}'.>

## References
<Clean IEEE numbered reference list [1]–[N] with titles, domains, dates (if known), and URLs.>
"""
        else:  # STANDARD
            prompt = f"""
You are a senior IEEE analyst and investigative researcher authoring a thorough, publication-grade research paper on '{topic}'.

TOPIC: {topic}
{plan_context}

NUMBERED REFERENCE SOURCES (use these exact [N] indices for inline IEEE citations):
{references_block}

COLLECTED ARTICLE & PAPER CONTENT:
{joined_articles}

{shared_rules}

Follow this IEEE research paper structure:

# {topic}

## Abstract
<150-220 word authoritative abstract summarizing context, primary findings from recent articles and research, and conclusions.>

## I. Introduction
<Context, scope, and significance of '{topic}' grounded in cited literature [1], [2].>

## II. News Coverage & Empirical Developments
<Detailed synthesis of real-world articles, news reports, industry data, and published findings. Cite dates, organizations, and statistics inline using [1], [2], etc.>

## III. Multi-Dimensional Analysis & Key Comparisons
<In-depth analysis of technical, economic, and operational mechanisms across the key dimensions. Include a clean Markdown table comparing key findings, actors, or trade-offs when supported by the sources.>

## IV. Divergent Viewpoints & Open Challenges
<Balanced examination of conflicting analyst/expert views, risks, and unresolved subject-matter questions.>

## V. Conclusion
<Definitive, evidence-grounded conclusion answering '{topic}'.>

## References
<Complete IEEE numbered reference list [1]–[N] formatted as: [1] "Article Title," Publisher/Domain, Date (if known). Available: URL>
"""

        try:
            provider = self._get_provider()
            resp = provider.generate(
                messages=[
                    {
                        "role": "system",
                        "content": (
                            "You are an IEEE Transactions fellow and investigative journalist. "
                            "Write deeply detailed, publication-grade research papers grounded strictly in the provided articles and news sources, "
                            "with IEEE [N] inline citations and zero meta-commentary about AI pipelines, heuristics, or retrieval systems."
                        ),
                    },
                    {"role": "user", "content": prompt},
                ],
                temperature=temperature,
                max_tokens=max_tokens,
                operation="report_synthesis",
            )
            report = resp.content or ""
            return report.strip()

        except Exception as e:
            logger.warning(f"Report synthesis failed: {e}. Generating source-grounded fallback summary.")
            ref_lines = []
            highlights = []
            for idx, src in enumerate((sources or [])[:10], start=1):
                url = src.get("url", "")
                title = src.get("title") or url
                domain = _extract_domain(url)
                pub_date = src.get("published_date") or ""
                snippet = (src.get("snippet") or "").strip()
                if url:
                    date_str = f" ({pub_date})" if pub_date else ""
                    ref_lines.append(f"[{idx}] \"{title},\" {domain}{date_str}. Available: {url}")
                if snippet:
                    highlights.append(f"- **{title}** ({domain}{', ' + pub_date if pub_date else ''}): {snippet} [{idx}]")

            highlights_str = "\n".join(highlights) if highlights else "- Detailed article summaries could not be synthesized at this time."
            refs_str = "\n".join(ref_lines) if ref_lines else "- No external source links recorded."

            return (
                f"# {topic}\n\n"
                f"## Abstract\n"
                f"This brief compiles key reporting and published findings regarding {topic} across the retrieved web articles and literature listed below.\n\n"
                f"## I. Reported Developments & Source Summaries\n"
                f"{highlights_str}\n\n"
                f"## References\n{refs_str}"
            )
