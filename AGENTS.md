<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

---

# Lab 02 — AI Code Analyzer: Agent Context

## What this project is

An AI-powered code review tool. One API route:

- `POST /api/analyze` — accepts `{ files: [{ name, code, language }] }`, returns structured analysis from Gemini

The pipeline is: **validate input (Zod) → check cache → call Gemini → validate output (Zod) → cache + return**.

## Rules for this codebase

### Never add `NEXT_PUBLIC_` to `GEMINI_API_KEY`

`GEMINI_API_KEY` is read only in `src/lib/gemini.ts`, which is server-only. Adding `NEXT_PUBLIC_` would expose the API key in the client bundle.

### Keep `schemas.ts` as the single source of truth

All TypeScript types for request and response shapes are derived from Zod schemas in `src/lib/schemas.ts`. If you add or change a field:
1. Update the Zod schema in `schemas.ts`
2. Update the JSON schema in the system prompt in `analyzer.ts` to match
3. Do not define parallel interfaces elsewhere — use `z.infer<typeof ...>`

### LLM output must always be Zod-validated

`analyzeCode` in `src/lib/analyzer.ts` validates the parsed JSON against `AnalysisResultSchema` before returning. Do not remove or bypass this check. If the model returns an unexpected shape, the route handler surfaces a 502 — this is intentional.

### Do not replace the in-memory cache with a network store

The cache in `src/lib/cache.ts` is a `Map` at module scope. On Vercel serverless each cold start gets an empty map — that is acceptable. Do not add Redis or any other external dependency for caching without discussing the trade-off first.

## Key files

| File | Role |
|---|---|
| `src/lib/schemas.ts` | All Zod schemas and inferred types. Source of truth for data shapes. |
| `src/lib/gemini.ts` | Thin wrapper around `@google/genai`. Sets `responseMimeType: 'application/json'` and `temperature: 0.2`. |
| `src/lib/analyzer.ts` | System prompt, user message builder, Gemini call, output validation. |
| `src/lib/cache.ts` | SHA-256 keyed in-memory cache with 1-hour TTL. |
| `src/app/api/analyze/route.ts` | POST handler — orchestrates validate → cache → analyze → cache → respond. |
| `src/app/page.tsx` | Client component — holds file state + handlers; composes the components below. |
| `src/app/components/` | Presentational components: `FileEditorCard`, `AnalysisResults` (uses `FileMetricsCard` → `MetricRow`, and `IssueCard`), `ErrorBanner`, plus shared `constants.ts` (severity/metric style maps) and `types.ts`. |

## Testing

Tests use Vitest. The Gemini SDK is mocked at the module level in `src/lib/__tests__/analyzer.test.ts`.

Frontend component tests live in `src/app/components/__tests__/` and use `@testing-library/react` in jsdom (per-file `// @vitest-environment jsdom` docblock; node is the default environment).

Run tests: `npm test`
