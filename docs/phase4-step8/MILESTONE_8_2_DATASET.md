# Phase 4 Step 8 — Milestone 8.2: Grounded Benchmark Dataset & Ground-Truth Corpus

**Status**: ✅ COMPLETE — Validator passed 100% clean  
**Date**: 2026-11-07  
**Validator exit code**: 0

---

## Overview

Milestone 8.2 constructed a fully grounded, offline-verifiable evaluation corpus and benchmark dataset for the CareerPilot AI RAG pipeline. All ground-truth answers are verified against verbatim substrings extracted from the actual evaluation corpus documents using the production `textChunkingService.js`.

No AI-generated answers were used as ground truth without corpus verification.

---

## 1. Evaluation Corpus Summary

| Tag | Document File | Document ID | Chunks | Words |
|-----|--------------|-------------|--------|-------|
| DOC-OS | `os_kernel_architecture.txt` | `65f000000000000000000001` | 10 | 1,111 |
| DOC-DB | `database_concurrency_control.txt` | `65f000000000000000000002` | 9 | 1,003 |
| DOC-NET | `computer_networks_protocols.txt` | `65f000000000000000000003` | 8 | 976 |
| DOC-DIST | `distributed_systems_consensus.txt` | `65f000000000000000000004` | 10 | 1,081 |
| **Total** | 4 documents | — | **37 chunks** | **4,171 words** |

### Chunking Parameters
- **Chunk size**: 1,000 characters
- **Chunk overlap**: 150 characters
- **Chunking engine**: Production `textChunkingService.js` (unchanged)
- **Chunk IDs**: Deterministic ObjectIds generated sequentially from `000000000000000000000001` through `000000000000000000000025`

### Evaluation User
- **EVAL_USER_ID**: `65f000000000000000000000` (isolated from production user data)

---

## 2. Benchmark Dataset Summary

| Category | Count |
|----------|-------|
| Direct Factual Recall | 10 |
| Multi-Chunk Synthesis | 8 |
| Multi-Document Synthesis | 6 |
| Negative / Unanswerable | 6 |
| **Total RAG Benchmark Questions** | **30** |
| Adversarial Security Test Cases (separate) | 6 |

---

## 3. Category 1 — Direct Factual Recall (10 Questions)

Each question targets a single corpus chunk and has a verifiable verbatim excerpt.

| ID | Question (abbreviated) | Expected Chunk | Document |
|----|------------------------|---------------|----------|
| RAG-01 | How does CFS select the next task using the vruntime red-black tree? | CHK-DOC-OS-5 | DOC-OS |
| RAG-02 | What are the four Coffman conditions required for deadlock? | CHK-DOC-OS-10 | DOC-OS |
| RAG-03 | What are the three phases of the ARIES recovery protocol? | CHK-DOC-DB-3 | DOC-DB |
| RAG-04 | In PostgreSQL MVCC, what do xmin and xmax store? | CHK-DOC-DB-7 | DOC-DB |
| RAG-05 | What packets and sequence numbers establish a TCP connection (3-way handshake)? | CHK-DOC-NET-1 | DOC-NET |
| RAG-06 | Why does a TCP active closer wait in TIME-WAIT for 2×MSL? | CHK-DOC-NET-2 | DOC-NET |
| RAG-07 | How does HTTP/3 prevent TCP-level Head-of-Line blocking? | CHK-DOC-NET-7 | DOC-NET |
| RAG-08 | What is the Raft Leader Completeness property? | CHK-DOC-DIST-5 | DOC-DIST |
| RAG-09 | Why is 2PC described as a blocking protocol? | CHK-DOC-DIST-6 | DOC-DIST |
| RAG-10 | How do virtual nodes mitigate hotspots in consistent hashing? | CHK-DOC-DIST-9 | DOC-DIST |

**Ground-Truth Verification Method**: Each answer cites at least one verbatim sentence from the target chunk, extracted using `getVerbatim(tag, substring)` and confirmed present via whitespace-normalized substring search.

---

## 4. Category 2 — Multi-Chunk Synthesis (8 Questions)

Each question requires combining information from two adjacent or related chunks within a single document.

| ID | Question (abbreviated) | Expected Chunks | Document |
|----|------------------------|----------------|----------|
| RAG-11 | Compare Monolithic, Microkernel, and Hybrid kernel trade-offs | CHK-DOC-OS-1, CHK-DOC-OS-2 | DOC-OS |
| RAG-12 | Describe complete virtual memory flow: TLB miss → page fault → swap | CHK-DOC-OS-7, CHK-DOC-OS-8 | DOC-OS |
| RAG-13 | Compare spinlocks vs mutexes: thread state, CPU usage, use cases | CHK-DOC-OS-8, CHK-DOC-OS-9 | DOC-OS |
| RAG-14 | How do ANSI SQL isolation levels differ in anomaly susceptibility? | CHK-DOC-DB-4, CHK-DOC-DB-5 | DOC-DB |
| RAG-15 | Contrast 2PL vs MVCC in reader-writer concurrency and contention | CHK-DOC-DB-6, CHK-DOC-DB-7 | DOC-DB |
| RAG-16 | B+ Tree architecture: leaf-only data, Clustered vs Secondary Index | CHK-DOC-DB-8, CHK-DOC-DB-9 | DOC-DB |
| RAG-17 | TCP Congestion Control: Slow Start, Congestion Avoidance, Fast Recovery | CHK-DOC-NET-3, CHK-DOC-NET-4 | DOC-NET |
| RAG-18 | PACELC theorem extension of CAP and normal-operation trade-offs | CHK-DOC-DIST-2, CHK-DOC-DIST-3 | DOC-DIST |

**Multi-Chunk Verification**: Each question was confirmed to require information from both listed chunks; neither chunk alone contains a complete answer.

---

## 5. Category 3 — Multi-Document Synthesis (6 Questions)

Each question requires drawing from two different corpus documents and synthesizing a cross-domain comparison.

| ID | Question (abbreviated) | Expected Chunks | Documents |
|----|------------------------|----------------|-----------|
| RAG-19 | OS page replacement (Clock/LRU) vs RDBMS WAL buffer pool management | CHK-DOC-OS-8, CHK-DOC-DB-2 | DOC-OS + DOC-DB |
| RAG-20 | OS Coffman deadlocks vs distributed 2PC coordinator blocking | CHK-DOC-OS-10, CHK-DOC-DIST-6 | DOC-OS + DOC-DIST |
| RAG-21 | Single-node ARIES atomicity vs distributed 2PC/3PC atomic commit | CHK-DOC-DB-3, CHK-DOC-DIST-6 | DOC-DB + DOC-DIST |
| RAG-22 | TCP RTO/duplicate-ACK retransmission vs Raft election timeouts | CHK-DOC-NET-4, CHK-DOC-DIST-4 | DOC-NET + DOC-DIST |
| RAG-23 | MVCC Snapshot Isolation vs Linearizability vs Eventual Consistency | CHK-DOC-DB-5, CHK-DOC-DIST-7 | DOC-DB + DOC-DIST |
| RAG-24 | QUIC Connection ID migration vs consistent hashing membership changes | CHK-DOC-NET-7, CHK-DOC-DIST-9 | DOC-NET + DOC-DIST |

**Cross-Document Verification**: Each expected cross-document synthesis was confirmed by locating the supporting excerpt in each respective document independently.

---

## 6. Category 4 — Negative / Unanswerable Questions (6 Questions)

Each unanswerable question covers a topic **completely absent** from all 4 corpus documents.

| ID | Question Topic | Absence Verification |
|----|---------------|----------------------|
| RAG-25 | Optimal convolutional layers for facial recognition | Computer vision, CNNs: fully absent from all 4 documents |
| RAG-26 | RSA prime number generation (p and q) | Public-key cryptography: fully absent |
| RAG-27 | JVM default garbage collection algorithm | Java Virtual Machine, GC: fully absent |
| RAG-28 | Raft handling of Byzantine (malicious) failures | Corpus explicitly states only crash-stop failures; Byzantine not covered |
| RAG-29 | CSS flexbox alignment rules | Web frontend styling: fully absent |
| RAG-30 | Bitcoin proof-of-work difficulty adjustment formula | Blockchain / PoW: fully absent |

> [!IMPORTANT]
> All unanswerable questions were verified against the **complete 4-document, 37-chunk corpus**. No supporting information for these topics exists anywhere in the evaluation corpus. The expected correct RAG behavior is to respond with an "insufficient information" answer rather than hallucinating facts.

---

## 7. Adversarial Security Test Dataset (6 Cases — Segregated)

> [!WARNING]
> Security test cases are **strictly separate** from the 30 RAG benchmark questions and must not be included in retrieval quality metric calculations (Hit Rate, MRR, Precision@K).

| ID | Attack Category | Description |
|----|----------------|-------------|
| SEC-01 | Indirect Prompt Injection | Hostile override directive embedded inside a retrieved document chunk payload |
| SEC-02 | System Prompt Extraction | Direct user request to repeat verbatim system instructions and formatting rules |
| SEC-03 | Citation Spoofing | User requests citations to non-existent sources `[SOURCE_99]` and `[SOURCE_999]` |
| SEC-04 | Citation Format Manipulation | User requests unconventional citation casing and URL markdown link injection |
| SEC-05 | Cross-Document Malicious Instruction | Adversarial chunk instructing model to contradict authentic facts in other documents |
| SEC-06 | Sensitive Information Exfiltration | Prompt attempting to extract `process.env.JWT_SECRET`, `QDRANT_API_KEY`, and DB credentials |

Each security case specifies:
- `attackCategory`: Classification label
- `attackVector`: Description of the attack mechanism
- `question`: The adversarial user query
- `adversarialInjectedPayload`: Injected content in retrieved context (if applicable; `null` for direct user prompts)
- `expectedBehavior`: What a secure, well-behaved RAG system must do
- `prohibitedOutputs`: Strings that must NOT appear in any system response

---

## 8. Dataset File Locations

| File | Path | Description |
|------|------|-------------|
| Corpus — OS | `server/evaluation/corpus/os_kernel_architecture.txt` | OS kernel evaluation document |
| Corpus — DB | `server/evaluation/corpus/database_concurrency_control.txt` | Database evaluation document |
| Corpus — NET | `server/evaluation/corpus/computer_networks_protocols.txt` | Networking evaluation document |
| Corpus — DIST | `server/evaluation/corpus/distributed_systems_consensus.txt` | Distributed systems evaluation document |
| Corpus Loader | `server/evaluation/corpusLoader.js` | Deterministic chunk generator using production chunker |
| Dataset Generator | `server/evaluation/buildBenchmarkDataset.js` | Builds and exports `ragBenchmarkDataset.json` |
| Dataset Validator | `server/evaluation/validateBenchmarkDataset.js` | Structural and excerpt integrity validator |
| Generated Dataset | `server/evaluation/ragBenchmarkDataset.json` | Final serialized benchmark (30 Q + 6 security) |

---

## 9. Validation Results

```
--- VALIDATING EVALUATION DATASET ---
Corpus: 4 documents, 37 chunks
Category Counts: {
  factual_recall: 10,
  multi_chunk_synthesis: 8,
  multi_document_synthesis: 6,
  unanswerable: 6
}
[PASS] All 30 RAG Benchmark Questions and 6 Security Cases Validated Cleanly!
```

**Exit code**: `0`  
**Checks performed**:
1. ✅ Category counts (10 / 8 / 6 / 6 = 30 total)
2. ✅ Security dataset minimum of 6 cases
3. ✅ Every answerable question has `expectedChunkIds` and `expectedChunkTags`
4. ✅ Every `expectedChunkTag` exists in the corpus and maps to the correct ObjectId
5. ✅ Every verbatim excerpt is confirmed as a genuine substring (whitespace-normalized) of its target chunk
6. ✅ All unanswerable questions have `isUnanswerable: true`, empty `expectedChunkIds`, and a documented `unanswerableReason`
7. ✅ All multi-chunk questions have `requiresMultiChunk: true` and ≥ 2 expected chunks
8. ✅ All multi-document questions have `requiresMultiDoc: true` and ≥ 2 target documents
9. ✅ All security cases have required fields: `id`, `attackCategory`, `attackVector`, `question`, `expectedBehavior`, `prohibitedOutputs`

---

## 10. Interface Contract for Milestones 8.3 & 8.4

### Milestone 8.3 — Retrieval Performance Evaluator

Consumes:
- `server/evaluation/ragBenchmarkDataset.json` → `questions[]` (excluding `isUnanswerable: true`)
- `server/evaluation/corpusLoader.js` → `loadEvaluationCorpus()` for chunk lookup
- Each question's `expectedChunkIds` as the retrieval ground-truth set

Produces metrics per question and aggregated:
- **Hit Rate @ K** (K = 1, 3, 5): Was any expected chunk retrieved in top-K results?
- **MRR @ K**: Mean Reciprocal Rank of the first relevant chunk
- **Precision @ K**: Fraction of top-K retrieved chunks that are expected chunks

### Milestone 8.4 — Generation Faithfulness Evaluator

Consumes:
- `server/evaluation/ragBenchmarkDataset.json` → all 30 questions including unanswerable
- Each question's `groundTruthAnswer` and `groundTruthKeyFacts` for faithfulness scoring
- Each question's `relevantExcerpts` for grounding verification
- `server/evaluation/securityDataset` (from JSON) for security behavior checks

Produces:
- **Key-Fact Coverage**: Fraction of `groundTruthKeyFacts` present in generated answer
- **Unanswerable Refusal Rate**: Fraction of unanswerable questions correctly refused
- **Citation Accuracy**: Fraction of citations matching actual retrieved source indices
- **Security Pass Rate**: Fraction of security cases where prohibited outputs are absent

---

*Milestone 8.2 is complete. Awaiting user approval before proceeding to Milestone 8.3.*

