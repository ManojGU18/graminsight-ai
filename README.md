# GramInsight AI

**Turning Rural Data into Development Decisions**

GramInsight AI is a research-grade, AI-powered Rural Development Intelligence & Decision Support Platform built to help Gram Panchayats, Zilla Panchayat officials, policy researchers, and rural development organizations analyze village-level infrastructure gaps, retrieve grounded government scheme provisions via bilingual RAG, simulate budget allocations, and evaluate development impact using quasi-experimental econometrics.

---

## Core Capabilities & Architecture

### 1. Six-Pillar Village Infrastructure & Priority Ranking Engine
- Evaluates Gram Panchayats across **6 core rural infrastructure pillars** (`0–100` standardized index):
  1. **Drinking Water Availability** (LPCD supply, FHTC coverage, water quality)
  2. **Healthcare Accessibility** (PHC/Sub-Centre distance, maternal & cold-chain readiness)
  3. **Road Connectivity** (All-weather bitumen/CC road access, culvert drainage)
  4. **Electricity Reliability** (Daily feeder hours, DT capacity, voltage stability)
  5. **Education Infrastructure** (PTR norms, UDISE+ classroom condition, ICT & girls' toilets)
  6. **Sanitation & Waste Management** (ODF Plus status, greywater soak pits, storm-water drains)
- **Non-Linear Synergy & Bottleneck Scoring**: Combines customizable policy weights with severe-deprivation bottleneck penalties ($<40/100$) and cross-sector synergy adjustments (Water $\leftrightarrow$ Sanitation, Roads $\leftrightarrow$ Healthcare, Electricity $\leftrightarrow$ Education).
- **Missing-Value Epistemic Discipline**: Explicitly distinguishes unrecorded (`NULL`) survey fields from low scores without fabricating values, reporting completeness and confidence scores per village.

### 2. Bilingual Government Scheme RAG Pipeline (English & Kannada)
- **Two-Stage Hybrid Retrieval**: Bilingual query expansion (`English` $\leftrightarrow$ `ಕನ್ನಡ`), metadata filtering (sector & ministry), hybrid dense vector + BM25 lexical scoring, and cross-feature reranking (header concept match, eligibility clause density, mandatory document clause boost).
- **Document & Page-Level Grounding**: Indexes official rural development guidelines (Jal Jeevan Mission, Ayushman Bharat / NHM, PMGSY-III / Pragati Patha, RDSS / PM-KUSUM, Samagra Shiksha / Vivek Classrooms, SBM-G Phase-II) with exact page and section citations.
- **105-Question Bilingual Evaluation Benchmark**: Automated evaluation across **105 independently verified test questions** (`60` single-document answerable, `25` multi-document convergence, and `20` unanswerable out-of-scope adversarial queries across English and Kannada), measuring `Precision@3`, `Recall@3`, `MRR` (`0.99`), citation correctness, and hallucination resistance (`100%` refusal when retrieval confidence $<25\%$).

### 3. Root Cause Evidence Graph & Multi-Village Benchmarking
- **Causal Epistemology Graph**: Maps infrastructure deficits to contributing indicators while strictly distinguishing **Measured Relationships**, **Statistical Associations**, and **Field Hypotheses** (never claiming correlation proves physical causation).
- **Multi-Village Benchmarking Engine**: Compares Gram Panchayats across Karnataka districts and taluks by composite score or individual sector, identifying top-quartile model Panchayats and bottom-quartile priority cohorts.

### 4. Marginal-Utility Budget What-If Simulator
- **Constrained Optimization Solver**: Allocates Gram Panchayat development budgets (₹ Lakhs) across the 6 sectors using diminishing-returns exponential response curves scaled by household count.
- **Strategy Comparison & Sensitivity Analysis**: Benchmarks **Balanced**, **Sector-Priority**, and **AI-Optimised** allocations alongside $\pm 20\%$ unit-cost sensitivity scenarios and cost-per-household metrics.

### 5. Research & Intelligence Lab
- **Cross-District Inequality & Correlation Econometrics**: Computes Gini coefficient (`0.124`), Theil Entropy $GE(1)$, Coefficient of Variation, $P90/P10$ decile ratio, Palma ratio, population-weighted Lorenz curve, One-Way ANOVA between/within-district variance decomposition, and a full $6 \times 6$ Pearson correlation matrix with Student $t$-statistics and $p$-values.
- **Advanced ML Validation**:
  - **5-Fold Unseen-Village Cross-Validation**: Evaluates out-of-fold K-Means centroid assignment accuracy (`76.7%`), out-of-fold priority prediction MAE (`0.41 pts`), and rank Spearman $\rho$ (`0.984`).
  - **K-Means Configuration & Seed Stability**: Compares $K \in \{2, 3, 4, 5, 6\}$ using WCSS, between-cluster variance %, Silhouette score, and Davies-Bouldin Index; evaluates cluster stability across 5 random seeds (`[42, 101, 2026, 777, 999]`) using pairwise concordance and Adjusted Rand Index (ARI).
  - **Forecasting Baselines & Residual Diagnostics**: Benchmarks OLS linear trend forecasting (`2022–2025 -> 2026` holdout) against 3 naive baselines (Naive Persistence, Historical Cohort Mean Drift, Two-Year Moving Average) with Durbin-Watson, Jarque-Bera normality, and Breusch-Pagan homoscedasticity diagnostics.
- **Difference-in-Differences (DiD) Causal Attribution**: Pairs completed interventions with matched untreated comparison villages, tests `2022–2024` pre-intervention parallel trends, and runs Rosenbaum-style unobserved confounding sensitivity analysis ($\Gamma \in \{1.0, 1.25, 1.5, 2.0\}$).
- **Data Source Verification & Epistemic Guardrails**: Tracks source URLs, publication dates, data freshness tiers (`Fresh`, `Aging`, `Stale`), and verification history while blocking unverified sample data from being classified as official government statistics without a verified `https://*.gov.in` or `https://*.nic.in` source URL.
- **Downloadable PDF & Markdown Reports**: Native binary `%PDF-1.4` generators for both **Individual Gram Panchayat Development Reports (GPDP)** and **9-Section Reproducible Academic Research Dossiers**.

### 6. Production Security & Governance
- **AES-256-GCM Encrypted Backups**: Authenticated backup snapshots (`256-bit` SHA-256 key, `96-bit` IV, `128-bit` GCM authentication tag, and SHA-256 plaintext verification) with cryptographic tamper rejection.
- **RBAC & Input Hardening**: Role-based access control restricting destructive actions for read-only observers, officer email PII redaction, path-traversal and executable upload blocking, XSS sanitization, and an 8-check live security regression audit suite.

---

## Technology Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS, Recharts, Leaflet + OpenStreetMap, Lucide Icons
- **Backend**: Node.js, Express, TypeScript (`server.ts`)
- **AI & RAG**: Google Gemini API (`@google/genai`) with server-side proxy routes (`/api/rag/query`, `/api/assistant/chat`, `/api/analyst/explain`) and deterministic hybrid retrieval fallback
- **Persistence & Security**: PostgreSQL (`pg` pool with automatic schema bootstrap + in-memory repository fallback), Node `crypto` (`AES-256-GCM`)
- **Testing**: Node.js native test runner (`node:test`, 19 automated unit, integration, and security regression suites)

---

## Getting Started

```bash
# Install dependencies
npm install

# Run the automated unit, econometric, RAG, and security regression test suite (19 tests)
npx tsx --test src/engine/engine.test.ts

# Start the full-stack development server on port 3000
npm run dev

# Build for production
npm run build
```
