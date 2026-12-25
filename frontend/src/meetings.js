export async function meetingRequest(path = '', { method = 'GET', body, signal } = {}) {
  let response
  try {
    response = await fetch('/api/meetings' + path, {
      method, signal,
      headers: { 'X-MeetingAI': 'local', 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new Error('Unable to reach MeetingAI. Please retry.')
  }
  if (response.status === 204) return
  const data = await response.json().catch(() => null)
  if (!response.ok || !data?.success) throw new Error(data?.message || 'Meeting storage is unavailable.')
  return data
}
