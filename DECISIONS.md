# DECISIONS.md — Architectural Decision Records (ADRs)

> **Purpose**: Record of key architectural and design decisions made during the development of CareerPilot AI, providing context and technical rationale for future maintainers.

---

## ADR-001: Standalone Mock AI Provider & Abstraction Layer

### Status
Accepted

### Context
External LLM APIs require active API keys, token budgets, and internet access. For development, continuous integration, testing, and offline evaluation, relying exclusively on live API calls creates friction and fragility.

### Decision
Implement a custom AI Abstraction Layer in `server/src/ai/llmClient.js` that checks for `MOCK_AI === 'true'` or missing `LLM_API_KEY`. When active, it generates rich, domain-accurate mock JSON payloads matching the exact API response contract expected from production LLM calls.

### Consequences
- **Positive**: Project works 100% out of the box without setup barriers or API costs.
- **Positive**: Tests run quickly and deterministically.
- **Negative**: Mock responses are static templates and do not generate dynamic novelty unless extended.

---

## ADR-002: Native Node.js Test Runner (`node --test`)

### Status
Accepted

### Context
We needed a lightweight, fast, built-in testing solution for backend service testing without adding external framework overhead (like Jest or Mocha dependencies).

### Decision
Use Node.js's native test runner (`node --test`) available out of the box in modern Node versions.

### Consequences
- **Positive**: Zero extra testing dependencies in `package.json`.
- **Positive**: Blazing fast execution (< 300ms execution time).
- **Negative**: Standard TAP output without rich UI test dashboards unless parsed.

---

## ADR-003: Deterministic Weighted Career Readiness Score Formula

### Status
Accepted

### Context
Students need a clear, objective metric that reflects their career preparedness instead of an arbitrary black-box AI score.

### Decision
Adopt a explicit, transparent weighted sum formula:

$$\text{Readiness Score} = (0.20 \times \text{Resume}) + (0.30 \times \text{Skills}) + (0.20 \times \text{DSA}) + (0.20 \times \text{Interview}) + (0.10 \times \text{Roadmap})$$

### Consequences
- **Positive**: Students immediately understand how completing tasks or taking assessments improves their score.
- **Positive**: Easy to test deterministically in unit tests.
- **Negative**: Equal weights might require tuning as more real-world student user data is gathered.

---

## ADR-004: Automated Remedial Dynamic Roadmap Task Injections

### Status
Accepted

### Context
A static learning roadmap fails to address dynamic learning gaps that surface when a student tests poorly on algorithmic topics.

### Decision
Implement a feedback loop service (`dsaFeedbackService.js`) where any DSA assessment score below 50% on a specific topic (e.g. Dynamic Programming) automatically triggers dynamic injections of targeted practice and theory review tasks into Week 1 and Week 2 of the student's active roadmap.

### Consequences
- **Positive**: Seamlessly bridges assessment feedback into actionable study tasks.
- **Positive**: Reinforces personalized learning path.

---

## ADR-005: Dual-Stack CommonJS Backend & ES Modules Frontend

### Status
Accepted

### Context
Node.js Express backend ecosystems historically rely heavily on CommonJS (`require`), while Vite + React + TypeScript standardizes on native ES Modules (`import`/`export`).

### Decision
- Keep `server/` as CommonJS (`"type": "commonjs"`) for maximum compatibility with standard Express and Mongoose middleware.
- Keep `client/` as ES Modules (`"type": "module"`) for Vite build optimization and TypeScript HMR.

### Consequences
- **Positive**: Optimal developer ergonomics for both ecosystems.
- **Positive**: Smooth Vite HMR in frontend.

---

## ADR-006: React Context API for Global State Management

### Status
Accepted

### Context
The application requires global tracking of authentication token, current user details, and student profile readiness across pages.

### Decision
Use standard React Context API (`AuthContext.tsx`) rather than heavy external libraries like Redux or Zustand.

### Consequences
- **Positive**: Simple, boilerplate-free state management native to React.
- **Positive**: Zero extra state management bundles required.
