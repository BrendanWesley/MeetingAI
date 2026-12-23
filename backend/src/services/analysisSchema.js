import { z } from 'zod'

const text = z.string().min(1)
const analysisSchema = z.strictObject({
  summary: text,
  decisions: z.array(z.strictObject({
    decision: text,
    evidence: text,
  })),
  actionItems: z.array(z.strictObject({
    task: text,
    assignee: text.nullable(),
    deadline: text.nullable(),
    evidence: text,
  })),
  openQuestions: z.array(text),
})

export const responseSchema = z.toJSONSchema(analysisSchema)
delete responseSchema.$schema

export function validateAnalysis(json, transcript) {
  const analysis = analysisSchema.parse(JSON.parse(json))
  const entries = [...analysis.decisions, ...analysis.actionItems]
  for (const entry of entries) {
    if (!transcript.includes(entry.evidence)) {
      throw new Error('Unverified quote')
    }
  }

  const fields = [analysis.summary, ...analysis.openQuestions, ...entries.flatMap(Object.values)]
  if (fields.some(value => value !== null && !value.trim())) {
    throw new Error('Blank analysis field')
  }
  return analysis
}
