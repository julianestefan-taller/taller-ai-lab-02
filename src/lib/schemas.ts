import { z } from 'zod'

export const SUPPORTED_LANGUAGES = [
  'auto',
  'typescript',
  'javascript',
  'python',
  'rust',
  'go',
  'java',
  'csharp',
  'cpp',
  'c',
  'php',
  'ruby',
  'swift',
  'kotlin',
  'sql',
  'shell',
  'html',
  'css',
] as const

export type Language = (typeof SUPPORTED_LANGUAGES)[number]

export const FileInputSchema = z.object({
  name: z.string().min(1).max(200),
  code: z.string().min(1).max(50_000),
  language: z.enum(SUPPORTED_LANGUAGES).optional().default('auto'),
})

export const AnalyzeRequestSchema = z.object({
  files: z.array(FileInputSchema).min(1).max(10),
})

export type AnalyzeRequest = z.infer<typeof AnalyzeRequestSchema>
export type FileInput = z.infer<typeof FileInputSchema>

export const IssueSchema = z.object({
  severity: z.enum(['critical', 'high', 'medium', 'low', 'info']),
  category: z.enum(['bug', 'security', 'performance', 'readability', 'maintainability']),
  file: z.string(),
  line: z.number().int().min(1).nullable(),
  title: z.string(),
  description: z.string(),
  suggestion: z.string(),
})

export const MetricsSchema = z.object({
  complexity: z.enum(['low', 'medium', 'high']),
  readability: z.enum(['low', 'medium', 'high']),
  maintainability: z.enum(['low', 'medium', 'high']),
  testCoverageEstimate: z.enum(['none', 'low', 'medium', 'high']),
  linesOfCode: z.number().int().min(0),
})

export const FileAnalysisSchema = z.object({
  name: z.string(),
  detectedLanguage: z.string(),
  summary: z.string(),
  metrics: MetricsSchema,
})

export const AnalysisResultSchema = z.object({
  overallSummary: z.string(),
  files: z.array(FileAnalysisSchema),
  issues: z.array(IssueSchema),
  suggestions: z.array(z.string()),
  crossFileInsights: z.array(z.string()).optional(),
})

export type Issue = z.infer<typeof IssueSchema>
export type Metrics = z.infer<typeof MetricsSchema>
export type FileAnalysis = z.infer<typeof FileAnalysisSchema>
export type AnalysisResult = z.infer<typeof AnalysisResultSchema>
