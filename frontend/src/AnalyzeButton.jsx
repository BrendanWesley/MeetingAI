import { useEffect, useRef, useState } from 'react'
import { LoaderCircle, Sparkles } from 'lucide-react'

const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000'

async function sendTranscript(meetingTitle, transcript, signal) {
  const response = await fetch(`${apiUrl}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ meetingTitle, transcript }),
    signal,
  })
  const result = await response.json()
  if (!response.ok || result.success !== true) {
    throw new Error(result.message || 'Unable to send transcript. Please retry.')
  }
  if (!result.analysis || typeof result.analysis.summary !== 'string' ||
      !['decisions', 'actionItems', 'openQuestions'].every(key => Array.isArray(result.analysis[key]))) {
    throw new Error('The analysis was incomplete. Please retry.')
  }
  return result
}

export default function AnalyzeButton({ meetingTitle, transcript, sending, setSending, onResult }) {
  const [notice, setNotice] = useState(null)
  const request = useRef(null)

  // A response for an earlier draft should never confirm the current draft.
  useEffect(() => {
    setNotice(null)
    setSending(false)
    return () => {
      request.current?.abort()
      request.current = null
    }
  }, [meetingTitle, transcript])

  async function submit() {
    if (request.current || sending || !transcript.trim()) return
    const controller = new AbortController()
    request.current = controller
    setSending(true)
    setNotice(null)
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(30000)])
      const result = await sendTranscript(meetingTitle, transcript, signal)
      if (!controller.signal.aborted) onResult({ ...result, meetingTitle, transcript })
    } catch (error) {
      if (controller.signal.aborted) return
      let message = error.message
      if (error.name === 'TimeoutError') message = 'Request timed out. Please try again.'
      if (error instanceof TypeError || error instanceof SyntaxError) {
        message = 'Could not reach MeetingAI. Check that the backend is running and retry.'
      }
      setNotice(message)
    } finally {
      if (!controller.signal.aborted) {
        request.current = null
        setSending(false)
      }
    }
  }

  return <>
    <p className="muted mt-5 text-center text-xs leading-5">
      When you analyze, your transcript is sent to Google Gemini.
    </p>
    <button onClick={submit} disabled={sending || !transcript.trim()} aria-busy={sending}
      className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 text-[15px] font-semibold text-white enabled:hover:bg-indigo-700 disabled:opacity-55 aria-busy:opacity-100">
      {sending ? <LoaderCircle size={18} className="motion-safe:animate-spin"/> : <Sparkles size={18}/>}
      {sending ? 'Analyzing meeting…' : notice ? 'Retry analysis' : 'Analyze Meeting'}
    </button>
    {sending && <p role="status" className="muted mt-3 text-center text-sm">Gemini is reviewing decisions, tasks and open questions.</p>}
    {notice && <p role="alert" className="mt-3 text-center text-sm text-red-500">{notice}</p>}
  </>
}
