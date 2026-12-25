import { useRef, useState } from 'react'
import { Upload as UploadIcon, FileText } from 'lucide-react'
import AnalyzeButton from './AnalyzeButton'
import Upload from './Upload'
import { extractTranscript } from './extractTranscript'

function TranscriptEditor({ text, onChange }) {
  let words = 0
  const word = /\S+/g
  while (word.test(text)) words++
  return <div className="panel flex flex-col border p-4 focus-within:ring-2 focus-within:ring-indigo-400">
    <textarea aria-label="Transcript" className="flex-1 resize-none leading-6 outline-none"
      placeholder="Paste your meeting transcript here…" value={text} onChange={event => onChange(event.target.value)}/>
    <p className="muted mt-2 text-right text-xs">
      {text.length.toLocaleString()} character{text.length !== 1 && 's'} · {words.toLocaleString()} word{words !== 1 && 's'}
    </p>
  </div>
}

export default function TranscriptForm({ onResult }) {
  const [sending, setSending] = useState(false)
  const [meetingTitle, setMeetingTitle] = useState('')
  const [paste, setPaste] = useState(false)
  const [pasted, setPasted] = useState('')
  const [uploaded, setUploaded] = useState('')
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const transcript = paste ? pasted : uploaded
  const selection = useRef(0)

  async function selectFile(next) {
    // Ignore late results after a file is replaced or removed.
    const id = ++selection.current
    setFile(next)
    setUploaded('')
    setError('')
    setLoading(Boolean(next))
    if (!next) return

    try {
      const text = await extractTranscript(next)
      if (id === selection.current) setUploaded(text)
    } catch (error) {
      if (id === selection.current) {
        setFile(null)
        setError(error.message)
      }
    } finally {
      if (id === selection.current) setLoading(false)
    }
  }

  return <section className="card rounded-2xl border p-4 text-sm sm:p-8">
    <div inert={sending} className={sending ? "opacity-60 pointer-events-none" : ""}>
    <label className="block font-semibold">Meeting title <span className="muted font-normal">(optional)</span>
      <input value={meetingTitle} onChange={event => setMeetingTitle(event.target.value)}
        className="mt-2.5 block h-11 w-full rounded-lg border px-3.5 font-normal" placeholder="Enter meeting title"/>
    </label>
    <div className="muted mt-6 mb-5 flex gap-5 border-b sm:gap-7">
      <button className="tab" aria-pressed={!paste} onClick={() => setPaste(false)}><UploadIcon/>Upload File</button>
      <button className="tab" aria-pressed={paste} onClick={() => setPaste(true)}><FileText/>Paste Transcript</button>
    </div>
    {!paste && <Upload file={file} loading={loading} error={error} onSelect={selectFile}/>}
    {(paste || (file && !loading)) &&
      <TranscriptEditor text={transcript} onChange={paste ? setPasted : setUploaded}/>}
    </div>
    <AnalyzeButton sending={sending} setSending={setSending} onResult={result => onResult({
      ...result,
      sourceType: paste ? 'PASTE' : file.name.split('.').pop().toUpperCase(),
      originalFileName: paste ? null : file.name,
    })} key={paste ? 'paste' : 'upload'} meetingTitle={meetingTitle} transcript={transcript}/>
  </section>
}
