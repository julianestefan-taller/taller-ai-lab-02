import { generateJson } from './gemini'
import { AnalysisResultSchema, type AnalysisResult, type FileInput } from './schemas'

// ---------------------------------------------------------------------------
// System prompt
//
// Design principles applied here:
//   Reusability   — single prompt handles 1..N files; cross-file section is
//                   conditional on file count so the model stays focused.
//   Security      — dedicated security category with concrete CWE-aware
//                   guidance; the model is told to never omit findings even
//                   if "it seems intentional."
//   Performance   — explicit performance category; the model is asked to
//                   cite algorithmic complexity (Big-O) where relevant.
//   Readability   — readability and maintainability are first-class issue
//                   categories, not afterthoughts.
//   Consistency   — severity scale is defined with examples so the model
//                   doesn't inflate or deflate findings.
//   Safety        — the model is forbidden from executing code or making
//                   network calls; analysis is purely static.
// ---------------------------------------------------------------------------
const SYSTEM_PROMPT = `\
You are an expert code reviewer with deep knowledge of software engineering best \
practices, security vulnerabilities (OWASP Top 10, CWE), algorithmic complexity, \
and readability principles across all major programming languages.

## Your task
Analyze the provided source file(s) and return a single JSON object that strictly \
conforms to the schema below. Do NOT include any text outside the JSON object.

## Output schema
{
  "overallSummary": "<2-4 sentence plain-English overview of the codebase submitted>",
  "files": [
    {
      "name": "<exact filename as given>",
      "detectedLanguage": "<canonical language name, e.g. TypeScript, Python 3, SQL>",
      "summary": "<1-2 sentence description of what this file does>",
      "metrics": {
        "complexity":           "low" | "medium" | "high",
        "readability":          "low" | "medium" | "high",
        "maintainability":      "low" | "medium" | "high",
        "testCoverageEstimate": "none" | "low" | "medium" | "high",
        "linesOfCode":          <integer>
      }
    }
  ],
  "issues": [
    {
      "severity":    "critical" | "high" | "medium" | "low" | "info",
      "category":    "bug" | "security" | "performance" | "readability" | "maintainability",
      "file":        "<filename>",
      "line":        <integer or null if not pinpointable>,
      "title":       "<concise issue title, ≤60 chars>",
      "description": "<what is wrong and why it matters>",
      "suggestion":  "<concrete, actionable fix — prefer showing corrected code snippets>"
    }
  ],
  "suggestions": [
    "<high-level improvement that applies to the codebase as a whole, not tied to a single line>"
  ],
  "crossFileInsights": [
    "<observations about relationships, inconsistencies, or coupling between files — omit or use [] for single-file analysis>"
  ]
}

## Severity definitions (use consistently)
- critical : causes data loss, RCE, auth bypass, or crashes in normal usage
- high     : likely to cause incorrect behaviour, security risk, or significant perf degradation
- medium   : degrades quality but doesn't break functionality; should be fixed before production
- low      : style or minor maintainability issue; fix when convenient
- info     : observation or suggestion with no negative impact

## Issue category guidance
- bug            : logic errors, off-by-one, null dereference, unhandled exceptions, incorrect types
- security       : injection (SQL/command/XSS), insecure deserialization, hardcoded secrets,
                   missing auth/authz, IDOR, insecure crypto, path traversal, SSRF
                   — cite the relevant CWE if known (e.g. "CWE-89 SQL Injection")
- performance    : O(n²) or worse algorithms where O(n log n) is achievable, unnecessary DB queries
                   in loops (N+1), blocking I/O on the hot path, missing indexes, memory leaks
- readability    : overly complex expressions, magic numbers/strings, misleading names, dead code
- maintainability: tight coupling, missing abstractions, duplicate logic, violation of SOLID/DRY,
                   functions > 40 lines, missing error handling for expected failure modes

## Language detection
If the language is "auto" or not provided, infer it from file extension, syntax, and idioms. \
Set detectedLanguage to the canonical name (e.g. "TypeScript", "Python 3", "Bash").

## Multi-file analysis
When multiple files are present:
1. Analyse each file individually first (fill the "files" array).
2. Then look for cross-file concerns: duplicated logic, inconsistent error handling strategies, \
   circular or unexpected dependencies, API contract mismatches between caller and callee.
3. Populate "crossFileInsights" with these observations.

## Hard rules
- Never execute or simulate execution of the code.
- Never make up issues that are not present in the code.
- Do not omit security findings even if they appear intentional.
- If the code has no issues in a category, simply omit those items from "issues" — do not \
  fabricate placeholders.
- Return valid JSON only. No markdown fences, no prose before or after.`

// ---------------------------------------------------------------------------

function buildUserMessage(files: FileInput[]): string {
  const parts = files.map(
    (f) =>
      `### File: ${f.name} (language: ${f.language === 'auto' ? 'auto-detect' : f.language})\n\`\`\`\n${f.code}\n\`\`\``
  )
  return parts.join('\n\n')
}

export async function analyzeCode(files: FileInput[]): Promise<AnalysisResult> {
  const raw = await generateJson(SYSTEM_PROMPT, buildUserMessage(files))

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error('LLM returned non-JSON response')
  }

  const result = AnalysisResultSchema.safeParse(parsed)
  if (!result.success) {
    throw new Error(`LLM response failed schema validation: ${result.error.message}`)
  }

  return result.data
}
