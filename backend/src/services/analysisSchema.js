import { z } from 'zod'
import { createMatcher } from './evidence.js'

const text = z.string().min(1).refine(value => Boolean(value.trim()))

function schema(evidence) {
  return z.strictObject({
    summary: text,
    decisions: z.array(z.strictObject({ decision: text, evidence })),
    actionItems: z.array(z.strictObject({
      task: text,
      assignee: text.nullable(),
      deadline: text.nullable(),
      evidence,
    })),
    openQuestions: z.array(text),
  })
}

// Ask for a quote on every item, but tolerate absent support on individual items.
export const responseSchema = z.toJSONSchema(schema(z.string().min(1)))
delete responseSchema.$schema
const analysisSchema = schema(z.string().nullish())

export function parseAnalysis(json) {
  let data
  try {
    data = JSON.parse(json)
  } catch {
    return { failure: 'invalid_json' }
  }
  const result = analysisSchema.safeParse(data)
  if (!result.success) {
    return { failure: 'invalid_schema', issueCount: result.error.issues.length }
  }
  return { analysis: result.data }
}

export function verifyEvidence(analysis, transcript) {
  const match = createMatcher(transcript)
  let unverified = 0
  let normalized = 0
  function verify(item) {
    const range = match(item.evidence)
    const evidence = range ? transcript.slice(range.start, range.end) : null
    if (!range) unverified++
    else if (evidence !== item.evidence) normalized++
    return { ...item, evidence, evidenceVerified: Boolean(range), evidenceRange: range }
  }
  const decisions = analysis.decisions.map(verify)
  const actionItems = analysis.actionItems.map(verify)
  if (unverified || normalized) {
    console.warn(JSON.stringify({ event: 'evidence_check', unverified, normalized }))
  }
  return { ...analysis, decisions, actionItems }
}
