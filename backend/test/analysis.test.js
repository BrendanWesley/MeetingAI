import test from 'node:test'
import assert from 'node:assert/strict'
import { createMatcher } from '../src/services/evidence.js'
import { requestAnalysis } from '../src/services/geminiService.js'
import { longTranscript } from './longTranscript.js'

const transcript = longTranscript()
const decision = 'We agreed to keep the "Café" cluster at fifteen nodes.'
const task = "I'll send the rollout plan by next Friday."
const payload = {
  summary: 'The team discussed cluster capacity.',
  decisions: [{ decision: 'Limit the cluster to fifteen nodes.', evidence: decision }],
  actionItems: [{ task: 'Send plan', assignee: 'Jo', deadline: 'next Friday', evidence: task }],
  openQuestions: [],
}
function response(text, finishReason = 'STOP') {
  return { candidates: [{ finishReason }], text }
}

test('PDF whitespace, quotes and NFC map back to original UTF-16 ranges', () => {
  assert.equal(transcript.length, 9642)
  assert.equal(transcript.match(/\S+/g).length, 1513)
  const match = createMatcher(transcript)
  for (const [quote, prefix] of [[decision, 'We  agreed'], [task, 'I’ll']]) {
    assert.equal(transcript.includes(quote), false)
    const start = transcript.indexOf(prefix)
    assert.deepEqual(match(quote), { start, end: transcript.indexOf('.', start) + 1 })
  }
  const source = '📌 Cafe\u0301\r\n\t\u00a0“test”'
  assert.deepEqual(createMatcher(source)('Café "test"'), { start: 3, end: source.length })
  assert.deepEqual(createMatcher('A\n B and A B')('A B'), { start: 9, end: 12 })
})

test('no fuzzy matches for changes in meaning, punctuation, case or word boundaries', () => {
  const match = createMatcher('We disapproved 150 nodes. The café is not open.')
  for (const quote of ['approved 150 nodes', '150 node', '15', 'The café is open.', 'the café', 'The cafe', '150 nodes!', '  ']) {
    assert.equal(match(quote), null)
  }
})

test('one mismatched quote does not lose other items or cause another request', async t => {
  const log = t.mock.method(console, 'warn', () => {})
  const mixed = structuredClone(payload)
  mixed.decisions.push({ decision: 'Check', evidence: 'PRIVATE fabricated quote' })
  mixed.actionItems.push({ task: 'Review', assignee: null, deadline: null })
  let calls = 0
  const result = await requestAnalysis(transcript, () => {
    calls++
    return response(JSON.stringify(mixed))
  })
  assert.equal(calls, 1)
  for (const items of [result.decisions, result.actionItems]) {
    const [verified, rejected] = items
    const { start, end } = verified.evidenceRange
    assert.equal(verified.evidenceVerified, true)
    assert.equal(verified.evidence, transcript.slice(start, end))
    assert.equal(rejected.evidenceVerified, false)
    assert.equal(rejected.evidence, null)
    assert.equal(rejected.evidenceRange, null)
  }
  assert.deepEqual(JSON.parse(log.mock.calls[0].arguments[0]), { event: 'evidence_check', unverified: 2, normalized: 2 })
})

test('recover once from malformed JSON, distinguishing schema errors without logging values', async t => {
  const log = t.mock.method(console, 'warn', () => {})
  const result = await requestAnalysis(transcript, attempt =>
    response(attempt === 1 ? 'PRIVATE broken' : JSON.stringify(payload)))
  assert.equal(result.actionItems[0].deadline, 'next Friday')
  assert.equal(JSON.parse(log.mock.calls[0].arguments[0]).failure, 'invalid_json')
  let calls = 0
  await assert.rejects(requestAnalysis(transcript, () => {
    calls++
    return response('{"PRIVATE":"bad"}')
  }), { status: 502 })
  assert.equal(calls, 2)
  const last = JSON.parse(log.mock.calls.at(-1).arguments[0])
  assert.equal(last.failure, 'invalid_schema')
  assert.equal(last.retry, false)
  for (const call of log.mock.calls) assert.doesNotMatch(call.arguments[0], /PRIVATE|Mei|Jo:|cluster/)
})

test('provider failures and incomplete output never trigger a retry', async t => {
  t.mock.method(console, 'warn', () => {})
  for (const generate of [() => response('', 'MAX_TOKENS'), () => { throw new Error('network') }]) {
    const request = t.mock.fn(generate)
    await assert.rejects(requestAnalysis(transcript, request))
    assert.equal(request.mock.callCount(), 1)
  }
})
