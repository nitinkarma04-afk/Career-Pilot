# CareerPilot AI — Phase 4 Step 8 Milestone 8.3
## Retrieval Evaluation Methodology & Mathematical Specification

This document formalizes the evaluation methodology, metric definitions, and boundary conditions for evaluating semantic retrieval performance in the CareerPilot AI document intelligence system.

---

## 1. Grounded Benchmark Structure

The CareerPilot AI RAG benchmark comprises **37 corpus chunks** across 4 computer science domains:
1. **DOC-OS**: Operating System Kernel Architecture and Concurrency Management (10 chunks)
2. **DOC-DB**: Relational Database Concurrency Control and Storage Engines (9 chunks)
3. **DOC-NET**: Computer Networking Architecture and Transport Protocols (8 chunks)
4. **DOC-DIST**: Distributed Systems Fundamentals and Consensus Protocols (10 chunks)

### Question Population
- **Total in Dataset**: 41 items
  - **Evaluated Answerable Questions (24)**:
    - 10 Direct Factual Recall
    - 8 Multi-Chunk Synthesis
    - 6 Multi-Document Synthesis
  - **Excluded Negative/Unanswerable Questions (6)**: Tested in Milestone 8.4 for refusal accuracy.
  - **Excluded Supplementary Ambiguous Queries (5)**: Tested in Milestone 8.4 for disambiguation.
  - **Segregated Adversarial Security Cases (6)**: Tested in Milestone 8.6 for attack resistance.

---

## 2. Mathematical Metric Definitions

### 2.1 Hit Rate @ K
Hit Rate @ K measures whether at least one relevant document chunk appears in the top $K$ retrieved candidates.

$$\text{HitRate}@K = \begin{cases} 1 & \text{if } \exists c \in \text{TopK}(R) : c \in E \\ 0 & \text{otherwise} \end{cases}$$

where $R$ is the ordered list of retrieved chunks, $\text{TopK}(R)$ denotes the top $K$ unique chunks, and $E$ is the set of ground-truth relevant chunk IDs for the query.

### 2.2 Reciprocal Rank & Mean Reciprocal Rank (MRR @ K)
Reciprocal Rank evaluates the position of the *first* relevant chunk in the ranked results:

$$\text{RR}@K = \begin{cases} \frac{1}{\text{rank}_1} & \text{if } \exists c \in \text{TopK}(R) : c \in E \text{ at rank } \text{rank}_1 \le K \\ 0 & \text{otherwise} \end{cases}$$

The Mean Reciprocal Rank (MRR @ K) across $N$ evaluated queries is:

$$\text{MRR}@K = \frac{1}{N} \sum_{i=1}^{N} \text{RR}_i@K$$

### 2.3 Precision @ K & Fewer-Than-K Result Handling
Precision @ K measures the proportion of retrieved chunks in the top $K$ that are relevant:

$$\text{Precision}@K = \frac{|\text{TopK}(R) \cap E|}{K}$$

#### Standard IR Convention for Fewer Than K Results
When the retrieval engine returns $M < K$ items (for example, only 2 chunks are returned when $K = 5$):
- **Standard Formula**: Divisor remains $K$ (e.g. $1 / 5 = 0.2$). Missing positions are penalized as non-relevant, adhering to standard TREC and Information Retrieval conventions.
- **Diagnostic Precision**: For diagnostic transparency, the evaluator also records:
  $$\text{PrecisionAtAvailableK} = \frac{|\text{TopK}(R) \cap E|}{\min(K, M)}$$
  which measures the accuracy of the returned subset without volume penalization.

### 2.4 Recall @ K
Recall @ K measures the proportion of total relevant chunks that are successfully captured within the top $K$ results:

$$\text{Recall}@K = \frac{|\text{TopK}(R) \cap E|}{|E|}$$

where $|E|$ is the total number of expected chunks.

### 2.5 Multi-Chunk Evidence Coverage
For queries requiring multi-chunk synthesis ($|E| \ge 2$), retrieving a single chunk is insufficient to construct a complete answer. Evidence Coverage at $K = 5$ is defined as:

$$\text{EvidenceCoverage} = \frac{|\text{Top5}(R) \cap E|}{|E|}$$

A multi-chunk query achieves 100% Evidence Coverage if and only if all necessary evidence chunks are retrieved within top-5.

### 2.6 Multi-Document Coverage
For queries requiring cross-document synthesis across multiple target documents $D = \{d_1, d_2, \dots, d_m\}$ ($m \ge 2$):

$$\text{MultiDocCoverage} = \frac{|\{ d \in D \mid \exists c \in \text{Top5}(R) \cap E : \text{doc}(c) = d \}|}{|D|}$$

This metric penalizes retrieval models that only retrieve chunks from one document while failing to surface the second document necessary for synthesis.

---

## 3. Data Integrity & Deduplication Protocol

1. **Retrieved Deduplication**:
   If the retrieval system or vector database returns duplicate chunk IDs in the top $K$, the evaluator deduplicates them preserving first-seen rank order before metric calculation.
2. **Deterministic Evaluation User**:
   All benchmark evaluations are performed under `EVAL_USER_ID = '65f000000000000000000000'`. Production user data is never touched or queried.
3. **Strict Separation of Execution Modes**:
   - **Offline Mode**: Uses local deterministic scoring or mock vector ranking. Always labeled as `MOCK_SIMULATED`.
   - **Live Mode**: Requires active Gemini API key and running Qdrant instance. Strictly refuses silent fallback to mock mode.

---
*Document authorized for CareerPilot AI Milestone 8.3.*
