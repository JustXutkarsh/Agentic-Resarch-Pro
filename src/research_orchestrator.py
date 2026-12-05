"""
Central Research Orchestrator for Agentic Research PRO.
Manages the end-to-end semi-autonomous research workflow:
- Session isolation and unique session_id generation
- Dynamic execution planning and multi-query web search
- Source quality evaluation and filtering
- Robust scraping, cleaning, and sliding-window chunking
- ChromaDB vector indexing and semantic retrieval
- Dimension-based gap detection and bounded iterative follow-ups
- Factual report synthesis and claim evidence grounding
- Deep contradiction detection and explainable confidence heuristics
- Complete progress callback mechanism for real-time UI rendering
"""

import logging
import uuid
from dataclasses import dataclass, field
from datetime import datetime
from typing import List, Dict, Any, Optional, Callable, Set

from src.config import ResearchConfig, get_research_config, LLM_MODEL
from src.research_planner import ResearchPlanner, ResearchPlan
from src.tavily_client import TavilySearch
from src.source_evaluator import evaluate_and_filter_sources
from src.scraper import scrape_sources, ScrapedDocument
from src.acquisition.source_router import SourceRouter
from src.chunker import chunk_text, chunk_document_semantically, EvidenceChunk
from src.embedder import embed_documents
from src.chroma_store import get_vector_store, save_vectors, retrieve_relevant_chunks
from src.gap_detector import ResearchGapDetector, ResearchGap, compute_dimension_coverage
from src.summarizer import Summarizer
from src.claim_verifier import ClaimVerifier, ClaimVerification
from src.contradiction_detector import ContradictionDetector, Contradiction
from src.confidence import calculate_research_confidence, ResearchConfidence
from src.research_metrics import ResearchMetrics
from src.llm import get_llm_provider, LLMProvider, OpenAICompatibleClientAdapter
from src.memory_guard import log_memory_stage, trigger_garbage_collection

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s"
)
logger = logging.getLogger("ResearchOrchestrator")


@dataclass
class ResearchState:
    """Explicit state maintained throughout the research session."""
    session_id: str
    topic: str
    depth: str
    config: ResearchConfig
    plan: Optional[ResearchPlan] = None
    queries: List[str] = field(default_factory=list)
    searched_queries: Set[str] = field(default_factory=set)
    sources: List[Dict[str, Any]] = field(default_factory=list)
    accepted_sources: List[Dict[str, Any]] = field(default_factory=list)
    rejected_sources: List[Dict[str, Any]] = field(default_factory=list)
    documents: List[ScrapedDocument] = field(default_factory=list)
    chunks: List[str] = field(default_factory=list)
    chunk_metadatas: List[Dict[str, Any]] = field(default_factory=list)
    retrieved_chunks: List[Dict[str, Any]] = field(default_factory=list)
    research_iterations: int = 0
    gaps: List[ResearchGap] = field(default_factory=list)
    claims: List[ClaimVerification] = field(default_factory=list)
    contradictions: List[Contradiction] = field(default_factory=list)
    report: str = ""
    confidence: Optional[ResearchConfidence] = None
    metrics: Optional[ResearchMetrics] = None


@dataclass
class ResearchResult:
    """Complete finalized result returned to the caller."""
    state: ResearchState

    @property
    def session_id(self) -> str:
        return self.state.session_id

    @property
    def topic(self) -> str:
        return self.state.topic

    @property
    def depth(self) -> str:
        return self.state.depth

    @property
    def report(self) -> str:
        return self.state.report

    @property
    def plan(self) -> Optional[ResearchPlan]:
        return self.state.plan

    @property
    def accepted_sources(self) -> List[Dict[str, Any]]:
        return self.state.accepted_sources

    @property
    def rejected_sources(self) -> List[Dict[str, Any]]:
        return self.state.rejected_sources

    @property
    def retrieved_chunks(self) -> List[Dict[str, Any]]:
        return self.state.retrieved_chunks

    @property
    def gaps(self) -> List[ResearchGap]:
        return self.state.gaps

    @property
    def claims(self) -> List[ClaimVerification]:
        return self.state.claims

    @property
    def contradictions(self) -> List[Contradiction]:
        return self.state.contradictions

    @property
    def confidence(self) -> Optional[ResearchConfidence]:
        return self.state.confidence

    @property
    def metrics(self) -> Optional[ResearchMetrics]:
        return self.state.metrics

    def to_dict(self) -> Dict[str, Any]:
        return {
            "session_id": self.session_id,
            "topic": self.topic,
            "depth": self.depth,
            "plan": self.plan.to_dict() if self.plan else None,
            "report": self.report,
            "sources_accepted": len(self.accepted_sources),
            "sources_rejected": len(self.rejected_sources),
            "gaps": [g.to_dict() for g in self.gaps],
            "claims": [c.to_dict() for c in self.claims],
            "contradictions": [c.to_dict() for c in self.contradictions],
            "confidence": self.confidence.to_dict() if self.confidence else None,
            "metrics": self.metrics.to_dict() if self.metrics else None,
        }


class ResearchOrchestrator:
    """Central pipeline coordinator."""

    def __init__(
        self,
        planner: Optional[ResearchPlanner] = None,
        searcher: Optional[TavilySearch] = None,
        gap_detector: Optional[ResearchGapDetector] = None,
        summarizer: Optional[Summarizer] = None,
        claim_verifier: Optional[ClaimVerifier] = None,
        contradiction_detector: Optional[ContradictionDetector] = None,
        llm_provider: Optional[LLMProvider] = None,
        source_router: Optional[SourceRouter] = None,
    ):
        self.llm_provider = llm_provider
        self.planner = planner or ResearchPlanner(llm_provider=llm_provider)
        self.searcher = searcher or TavilySearch()
        self.gap_detector = gap_detector or ResearchGapDetector(llm_provider=llm_provider)
        self.summarizer = summarizer or Summarizer(llm_provider=llm_provider)
        self.claim_verifier = claim_verifier or ClaimVerifier(llm_provider=llm_provider)
        self.contradiction_detector = contradiction_detector or ContradictionDetector(llm_provider=llm_provider)
        self.source_router = source_router or SourceRouter()

    def run_research(
        self,
        topic: str,
        depth: str = "STANDARD",
        progress_callback: Optional[Callable[[str, float, str], None]] = None,
        session_id: Optional[str] = None,
    ) -> ResearchResult:
        """
        Execute full semi-autonomous research workflow with progress reporting.
        """
        session_id = session_id or f"research_{datetime.now().strftime('%Y%m%d_%H%M%S')}_{uuid.uuid4().hex[:6]}"
        config = get_research_config(depth)

        # Bind session-scoped LLM provider to ensure shared fallback state
        session_provider = self.llm_provider or get_llm_provider(session_id=session_id)
        for submod in [self.planner, self.gap_detector, self.summarizer, self.claim_verifier, self.contradiction_detector]:
            if hasattr(submod, "_provider") and (submod._provider is None or not isinstance(submod._provider, OpenAICompatibleClientAdapter)):
                submod._provider = session_provider
            if hasattr(submod, "session_id"):
                submod.session_id = session_id

        metrics = ResearchMetrics(session_id=session_id, topic=topic, depth=config.name)
        state = ResearchState(
            session_id=session_id,
            topic=topic,
            depth=config.name,
            config=config,
            metrics=metrics,
        )

        def report_step(step_name: str, pct: float, details: str = ""):
            logger.info(f"[{session_id}] [{step_name}] {details}")
            if progress_callback:
                try:
                    progress_callback(step_name, pct, details)
                except Exception as e:
                    logger.warning(f"Progress callback error: {e}")

        report_step("INITIALIZATION", 0.05, f"Starting {config.name} research session for topic: '{topic}'")
        log_memory_stage("start")

        # -------------------------------------------------------------
        # Phase A: Research Planning
        # -------------------------------------------------------------
        report_step("PLANNER", 0.10, "Formulating research plan and search queries...")
        plan = self.planner.plan_research(topic, config=config)
        state.plan = plan
        state.queries.extend(plan.search_queries)
        metrics.generated_queries += len(plan.search_queries)
        if config.enable_planning:
            metrics.llm_calls_made += 1
        report_step("PLANNER", 0.15, f"Generated {len(plan.search_queries)} targeted search queries.")
        log_memory_stage("planning")

        # Get isolated session vector store and bind session_id across agents
        vector_store = get_vector_store(session_id)
        self.summarizer.session_id = session_id
        self.claim_verifier.session_id = session_id
        self.contradiction_detector.session_id = session_id

        # -------------------------------------------------------------
        # Phase B: Iterative Research Loop
        # -------------------------------------------------------------
        current_queries = list(plan.search_queries)

        for iteration in range(1, config.max_iterations + 1):
            state.research_iterations = iteration
            metrics.research_iterations = iteration
            report_step(
                f"ITERATION_{iteration}",
                0.20 + (iteration - 1) * 0.20,
                f"Starting iteration {iteration}/{config.max_iterations} with {len(current_queries)} queries."
            )

            # 1. Multi-query Search
            report_step("SEARCH", 0.22 + (iteration - 1) * 0.20, f"Searching {len(current_queries)} queries via Tavily...")
            iteration_sources = self.searcher.search_multiple(
                current_queries,
                max_results_per_query=max(2, config.max_sources // max(1, len(current_queries))),
                iteration=iteration,
            )
            for q in current_queries:
                state.searched_queries.add(q.lower().strip())

            raw_found = len(iteration_sources)
            metrics.total_sources_found += raw_found

            # Deduplicate against previously gathered sources
            existing_urls = {s.get("url") for s in state.sources}
            new_sources = [s for s in iteration_sources if s.get("url") not in existing_urls]
            dupes = raw_found - len(new_sources)
            metrics.duplicate_sources_removed += dupes
            state.sources.extend(new_sources)
            report_step("SEARCH", 0.25 + (iteration - 1) * 0.20, f"Found {raw_found} sources ({len(new_sources)} new, {dupes} duplicates).")

            # 2. Source Evaluation
            report_step("EVALUATOR", 0.27 + (iteration - 1) * 0.20, "Evaluating source priority and relevance...")
            accepted, rejected = evaluate_and_filter_sources(
                new_sources,
                topic=topic,
                quality_threshold=config.source_quality_threshold,
                min_sources_to_retain=2 if iteration == 1 else 1,
            )
            state.accepted_sources.extend(accepted)
            state.rejected_sources.extend(rejected)
            metrics.sources_accepted += len(accepted)
            metrics.sources_rejected += len(rejected)
            report_step("EVALUATOR", 0.30 + (iteration - 1) * 0.20, f"Accepted {len(accepted)} sources (Rejected: {len(rejected)}).")

            # 3. Source Acquisition (HTTP, PDF, and Playwright Browser Agent)
            report_step("SCRAPER", 0.32 + (iteration - 1) * 0.20, f"Acquiring evidence from {len(accepted)} accepted sources...")
            docs, failed_sources, acq_metrics = self.source_router.acquire_sources(
                accepted,
                research_objective=topic,
                progress_callback=report_step,
            )
            state.documents.extend(docs)
            metrics.total_documents += len(docs)
            metrics.evidence_documents_acquired += len(docs)
            metrics.scraping_failures += len(failed_sources)
            metrics.http_acquisitions += acq_metrics.get("http_acquisitions", 0)
            metrics.pdf_acquisitions += acq_metrics.get("pdf_acquisitions", 0)
            metrics.playwright_acquisitions += acq_metrics.get("playwright_acquisitions", 0)
            metrics.successful_playwright_acquisitions += acq_metrics.get("successful_playwright", 0)
            metrics.failed_playwright_acquisitions += acq_metrics.get("failed_playwright", 0)
            metrics.pages_visited += acq_metrics.get("pages_visited", 0)

            report_step(
                "SCRAPER",
                0.35 + (iteration - 1) * 0.20,
                f"Successfully parsed {len(docs)} documents "
                f"(HTTP: {acq_metrics.get('http_acquisitions', 0)}, "
                f"PDF: {acq_metrics.get('pdf_acquisitions', 0)}, "
                f"Browser: {acq_metrics.get('playwright_acquisitions', 0)}; "
                f"{len(failed_sources)} failed)."
            )
            log_memory_stage(f"source_acquisition_iter_{iteration}")

            # 4. Chunking (Semantic Table- and Heading-Aware)
            iteration_chunks = []
            iteration_metadatas = []
            iteration_ids = []
            for doc in docs:
                # Ensure research_session_id is attached to document
                if not getattr(doc, "research_session_id", ""):
                    doc.research_session_id = session_id

                doc_semantic_chunks = chunk_document_semantically(
                    text=doc.content,
                    document_id=getattr(doc, "document_id", ""),
                    research_session_id=session_id,
                    max_chars=1200,
                    overlap_chars=100,
                    extra_metadata={
                        "source_url": doc.url,
                        "source_title": doc.title,
                        "search_query": doc.search_query,
                        "source_score": doc.source_score,
                        "research_iteration": iteration,
                        "acquisition_method": getattr(doc, "acquisition_method", "http"),
                        "authority_tier": getattr(doc, "authority_tier", 3),
                        "source_domain": getattr(doc, "source_domain", ""),
                        "source_type": getattr(doc, "source_type", "web"),
                        "publisher": getattr(doc, "publisher", ""),
                        "published_date": (getattr(doc, "metadata", None) or {}).get("published_date", ""),
                        "research_session_id": session_id,
                    }
                )
                for chunk_obj in doc_semantic_chunks:
                    iteration_chunks.append(chunk_obj.content)
                    meta = chunk_obj.metadata
                    meta["chunk_id"] = chunk_obj.chunk_id
                    meta["section_heading"] = chunk_obj.section_heading
                    iteration_metadatas.append(meta)
                    iteration_ids.append(chunk_obj.chunk_id)

            state.chunks.extend(iteration_chunks)
            state.chunk_metadatas.extend(iteration_metadatas)
            metrics.total_chunks += len(iteration_chunks)

            # 5. Embedding & ChromaDB Indexing
            if iteration_chunks:
                report_step("EMBEDDER", 0.37 + (iteration - 1) * 0.20, f"Generating Hugging Face embeddings for {len(iteration_chunks)} chunks...")
                embeddings = embed_documents(iteration_chunks)
                save_vectors(vector_store, embeddings, iteration_chunks, metadatas=iteration_metadatas, ids=iteration_ids)
                log_memory_stage(f"Chroma_indexing_iter_{iteration}")

            # 6. Evidence Retrieval (Strict Session Isolation)
            report_step("RETRIEVAL", 0.39 + (iteration - 1) * 0.20, "Retrieving evidence passages from vector store...")
            retrieved = retrieve_relevant_chunks(vector_store, topic, top_k=config.top_k, session_id=session_id)
            state.retrieved_chunks = retrieved
            metrics.retrieved_evidence_chunks = len(retrieved)
            log_memory_stage(f"retrieval_iter_{iteration}")

            # 7. Gap Detection Check (if iterations remain)
            if iteration < config.max_iterations and config.enable_gap_detection:
                report_step("GAP_DETECTION", 0.41 + (iteration - 1) * 0.20, "Analyzing coverage across research dimensions...")
                evidence_texts = [r["text"] for r in state.retrieved_chunks]
                gaps = self.gap_detector.detect_gaps(
                    topic=topic,
                    plan=plan,
                    evidence_chunks=evidence_texts,
                    config=config,
                    current_iteration=iteration,
                )
                if gaps:
                    state.gaps.extend(gaps)
                    metrics.research_gaps += len(gaps)
                    if config.max_follow_up_gap_analyses > 0:
                        metrics.llm_calls_made += 1
                    # Formulate follow-up queries for next iteration
                    current_queries = [g.suggested_query for g in gaps[:config.max_queries]]
                    report_step("GAP_DETECTION", 0.43 + (iteration - 1) * 0.20, f"Discovered {len(gaps)} research gaps. Scheduling follow-up queries.")
                else:
                    report_step("GAP_DETECTION", 0.43 + (iteration - 1) * 0.20, "Sufficient dimension coverage achieved.")
                    break
            else:
                break

        # Fallback if no chunks were scraped
        if not state.retrieved_chunks and state.chunks:
            state.retrieved_chunks = [
                {"text": c, "metadata": m, "similarity": 0.5}
                for c, m in zip(state.chunks[:config.top_k], state.chunk_metadatas[:config.top_k])
            ]

        # -------------------------------------------------------------
        # Phase C: Report Synthesis (Writer Agent)
        # -------------------------------------------------------------
        report_step("SYNTHESIZER", 0.70, "Synthesizing publication-grade research paper from retrieved articles...")
        evidence_for_summary = []
        for r in state.retrieved_chunks:
            meta = r.get("metadata") or {}
            src_title = meta.get("source_title", "").strip()
            src_domain = meta.get("source_domain", "").strip()
            src_url = meta.get("source_url", "").strip()
            pub_date = meta.get("published_date", "").strip()
            header_parts = [p for p in [src_title, src_domain, pub_date, src_url] if p]
            if header_parts:
                evidence_for_summary.append(f"[SOURCE: {' | '.join(header_parts)}]\n{r['text']}")
            else:
                evidence_for_summary.append(r["text"])
        report = self.summarizer.summarize(
            topic=topic,
            documents=evidence_for_summary,
            depth=config.name,
            plan=plan,
            sources=state.accepted_sources,
        )
        state.report = report
        metrics.llm_calls_made += 1
        report_step("SYNTHESIZER", 0.75, "Research report synthesis completed.")
        log_memory_stage("synthesizer")

        # -------------------------------------------------------------
        # Phase D: Claim Extraction & Evidence Grounding Verification
        # -------------------------------------------------------------
        report_step("CLAIM_VERIFIER", 0.80, "Extracting atomic factual claims from report...")
        extracted_claims = self.claim_verifier.extract_claims(report, max_claims=config.max_claims_to_verify)
        metrics.claims_analyzed = len(extracted_claims)
        metrics.llm_calls_made += 1

        report_step("CLAIM_VERIFIER", 0.83, f"Judging evidence grounding for {len(extracted_claims)} claims...")
        verified_claims = self.claim_verifier.verify_claims_against_evidence(
            extracted_claims,
            collection=vector_store,
            config=config,
        )
        state.claims = verified_claims
        metrics.llm_calls_made += 1
        metrics.supported_claims = sum(1 for c in verified_claims if c.support_label in ["Strongly Supported", "Supported"])
        metrics.weakly_supported_claims = sum(1 for c in verified_claims if c.support_label in ["Weakly Supported", "Unsupported"])
        report_step("CLAIM_VERIFIER", 0.86, f"Verified {len(verified_claims)} claims ({metrics.supported_claims} supported).")
        log_memory_stage("claim_verifier")

        # -------------------------------------------------------------
        # Phase E: Contradiction Detection (DEEP Mode)
        # -------------------------------------------------------------
        if config.enable_contradiction_detection:
            report_step("CONTRADICTIONS", 0.88, "Clustering evidence and checking for empirical contradictions...")
            contradictions = self.contradiction_detector.detect_contradictions(
                topic=topic,
                plan=plan,
                evidence_chunks=state.retrieved_chunks,
                config=config,
            )
            state.contradictions = contradictions
            metrics.contradictions_detected = len(contradictions)
            metrics.llm_calls_made += 1
            report_step("CONTRADICTIONS", 0.91, f"Identified {len(contradictions)} conflicting viewpoints / trade-offs.")
            log_memory_stage("contradictions")
        else:
            state.contradictions = []

        # -------------------------------------------------------------
        # Phase F: Research Confidence Calculation
        # -------------------------------------------------------------
        report_step("CONFIDENCE", 0.93, "Computing multi-component research confidence score...")
        dimension_coverage = compute_dimension_coverage(
            plan.research_dimensions if plan else [],
            [r["text"] for r in state.retrieved_chunks],
        )
        confidence = calculate_research_confidence(
            accepted_sources=state.accepted_sources,
            dimension_coverage=dimension_coverage,
            claims=state.claims,
            contradictions=state.contradictions,
            iterations_completed=state.research_iterations,
            max_iterations=config.max_iterations,
            target_sources=config.max_sources,
        )
        state.confidence = confidence
        report_step("CONFIDENCE", 0.96, f"Confidence calculated: {int(confidence.overall_score)}/100.")
        log_memory_stage("confidence")

        # Finalize metrics and provider reporting
        metrics.finalize()
        provider_used = getattr(session_provider, "last_provider_used", getattr(session_provider, "provider_name", "Unknown"))
        metrics.llm_provider = provider_used
        metrics.llm_model = getattr(session_provider, "model_name", LLM_MODEL)
        logger.info(f"[{session_id}] [LLM] Research session complete. LLM Provider used: {provider_used} (Model: {metrics.llm_model})")
        report_step("COMPLETE", 1.0, f"Research session completed successfully in {metrics.execution_time_seconds}s.")
        trigger_garbage_collection("pipeline_complete")
        log_memory_stage("pipeline_complete")

        return ResearchResult(state=state)


def run_research(
    topic: str,
    depth: str = "STANDARD",
    progress_callback: Optional[Callable[[str, float, str], None]] = None,
    session_id: Optional[str] = None,
    orchestrator: Optional[ResearchOrchestrator] = None,
) -> ResearchResult:
    """Convenience functional wrapper for executing research."""
    orch = orchestrator or ResearchOrchestrator()
    return orch.run_research(topic, depth=depth, progress_callback=progress_callback, session_id=session_id)
