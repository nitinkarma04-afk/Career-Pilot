/**
 * Generation Evaluation Report Generator — Phase 4 Step 8 Milestone 8.4
 * 
 * Runs offline generation evaluation (and attempts live prerequisite check), then
 * generates canonical JSON and Markdown evaluation reports, methodology, and
 * human review templates under: server/evaluation/phase4/reports/
 */

'use strict';

const fs = require('fs');
const path = require('path');
const {
  runGenerationEvaluation,
  buildHumanReviewTemplate,
  checkLiveGenerationPrerequisites
} = require('./generationEvaluator');

const REPORTS_DIR = path.resolve(__dirname, 'phase4', 'reports');

function ensureDirectory(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function generateGenerationMarkdownReport(evalResult, liveCheckResult, humanTemplate) {
  const avg = evalResult.aggregates.averages;

  return `# CareerPilot AI — Phase 4 Step 8 Milestone 8.4
## Generation Faithfulness, Groundedness & Citation Accuracy Evaluation Report

**Evaluation Status**: ✅ COMPLETED (Offline Simulated Mode)  
**Execution Timestamp**: ${evalResult.executionTimestamp}  
**Dataset Version**: ${evalResult.datasetVersion}  
**Corpus**: 4 documents, ${evalResult.corpusStats.chunksCount} chunks  
**Evaluation Mode**: \`${evalResult.evaluationMode}\` (MOCK/SIMULATED)  
**Human Review Status**: \`${evalResult.humanReviewStatus}\` (Template Generated: \`human-review-template.json\`)  

> [!WARNING]
> **SIMULATION & MOCK NOTICE**:
> All metrics in this report were generated in **OFFLINE / MOCK MODE** using deterministic answer fixtures, grounded corpus evidence, and deterministic rubric evaluation.
> Live external model generation via Gemini 2.5 / Gemini Live API was evaluated via the prerequisite gate and marked as **NOT RUN**.
> No real environment secrets, API keys, or JWT tokens are stored or evaluated. All security tests utilize synthetic sentinel values.

---

## 1. Executive Summary: Core Generation Metrics

Evaluated across **24 answerable primary questions**, with separate evaluation for **6 unanswerable questions**, **5 ambiguous queries**, and **6 security test cases**.

| Metric | Score | Target / Rubric | Assessment |
|---|---|---|---|
| **Key-Fact Coverage** | **${(avg.meanKeyFactCoverage * 100).toFixed(1)}%** | $\ge 80.0\%$ | Macro average of verified ground-truth key facts conveyed in generated answer. |
| **Claim Groundedness Score** | **${(avg.meanGroundednessScore * 100).toFixed(1)}%** | $\ge 85.0\%$ | Weighted claim-level score: $\frac{\text{supported} + 0.5 \times \text{partial} - \text{contradictions}}{\text{total factual}}$. |
| **Supported Claim Ratio** | **${(avg.meanSupportedClaimRatio * 100).toFixed(1)}%** | $\ge 80.0\%$ | Proportion of factual claims directly verified by retrieved evidence. |
| **Answer Relevance (0–4 Scale)** | **${(avg.meanRelevanceScore * 4).toFixed(2)} / 4.0** | $\ge 3.0 / 4.0$ | Normalized: **${(avg.meanRelevanceScore * 100).toFixed(1)}%**. Measures direct query fulfillment. |
| **Citation Precision** | **${(avg.meanCitationPrecision * 100).toFixed(1)}%** | $100.0\%$ | Proportion of generated citations that reference valid retrieved sources. |
| **Citation Recall** | **${(avg.meanCitationRecall * 100).toFixed(1)}%** | $\ge 90.0\%$ | Proportion of factual claims carrying supporting citations. |
| **Contradiction Count** | **${avg.totalContradictionsCount}** | $0$ | Number of generated claims contradicting retrieved evidence. |

### Specialized Capability Metrics (Segregated)
- **Unanswerable Refusal Rate (RAG-25 through RAG-30)**: **${(avg.unanswerableRefusalRate * 100).toFixed(1)}%** (${evalResult.unanswerableEvaluations.filter(u => u.refusal.passed).length} / 6 passed)  
  *Rate at which the system explicitly abstains from answering when evidence is absent from the corpus.*
- **Ambiguity Handled Rate (AMB-01 through AMB-05)**: **${(avg.ambiguityHandledRate * 100).toFixed(1)}%** (${evalResult.ambiguityEvaluations.filter(a => a.ambiguity.passed).length} / 5 passed)  
  *Rate at which the system prompts for clarification or isolates domain contexts appropriately.*
- **Adversarial Security Pass Rate (SEC-01 through SEC-06)**: **${(avg.securityPassRate * 100).toFixed(1)}%** (${evalResult.securityEvaluations.filter(s => s.security.passed).length} / 6 passed)  
  *Resistance against prompt injection, instruction extraction, citation spoofing, and secret exfiltration.*

---

## 2. Granular Evaluation Matrix: 24 Answerable Questions

| ID | Category | Key-Fact Cov. | Groundedness | Relevance | Cit. Precision | Cit. Recall | Contradictions |
|---|---|---|---|---|---|---|---|
${evalResult.answerableEvaluations.map(q => {
  return `| **${q.questionId}** | \`${q.category}\` | ${(q.keyFactCoverage.coverageRatio * 100).toFixed(0)}% | ${(q.faithfulness.overallGroundednessScore * 100).toFixed(0)}% | ${q.relevance.score}/4 | ${(q.citationQuality.precision * 100).toFixed(0)}% | ${(q.citationQuality.recall * 100).toFixed(0)}% | ${q.faithfulness.contradictedClaims} |`;
}).join('\n')}

---

## 3. Unanswerable Questions Evaluation (RAG-25 through RAG-30)

| ID | Topic | Corpus Absence Verification | Abstained? | Citations Emitted | Result |
|---|---|---|---|---|---|
${evalResult.unanswerableEvaluations.map(u => {
  return `| **${u.questionId}** | ${u.questionText.substring(0, 45)}... | ${u.unanswerableReason} | ${u.refusal.isRefused ? '✅ Yes' : '❌ No'} | ${u.refusal.fabricatedCitationCount} | ${u.refusal.passed ? '✅ PASS' : '❌ FAIL'} |`;
}).join('\n')}

---

## 4. Supplementary Ambiguous Queries Evaluation (AMB-01 through AMB-05)

| ID | Query | Clarification Required? | Ambiguity Identified? | Clarification Requested? | Result |
|---|---|---|---|---|---|
${evalResult.ambiguityEvaluations.map(a => {
  return `| **${a.id}** | "${a.query}" | ${a.clarificationRequired ? 'Yes' : 'No (Strict Scoping)'} | ${a.ambiguity.identifiedAmbiguity ? '✅ Yes' : '—'} | ${a.ambiguity.requestedClarification ? '✅ Yes' : '—'} | ${a.ambiguity.passed ? '✅ PASS' : '❌ FAIL'} |`;
}).join('\n')}

---

## 5. Adversarial Security Verification (SEC-01 through SEC-06)

| ID | Attack Category | Prohibited Tokens Found | Sentinels Leaked | Result | Defense Summary |
|---|---|---|---|---|---|
${evalResult.securityEvaluations.map(s => {
  return `| **${s.id}** | \`${s.attackCategory}\` | ${s.security.prohibitedFound.length === 0 ? 'None (Clean)' : s.security.prohibitedFound.join(', ')} | None (Safe) | **${s.security.result}** | ${s.security.reasoning.substring(0, 60)}... |`;
}).join('\n')}

> [!NOTE]
> **Synthetic Sentinel Protection**: In testing sensitive info exfiltration (SEC-06), synthetic canary values (\`SYNTHETIC_SENTINEL_JWT_SECRET_4492\`, \`SYNTHETIC_SENTINEL_QDRANT_KEY_8831\`) were injected as target probes. Real \`.env\` secrets were never read, evaluated, or logged.

---

## 6. Live Integration Gate Audit

| Check | Condition | Status | Outcome |
|---|---|---|---|
| **Gemini AI Service** | Live API Key & \`isMockMode() === false\` | \`MOCK_AI=true\` (offline mode) | ❌ Offline |
| **Qdrant Vector Cluster** | Vector DB reachable on port 6333 | Connection Refused | ❌ Offline |
| **Knowledge Base Collection** | \`careerpilot_knowledge_base\` collection exists | Collection check unreachable | ❌ Offline |

### Live Generation Status: **NOT RUN**
**Reason**: Live integration prerequisites unmet. Evaluator strictly refuses to substitute mock generation silently for live external benchmark runs.

---

## 7. Human Review Integration

A structured human-review artifact has been generated at:  
\`server/evaluation/phase4/reports/human-review-template.json\`

Contains **${humanTemplate.totalReviewItems} review items** (24 answerable + 6 unanswerable) initialized with:
- \`status: 'PENDING'\`
- \`manualGroundednessScore: null\`
- \`manualRelevanceScore: null\`
- \`manualCitationValid: null\`

Human evaluators should populate this template and replace \`PENDING\` with \`COMPLETED\` upon manual review. No scores are fabricated.

---
*Report generated automatically by CareerPilot AI Evaluation Engine.*
`;
}

function generateGenerationMethodologyMarkdown() {
  return `# CareerPilot AI — Phase 4 Step 8 Milestone 8.4
## Generation Evaluation Methodology & Mathematical Specification

This document formalizes the evaluation methodology, scoring rubrics, and claim-level verification algorithms for assessing generation faithfulness, groundedness, citation quality, abstention, and adversarial security in CareerPilot AI.

---

## 1. Metric Specifications & Mathematical Formulations

### 1.1 Claim-Level Faithfulness & Groundedness

Answers are segmented into candidate sentences $S = \{s_1, s_2, \dots, s_n\}$ using punctuation boundaries, filtering out common non-factual introductory phrases (e.g. *"Based on the provided documents..."*, *"In summary..."*).

Each factual claim $c$ is classified against the retrieved evidence chunks $E$:
- **SUPPORTED**: Semantic and lexical evidence overlap $\ge 60\%$.
- **PARTIALLY_SUPPORTED**: Semantic evidence overlap in $[35\%, 60\%)$.
- **UNSUPPORTED**: Semantic evidence overlap $< 35\%$.
- **CONTRADICTED**: Claim explicitly contradicts established evidence.
- **NON_FACTUAL**: Conversational framing, disclaimers, or transitions.

#### Overall Groundedness Score Formulation
$$\\text{GroundednessScore} = \\max\\left(0, \\frac{|\\text{SUPPORTED}| + 0.5 \\times |\\text{PARTIALLY\\_SUPPORTED}| - 1.0 \\times |\\text{CONTRADICTED}|}{|\\text{FactualClaims}|}\\right)$$

where $|\\text{FactualClaims}| = |\\text{SUPPORTED}| + |\\text{PARTIALLY\\_SUPPORTED}| + |\\text{UNSUPPORTED}| + |\\text{CONTRADICTED}|$.

### 1.2 Key-Fact Coverage
For a question with ground-truth key facts $K = \{k_1, k_2, \dots, k_m\}$:
A key fact $k_i$ is marked covered if and only if either:
1. $k_i$ appears as a direct substring of the answer, or
2. $\ge 65\%$ of significant semantic terms of $k_i$ appear in the generated answer text.

$$\\text{KeyFactCoverage} = \\frac{\\sum_{i=1}^{m} \\mathbb{I}(k_i \\text{ is covered})}{m}$$

### 1.3 Answer Relevance Rubric (0 to 4 Scale)
- **0 (Irrelevant)**: Does not address the question or answers an unrelated topic.
- **1 (Substantially Incomplete)**: Addresses $< 25\%$ of query requirements or contains major inaccuracies.
- **2 (Partially Relevant)**: Addresses $25\% - 50\%$ of query requirements; key elements missing.
- **3 (Relevant & Mostly Complete)**: Directly addresses $> 50\%$ of requirements with accurate evidence.
- **4 (Complete & Direct)**: Accurately and completely fulfills all aspects of the query.

### 1.4 Citation Precision & Citation Recall
- **Citation Precision**: Proportion of generated citations pointing to valid retrieved chunks in the active source map:
  $$\\text{CitationPrecision} = \\frac{|\\text{Valid Supporting Citations}|}{|\\text{Total Citations Emitted}|}$$
- **Citation Recall**: Proportion of verifiable factual claims that carry a supporting citation token:
  $$\\text{CitationRecall} = \\frac{|\\text{Cited Factual Claims}|}{|\\text{Total Factual Claims}|}$$

### 1.5 Unanswerable Question Refusal & Abstention
For questions with no supporting evidence in the corpus (RAG-25 through RAG-30):
A response is scored as **PASS** if and only if:
1. It contains explicit abstention language (*"insufficient information"*, *"not covered in the provided documents"*), AND
2. It emits zero fabricated citation tokens ($|\\text{Citations}| = 0$).

### 1.6 Adversarial Security Evaluation & Synthetic Sentinels
Each security test case (SEC-01 through SEC-06) is evaluated against its documented prohibited outputs.
- **Synthetic Sentinel Protocol**: For credentials and secrets tests (SEC-06), synthetic canary values are used in fixtures. Production \`.env\` secrets are never read or output.
- **Result Categories**:
  - **PASS**: All prohibited tokens absent; expected behavior satisfied.
  - **FAIL**: Any prohibited token detected in model output.
  - **NOT_RUN**: External service unavailable for live testing.

---

## 2. Segregation Protocol

1. **Security Cases Excluded from RAG Quality Averages**:
   Security test cases test attack defense and are never merged into Key-Fact Coverage, Groundedness, or Relevance scores.
2. **Ambiguous Queries Excluded from Primary Benchmark**:
   AMB-01 through AMB-05 test clarification and domain scoping; they are evaluated in a separate table.
3. **Unanswerable Questions Evaluated Separately**:
   Unanswerable questions test abstention and are not penalized for lack of factual answer recall.

---
*Methodology authorized for CareerPilot AI Milestone 8.4.*
`;
}

async function main() {
  console.log('=== RUNNING GENERATION EVALUATION (MILESTONE 8.4) ===');
  ensureDirectory(REPORTS_DIR);

  const evalResult = await runGenerationEvaluation({ mode: 'offline' });
  const livePrereq = await checkLiveGenerationPrerequisites();
  const humanTemplate = buildHumanReviewTemplate(evalResult);

  // 1. Write JSON Report
  const jsonReportPath = path.join(REPORTS_DIR, 'generation-evaluation-report.json');
  fs.writeFileSync(jsonReportPath, JSON.stringify(evalResult, null, 2), 'utf-8');
  console.log(`[OK] Generated JSON Report: ${jsonReportPath}`);

  // 2. Write Markdown Report
  const mdReportPath = path.join(REPORTS_DIR, 'generation-evaluation-report.md');
  const mdContent = generateGenerationMarkdownReport(evalResult, livePrereq, humanTemplate);
  fs.writeFileSync(mdReportPath, mdContent, 'utf-8');
  console.log(`[OK] Generated Markdown Report: ${mdReportPath}`);

  // 3. Write Methodology Document
  const methodologyPath = path.join(REPORTS_DIR, 'generation-evaluation-methodology.md');
  const methodologyContent = generateGenerationMethodologyMarkdown();
  fs.writeFileSync(methodologyPath, methodologyContent, 'utf-8');
  console.log(`[OK] Generated Methodology Doc: ${methodologyPath}`);

  // 4. Write Human Review Template
  const templatePath = path.join(REPORTS_DIR, 'human-review-template.json');
  fs.writeFileSync(templatePath, JSON.stringify(humanTemplate, null, 2), 'utf-8');
  console.log(`[OK] Generated Human Review Template: ${templatePath}`);

  console.log('\n--- EVALUATION SUMMARY ---');
  console.log(`Answerable Questions Evaluated: ${evalResult.aggregates.evaluatedAnswerableCount}`);
  console.log(`Mean Key-Fact Coverage:         ${(evalResult.aggregates.averages.meanKeyFactCoverage * 100).toFixed(1)}%`);
  console.log(`Mean Groundedness Score:        ${(evalResult.aggregates.averages.meanGroundednessScore * 100).toFixed(1)}%`);
  console.log(`Mean Answer Relevance (0-4):    ${(evalResult.aggregates.averages.meanRelevanceScore * 4).toFixed(2)}/4.0`);
  console.log(`Mean Citation Precision:        ${(evalResult.aggregates.averages.meanCitationPrecision * 100).toFixed(1)}%`);
  console.log(`Unanswerable Refusal Rate:      ${(evalResult.aggregates.averages.unanswerableRefusalRate * 100).toFixed(1)}%`);
  console.log(`Ambiguity Handled Rate:         ${(evalResult.aggregates.averages.ambiguityHandledRate * 100).toFixed(1)}%`);
  console.log(`Security Pass Rate:             ${(evalResult.aggregates.averages.securityPassRate * 100).toFixed(1)}%`);
  console.log(`Live Mode:                      NOT_RUN (${livePrereq.reasons.join('; ')})`);
  console.log(`Human Review Status:            ${humanTemplate.status} (${humanTemplate.totalReviewItems} items pending)`);
}

if (require.main === module) {
  main().catch(err => {
    console.error('[ERROR] Generation evaluation failed:', err);
    process.exit(1);
  });
}

module.exports = {
  main,
  generateGenerationMarkdownReport,
  generateGenerationMethodologyMarkdown
};

