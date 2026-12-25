import { useRef, useState } from 'react'
import { Check, Save, LoaderCircle } from 'lucide-react'
import { meetingRequest } from './meetings'

export default function SaveMeeting({ result, onSaved }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef(false)

  async function save() {
    if (pending.current || result.saved) return
    pending.current = true
    setBusy(true)
    setError('')
    try {
      const { saveId, transcript, analysis, sourceType, originalFileName, meetingTitle } = result
      const { meeting } = await meetingRequest('', {
        method: 'POST',
        body: { saveId, title: meetingTitle.trim() || 'Untitled Meeting', transcript, analysis, sourceType, originalFileName },
      })
      onSaved(meeting)
    } catch (err) {
      setError(err.message)
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  return <div className="flex flex-wrap items-center gap-3">
    <button disabled={busy || result.saved} onClick={save}
      className="active flex items-center gap-2 rounded-lg px-4 py-2 font-semibold">
      {result.saved ? <Check size={16}/> : busy ? <LoaderCircle className="animate-spin" size={16}/> : <Save size={16}/>}
      {result.saved ? 'Saved' : busy ? 'Saving…' : 'Save Meeting'}
    </button>
    <span role="status" className="muted text-xs">
      {result.saved ? 'Meeting saved to Meeting History.' : 'Saving stores the transcript and analysis in the database.'}
    </span>
    {error && <p role="alert" className="w-full text-red-500">{error}</p>}
  </div>
}
