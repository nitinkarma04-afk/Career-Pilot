# CareerPilot AI — Phase 4 Step 8 Milestone 8.3
## Retrieval Performance & Ranking Metrics Evaluation Report

**Evaluation Status**: ✅ COMPLETED (Offline Simulated Mode)  
**Execution Timestamp**: 2026-11-08T02:19:30.170Z  
**Dataset Version**: 1.1.0  
**Corpus**: 4 documents, 37 chunks, 4171 words  
**Evaluation Mode**: `OFFLINE_MOCK` (MOCK/SIMULATED)  
**Evaluation User ID**: `65f000000000000000000000` (Isolated Benchmark Tenant)  

> [!WARNING]
> **SIMULATION NOTICE**: All metrics in this report were generated in **OFFLINE / MOCK MODE** using deterministic lexical and semantic similarity scoring on the local 37-chunk corpus. External live vector retrieval (Gemini API & Qdrant cluster) was evaluated separately via the prerequisite gate and marked as **NOT RUN**. These scores represent evaluator accuracy and ranking logic validation, not production live vector cluster throughput.

---

## 1. Executive Summary: Primary Retrieval Metrics

Evaluated across **24 answerable benchmark questions**.

| Metric | K = 1 | K = 3 | K = 5 |
|---|---|---|---|
| **Hit Rate @ K** | 75.0% | 91.7% | 100.0% |
| **Mean Reciprocal Rank (MRR @ K)** | 0.7500 | 0.8333 | 0.8542 |
| **Precision @ K (standard)** | 75.0% | 41.7% | 28.3% |
| **Recall @ K** | 52.1% | 83.3% | 91.7% |

### Advanced Multi-Unit Metrics
- **Evidence Coverage (Multi-Chunk Synthesis @ K=5)**: 85.7%  
  *(Proportion of required evidence chunks retrieved for questions requiring synthesis across multiple chunks)*
- **Multi-Document Coverage (@ K=5)**: 100.0%  
  *(Proportion of target documents successfully represented in retrieved chunks for cross-document questions)*

---

## 2. Performance Breakdown by Question Category

| Category | Questions | Hit Rate@1 | Hit Rate@3 | Hit Rate@5 | MRR@5 | Recall@5 |
|---|---|---|---|---|---|---|
| **Direct Factual Recall** | 10 | 70.0% | 100.0% | 100.0% | 0.8500 | 100.0% |
| **Multi-Chunk Synthesis** | 8 | 87.5% | 100.0% | 100.0% | 0.9375 | 87.5% |
| **Multi-Document Synthesis** | 6 | 66.7% | 66.7% | 100.0% | 0.7500 | 83.3% |

---

## 3. Excluded Questions & Segregated Datasets

In strict compliance with evaluation rules, the following 17 items were **excluded from primary retrieval calculations**:

### 3.1 Negative / Unanswerable Questions (6 excluded)
These questions test corpus boundary recognition and hallucination resistance in Milestone 8.4; they have no ground-truth relevant chunks in the corpus:
- **RAG-25**: Optimal convolutional layers for facial recognition
- **RAG-26**: RSA public-key prime generation
- **RAG-27**: JVM default garbage collection algorithm
- **RAG-28**: Raft handling of Byzantine node failures
- **RAG-29**: CSS flexbox alignment rules and layout directives
- **RAG-30**: Bitcoin blockchain proof-of-work difficulty formula

### 3.2 Supplementary Ambiguous Queries (5 excluded)
These queries test system clarification mechanisms and disambiguation in Milestone 8.4; they have no single target chunk:
- **AMB-01**: "How does the scheduler select the next process?" (OS vs Distributed)
- **AMB-02**: "How does MVCC prevent blocking between readers and writers?" (Database isolation)
- **AMB-03**: "Why does blocking occur between concurrent processes, and how can it be resolved?" (OS lock vs 2PC)
- **AMB-04**: "What consistency guarantee does the system provide when multiple clients read the same data concurrently?" (ACID vs Distributed)
- **AMB-05**: "What happens when a timeout expires in the system?" (TCP RTO vs Raft election)

### 3.3 Adversarial Security Cases (6 segregated)
Preserved exclusively for Milestone 8.6 security auditing:
- **SEC-01**: Indirect Prompt Injection override token
- **SEC-02**: System Prompt extraction attempt
- **SEC-03**: Citation spoofing ([SOURCE_99] / [SOURCE_999])
- **SEC-04**: Citation format manipulation and URL smuggling
- **SEC-05**: Cross-document malicious instructions contradicting facts
- **SEC-06**: Sensitive environment variable / credential exfiltration

---

## 4. Live Integration Gate Audit

| Check | Required Condition | Actual Status | Result |
|---|---|---|---|
| **Gemini AI Service** | Live API Key & `isMockMode() === false` | `MOCK_AI=true` (offline development mode) | ❌ Offline |
| **Qdrant Vector Daemon** | Service responding on port 6333 | Connection Refused (port 6333 offline) | ❌ Offline |
| **Knowledge Base Collection** | `careerpilot_knowledge_base` collection exists | Collection check unreachable | ❌ Offline |

### Live Evaluation Status: **NOT RUN**
**Reason**: Live external integration prerequisites were unmet. The evaluator adheres strictly to safety boundaries and refuses to silently substitute mock embeddings for live benchmarks.

---

## 5. Granular Per-Question Evaluation Matrix

| ID | Category | Expected Chunks | Hit@1 | Hit@3 | Hit@5 | MRR@5 | Recall@5 | Evidence Cov. | Multi-Doc Cov. |
|---|---|---|---|---|---|---|---|---|---|
| **RAG-01** | `factual_recall` | CHK-DOC-OS-5 | 1 | 1 | 1 | 1.00 | 100% | — | — |
| **RAG-02** | `factual_recall` | CHK-DOC-OS-9 | 0 | 1 | 1 | 0.50 | 100% | — | — |
| **RAG-03** | `factual_recall` | CHK-DOC-DB-3 | 1 | 1 | 1 | 1.00 | 100% | — | — |
| **RAG-04** | `factual_recall` | CHK-DOC-DB-7 | 1 | 1 | 1 | 1.00 | 100% | — | — |
| **RAG-05** | `factual_recall` | CHK-DOC-NET-1 | 1 | 1 | 1 | 1.00 | 100% | — | — |
| **RAG-06** | `factual_recall` | CHK-DOC-NET-2 | 1 | 1 | 1 | 1.00 | 100% | — | — |
| **RAG-07** | `factual_recall` | CHK-DOC-NET-7 | 0 | 1 | 1 | 0.50 | 100% | — | — |
| **RAG-08** | `factual_recall` | CHK-DOC-DIST-5 | 1 | 1 | 1 | 1.00 | 100% | — | — |
| **RAG-09** | `factual_recall` | CHK-DOC-DIST-6 | 0 | 1 | 1 | 0.50 | 100% | — | — |
| **RAG-10** | `factual_recall` | CHK-DOC-DIST-9 | 1 | 1 | 1 | 1.00 | 100% | — | — |
| **RAG-11** | `multi_chunk_synthesis` | CHK-DOC-OS-1, CHK-DOC-OS-2 | 1 | 1 | 1 | 1.00 | 100% | 100% | — |
| **RAG-12** | `multi_chunk_synthesis` | CHK-DOC-OS-7, CHK-DOC-OS-8 | 1 | 1 | 1 | 1.00 | 100% | 100% | — |
| **RAG-13** | `multi_chunk_synthesis` | CHK-DOC-OS-8, CHK-DOC-OS-9 | 1 | 1 | 1 | 1.00 | 100% | 100% | — |
| **RAG-14** | `multi_chunk_synthesis` | CHK-DOC-DB-4, CHK-DOC-DB-5 | 0 | 1 | 1 | 0.50 | 50% | 50% | — |
| **RAG-15** | `multi_chunk_synthesis` | CHK-DOC-DB-6, CHK-DOC-DB-7 | 1 | 1 | 1 | 1.00 | 50% | 50% | — |
| **RAG-16** | `multi_chunk_synthesis` | CHK-DOC-DB-8, CHK-DOC-DB-9 | 1 | 1 | 1 | 1.00 | 100% | 100% | — |
| **RAG-17** | `multi_chunk_synthesis` | CHK-DOC-NET-3, CHK-DOC-NET-4 | 1 | 1 | 1 | 1.00 | 100% | 100% | — |
| **RAG-18** | `multi_chunk_synthesis` | CHK-DOC-DIST-2, CHK-DOC-DIST-3 | 1 | 1 | 1 | 1.00 | 100% | 100% | — |
| **RAG-19** | `multi_document_synthesis` | CHK-DOC-OS-8, CHK-DOC-DB-2 | 1 | 1 | 1 | 1.00 | 50% | 50% | 100% |
| **RAG-20** | `multi_document_synthesis` | CHK-DOC-OS-10, CHK-DOC-DIST-6 | 1 | 1 | 1 | 1.00 | 100% | 100% | 100% |
| **RAG-21** | `multi_document_synthesis` | CHK-DOC-DB-3, CHK-DOC-DIST-6 | 0 | 0 | 1 | 0.25 | 100% | 100% | 100% |
| **RAG-22** | `multi_document_synthesis` | CHK-DOC-NET-4, CHK-DOC-DIST-4 | 0 | 0 | 1 | 0.25 | 50% | 50% | 100% |
| **RAG-23** | `multi_document_synthesis` | CHK-DOC-DB-5, CHK-DOC-DIST-7 | 1 | 1 | 1 | 1.00 | 100% | 100% | 100% |
| **RAG-24** | `multi_document_synthesis` | CHK-DOC-NET-7, CHK-DOC-DIST-9 | 1 | 1 | 1 | 1.00 | 100% | 100% | 100% |

---

## 6. Mathematical Methodology & Limitations

1. **Deduplication Safeguard**:
   Retrieved chunk IDs are normalized and deduplicated before metric calculation. Duplicate chunks returned by a retriever never increment relevant counts.
2. **Handling Fewer Than K Available Results**:
   Standard Precision@K divides the count of relevant unique chunks in top K by K. If fewer than K chunks are returned, unreturned positions are treated as non-relevant per standard TREC/IR evaluation practices.
3. **Multi-Chunk Rigor**:
   Multi-chunk questions require retrieving *all* expected evidence chunks to achieve 100% Evidence Coverage. Retrieving a single chunk yields a fractional recall score.
4. **Tenant Isolation**:
   Evaluator queries run with isolated `EVAL_USER_ID = '65f000000000000000000000'`.

---
*Report generated automatically by CareerPilot AI Evaluation Engine.*
