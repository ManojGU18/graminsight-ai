# GramInsight AI
**Turning Rural Data into Development Decisions**

GramInsight AI is an AI-powered rural development intelligence and decision-support platform designed for Gram Panchayats, Panchayat Development Officers (PDOs), District Planning Committees, and rural development NGOs.

---

## 1. Project Overview

GramInsight AI integrates deterministic village-level infrastructure analytics with Retrieval-Augmented Generation (RAG) over government scheme guidelines and an explainable bilingual (English & Kannada) AI Assistant:

1. **Main Overview Dashboard**: Aggregates village statistics, household counts, composite development scores, critical infrastructure alerts, 6-pillar sector indicators, Recharts district/village comparisons, multi-year historical trajectories, and an OpenStreetMap Leaflet geographic intelligence layer.
2. **Village Explorer & Multi-Village Comparison**: Search, filter by district and taluk, inspect 12-attribute village profiles, and compare 2–4 villages side-by-side across radar and grouped bar charts.
3. **Data Analytics Engine**: CSV & Excel (`.csv`, `.xlsx`) ingestion, column mapping, missing-value and duplicate detection, automated dataset cleaning, parametric and non-parametric descriptive statistics, Pearson correlation matrix ($r$), and IQR/Z-score outlier detection.
4. **Explainable Village Development Priority Engine**: Configurable multi-criteria weighting where lower infrastructure scores indicate greater development gaps. Explicitly distinguishes missing data (`null`) from poor infrastructure without allowing LLMs to invent numerical scores.
5. **Root Cause Intelligence**: Multi-indicator investigation examining environmental and infrastructure sub-indicators (e.g., rainfall, groundwater depth, storage buffer, piped FHTC coverage) with explicit Correlation vs. Causation guardrails, missing information checklists, and suggested on-ground investigations.
6. **Government Scheme Intelligence (RAG)**: Document text extraction, semantic chunking, `gemini-embedding-2` vector indexing, hybrid retrieval, and `gemini-4-hydrogen` answer synthesis with strict document and page citations.
7. **GramInsight AI Assistant**: Bilingual (English & ಕನ್ನಡ) natural-language querying backed by deterministic SQL/dataset calculations + RAG citations.
8. **Development What-If Budget Simulator**: Diminishing-returns GPDP budget allocation model across Water, Roads, Healthcare, Education, Electricity, and Sanitation with scenario comparison.

---

## 2. System Architecture

```text
├── server.ts                         # Full-stack Express API server + Vite middleware + Persistent JSON store
├── src/
│   ├── types/graminsight.ts          # End-to-end TypeScript domain models
│   ├── data/demoVillages.ts          # 15 illustrative Karnataka DEMO villages + 6 indexed scheme manuals
│   ├── engine/
│   │   ├── analyticsEngine.ts        # Deterministic Priority Scoring, Statistics, Root Cause & Budget Simulator
│   │   ├── ragEngine.ts              # Document chunking, hybrid vector + bilingual BM25 retrieval
│   │   └── engine.test.ts            # Automated unit test suite (node:test)
│   ├── i18n/translations.ts          # Complete English & Kannada (ಕನ್ನಡ) localization dictionaries
│   ├── components/
│   │   ├── DashboardModule.tsx       # Executive overview dashboard & charts
│   │   ├── VillageLeafletMap.tsx     # Interactive Leaflet + OpenStreetMap geospatial view
│   │   ├── VillageIntelligenceModule.tsx # Village Explorer & Side-by-Side Comparison
│   │   ├── AnalyticsAndPriorityModule.tsx # Data Analytics, Priority Ranking & Root Cause Intelligence
│   │   ├── RagAndAssistantModule.tsx # Scheme RAG, AI Assistant & Budget What-If Simulator
│   │   └── AdminAndSettingsModule.tsx # Officer Login, Kannada Settings, Dataset Manager & Admin
│   └── App.tsx                       # 13-page responsive workspace shell
```

---

## 3. Technologies

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Visualizations & Geospatial**: Recharts, Leaflet with OpenStreetMap
- **Backend & Data Processing**: Node.js / Express (`server.ts`), SheetJS (`xlsx`) for CSV/Excel parsing, statistical correlation/outlier engine
- **AI & RAG**: `@google/genai` SDK (`gemini-4-hydrogen` for grounded synthesis, `gemini-embedding-2` for vector embeddings)

---

## 4. Environment Variables

Configure environment variables in `.env` (see `.env.example`):

```env
GEMINI_API_KEY="your_server_side_gemini_api_key"
APP_URL="http://localhost:3000"
```

*Security Note*: `GEMINI_API_KEY` is accessed strictly on the server (`server.ts`) and is never exposed to client-side code.

---

## 5. Dataset Format (CSV / Excel)

Uploaded village datasets can use standard headers (or custom headers mapped via the interactive Column Mapper in **Dataset Management**):

```csv
village_name,district,taluk,population,households,water,electricity,roads,healthcare,education,sanitation
Honnali Pura (Demo),Davanagere,Honnali,2950,590,52,74,61,55,68,58
```

- All 6 infrastructure indicators (`water`, `electricity`, `roads`, `healthcare`, `education`, `sanitation`) use a `0–100` normalized index (`null` or empty cells are preserved as missing values).

---

## 6. Installation & Running the Application

```bash
# 1. Install dependencies
npm install

# 2. Run deterministic unit tests
npx --yes tsx --test src/engine/engine.test.ts

# 3. Start full-stack development server on port 3000
npm run dev

# 4. Type-check and build for production
npm run lint
npm run build
```
