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
  return result
}

export default function AnalyzeButton({ meetingTitle, transcript }) {
  const [sending, setSending] = useState(false)
  const [notice, setNotice] = useState(null)
  const request = useRef(null)

  // A response for an earlier draft should never confirm the current draft.
  useEffect(() => {
    setNotice(null)
    setSending(false)
    return () => request.current?.abort()
  }, [meetingTitle, transcript])

  async function submit() {
    if (sending || !transcript.trim()) return
    const controller = new AbortController()
    request.current = controller
    setSending(true)
    setNotice(null)
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(30000)])
      const result = await sendTranscript(meetingTitle, transcript, signal)
      if (!controller.signal.aborted) setNotice(result)
    } catch (error) {
      if (controller.signal.aborted) return
      let message = error.message
      if (error.name === 'TimeoutError') message = 'Request timed out. Please try again.'
      if (error instanceof TypeError || error instanceof SyntaxError) {
        message = 'Could not reach MeetingAI. Check that the backend is running and retry.'
      }
      setNotice({ success: false, message })
    } finally {
      if (!controller.signal.aborted) setSending(false)
    }
  }

  return <>
    <button onClick={submit} disabled={sending || !transcript.trim()} aria-busy={sending}
      className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 text-[15px] font-semibold text-white enabled:hover:bg-indigo-700 disabled:opacity-55">
      {sending ? <LoaderCircle size={18} className="animate-spin"/> : <Sparkles size={18}/>}
      {sending ? 'Sending transcript…' : 'Analyze Meeting'}
    </button>
    {notice && <p role={notice.success ? 'status' : 'alert'}
      className={`mt-3 text-center text-sm ${notice.success ? 'text-emerald-600' : 'text-red-500'}`}>
      {notice.message}
    </p>}
  </>
}
