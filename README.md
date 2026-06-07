# AI Code Analyzer — Lab 02

An AI-powered code review tool built with Next.js App Router and the Gemini API. Users paste up to 10 source files; the app returns structured findings: per-file metrics, categorized issues with severity levels, actionable suggestions, and cross-file insights.

**Live demo:** https://taller-ai-lab-02.vercel.app

---

## Features

| Feature | Details |
|---|---|
| Multi-file analysis | Up to 10 files per request; cross-file insights when > 1 |
| Language support | 18 languages + auto-detection from file extension |
| Structured output | Bugs, security (CWE-aware), performance, readability, maintainability |
| Severity levels | critical / high / medium / low / info with consistent definitions |
| Per-file metrics | Complexity, readability, maintainability, test coverage estimate, LOC |
| In-memory cache | SHA-256 keyed, 1-hour TTL; prevents redundant Gemini calls |
| File upload | Drag-drop or click to upload; language auto-detected from extension |

---

## Architecture

```
src/
├── app/
│   ├── page.tsx                   # Client component — file editor, results display
│   ├── api/analyze/route.ts       # POST — validate, cache check, call analyzer
│   └── api/health/route.ts        # GET  — health check endpoint
└── lib/
    ├── schemas.ts                 # Zod schemas for request and LLM output
    ├── analyzer.ts                # System prompt + Gemini call + output validation
    ├── gemini.ts                  # Thin Gemini SDK wrapper
    └── cache.ts                   # In-memory cache with SHA-256 keying
```

---

## Design Decisions

### Zod validates both request input and LLM output

There are two validation layers in the pipeline:

1. **Request validation** (`AnalyzeRequestSchema`) — rejects malformed payloads before any LLM call. Files must be non-empty strings ≤ 50,000 chars; at most 10 files per request.
2. **LLM output validation** (`AnalysisResultSchema`) — after Gemini responds, the JSON is parsed and validated against the same schema the UI types are derived from. If the model hallucinates an unexpected shape, the API returns 502 with the validation error rather than passing broken data to the client.

This double-validation pattern is what makes the TypeScript types trustworthy end-to-end. The UI imports its types directly from `schemas.ts`, so the type system, the runtime checks, and the API contract all stay in sync from one source of truth.

### Structured JSON output via `responseMimeType`

The Gemini call sets `responseMimeType: 'application/json'`. This instructs the model to produce only valid JSON without markdown fences or prose wrappers. Without this, models often wrap responses in ` ```json ... ``` ` blocks, which would require stripping before `JSON.parse`.

### Low temperature for consistent structured output

`temperature: 0.2` is intentionally low. The goal is deterministic, well-formatted JSON that matches the schema on every call, not creative variation. For code review, correctness and consistency outweigh novelty.

### System prompt encodes the full output schema

The system prompt in `analyzer.ts` contains the complete JSON schema the model must follow, severity definitions with examples, and category guidance including CWE references for security findings. Giving the model a concrete schema + examples produces far more consistent output than describing the format in natural language. The schema in the prompt and the Zod schema in `schemas.ts` are kept manually in sync.

### SHA-256 cache key derived from file content

The cache key is `SHA-256(name + language + code)` for all submitted files. This means two requests with identical files always hit the cache, regardless of field order or whitespace in the JSON. The key is cheap to compute and collision-resistant at this scale.

### Module-level in-memory cache — no Redis

The cache is a `Map<string, CacheEntry>` at module scope. On Vercel serverless, each cold start gets an empty map. This is intentional: the cache only saves money and latency within a single warm instance, which is the common case for a lab project. Adding Redis would introduce a network dependency and cost with little benefit at this scale. The trade-off is noted in a comment in `cache.ts`.

### `GEMINI_API_KEY` has no `NEXT_PUBLIC_` prefix

The API key is read only in `src/lib/gemini.ts`, which is imported only by `analyzer.ts`, which is imported only by the server-side route handler. There is no path to the client bundle. `NEXT_PUBLIC_` would expose the key in the page source.

---

## Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Create env file
cp .env.local.example .env.local
# Fill in GEMINI_API_KEY

# 3. Run the dev server
npm run dev
```

### Environment variables

| Variable | Description |
|---|---|
| `GEMINI_API_KEY` | Google AI Studio API key — server-only, never `NEXT_PUBLIC_` |

---

## Tests

```bash
npm test          # run once
npm run test:watch  # watch mode
```

Test suites:

| Suite | What it covers |
|---|---|
| `src/lib/__tests__/schemas.test.ts` | Zod schema validation — valid payloads, edge cases, rejection |
| `src/lib/__tests__/cache.test.ts` | Cache hit/miss, TTL expiry, key derivation |
| `src/lib/__tests__/analyzer.test.ts` | `analyzeCode` — happy path, non-JSON response, schema rejection |
| `src/app/api/analyze/__tests__/route.test.ts` | Route handler — cache integration, 400/502 paths |
| `src/app/api/health/__tests__/route.test.ts` | Health endpoint |

---

## Deployment

Auto-deploys to Vercel on push to `main`.
