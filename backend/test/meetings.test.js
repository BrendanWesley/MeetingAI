import assert from 'node:assert/strict'
import test from 'node:test'

// Explicit opt-in only. This makes a real Gemini call and removes only its own record.
const port = process.env.MEETING_TEST_PORT
const base = 'http://127.0.0.1:' + port + '/api/'
async function request(path, method = 'GET', body) {
  return fetch(base + path, {
    method, redirect: 'error',
    headers: { 'Content-Type': 'application/json', 'X-MeetingAI': 'local' },
    body: JSON.stringify(body),
  })
}

test('local history round trip with a fictional Gemini analysis', { skip: !port }, async t => {
  assert.match(port, /^\d{1,5}$/)
  assert.equal((await (await request('features')).json()).meetingHistory, true)
  const transcript = 'Mira: We agreed to open the gallery in June.\nLeo: I will post the schedule next Friday.'
  const response = await request('analyze', 'POST', { transcript })
  assert.equal(response.status, 200)
  const { analysis } = await response.json()
  const saveId = crypto.randomUUID()
  const path = 'meetings/' + saveId
  const input = { saveId, title: 'Test ' + saveId, sourceType: 'PASTE', transcript, analysis }
  const save = () => request('meetings', 'POST', input)
  const responses = await Promise.all([save(), save()])
  let removed = false
  if (responses.some(r => r.status === 201)) {
    t.after(async () => {
      if (!removed) assert.equal((await request(path, 'DELETE')).status, 204)
    })
  }
  assert.deepEqual(responses.map(r => r.status).sort(), [200, 201])
  const { meeting } = await (await request(path)).json()
  assert.ok(meeting.transcript === transcript)
  assert.ok(meeting.analysis.summary === analysis.summary)
  for (const item of [...meeting.analysis.decisions, ...meeting.analysis.actionItems]) {
    if (item.evidenceVerified) {
      const { start, end } = item.evidenceRange
      assert.ok(transcript.slice(start, end) === item.evidence)
    } else assert.equal(item.evidence, null)
  }
  assert.equal((await request(path, 'PATCH', { title: 'Renamed ' + saveId })).status, 200)
  const list = await (await request('meetings?limit=1&search=' + saveId)).json()
  assert.equal(list.total, 1)
  assert.equal(list.meetings[0].title, 'Renamed ' + saveId)
  assert.ok(!('transcript' in list.meetings[0]))
  assert.equal((await request('meetings/bad-id')).status, 400)
  assert.equal((await request(path, 'DELETE')).status, 204)
  removed = true
  assert.equal((await request(path)).status, 404)
})
