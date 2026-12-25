import { useEffect, useRef, useState } from 'react'
import {
  CircleAlert, ArrowLeft, ArrowDown, Plus, Sparkles, CircleCheck, ListChecks,
  CircleHelp, FileText, ChevronDown, Quote,
} from 'lucide-react'
import SaveMeeting from './SaveMeeting'
import './results.css'

function Heading({ icon: Icon, title, count, tone = 'active' }) {
  return <h3 className="flex items-center gap-3 text-lg font-semibold tracking-tight">
    <span className={`grid size-8 place-items-center rounded-lg ${tone}`}><Icon size={18}/></span>
    {title}
    {count !== undefined && <span className="count muted rounded-full px-2.5 text-xs leading-6">{count}</span>}
  </h3>
}

function EvidenceButton({ item, open, toggle }) {
  if (!item.evidenceVerified) {
    return <span className="muted inline-flex items-center gap-1.5 text-xs">
      <CircleAlert size={15} className="text-amber-600"/>Evidence unverified
    </span>
  }
  return <button className="report-link" aria-expanded={open} onClick={toggle}>
    <Quote size={14}/>{open ? 'Hide' : 'View'} Evidence
    <ChevronDown size={14} className={open ? 'rotate-180' : ''}/>
  </button>
}

function Evidence({ item, reveal }) {
  return <div className="evidence">
    <blockquote className="mb-2 whitespace-pre-wrap">{item.evidence}</blockquote>
    <button className="report-link" onClick={() => reveal(item)}>View in transcript <ArrowDown size={14}/></button>
  </div>
}

function Decision({ item, reveal }) {
  const [open, setOpen] = useState(false)
  return <li className="flex gap-3">
    {item.evidenceVerified
      ? <CircleCheck size={17} className="mt-1 shrink-0 text-emerald-600"/>
      : <CircleAlert size={17} className="mt-1 shrink-0 text-amber-600"/>}
    <div className="min-w-0">
      <p className="mb-1 font-medium">{item.decision}</p>
      <EvidenceButton item={item} open={open} toggle={() => setOpen(!open)}/>
      {open && <Evidence item={item} reveal={reveal}/>}
    </div>
  </li>
}

function ActionRow({ item, reveal }) {
  const [open, setOpen] = useState(false)
  return <tbody>
    <tr>
      <td className="font-medium">{item.task}</td>
      <td data-label="Assignee">{item.assignee ?? <span className="muted">Unassigned</span>}</td>
      <td data-label="Deadline">{item.deadline ?? <span className="muted">Not specified</span>}</td>
      <td><EvidenceButton item={item} open={open} toggle={() => setOpen(!open)}/></td>
    </tr>
    {open && <tr><td colSpan={4} className="quote-cell">
      <Evidence item={item} reveal={reveal}/>
    </td></tr>}
  </tbody>
}

function OriginalTranscript({ text, selection }) {
  const [open, setOpen] = useState(false)
  const highlight = useRef(null)
  const { start, end } = selection ?? {}

  useEffect(() => {
    if (selection) setOpen(true)
  }, [selection])

  useEffect(() => {
    if (!open || !highlight.current) return
    highlight.current.focus({ preventScroll: true })
    highlight.current.scrollIntoView({ block: 'center' })
  }, [open, selection])

  return <section className="card rounded-2xl border">
    <h3><button className="flex w-full items-center gap-3 p-5 text-base font-semibold sm:px-7"
      aria-expanded={open} onClick={() => setOpen(!open)}>
      <FileText size={19} className="muted"/>Original Transcript
      <ChevronDown size={18} className={`ml-auto ${open ? 'rotate-180' : ''}`}/>
    </button></h3>
    {open && <div className="max-h-[55vh] overflow-auto whitespace-pre-wrap border-t p-5 leading-7 sm:p-7">
      {!selection ? text : <>{text.slice(0, start)}<mark ref={highlight} tabIndex={-1}
        className="rounded bg-amber-200 text-slate-950">{text.slice(start, end)}</mark>{text.slice(end)}</>}
    </div>}
  </section>
}

export default function Results({ result, onBack, onNew, onSaved, fromHistory = false }) {
  const { meetingTitle, transcript, wordCount, characterCount, analysis } = result
  // Require the server verdict and independently confirm its original offsets.
  function checkRange(item) {
    const { start, end } = item.evidenceRange ?? {}
    const verified = item.evidenceVerified === true &&
      Number.isInteger(start) && Number.isInteger(end) &&
      start >= 0 && end > start && end <= transcript.length &&
      transcript.slice(start, end) === item.evidence
    return { ...item, evidenceVerified: verified }
  }

  const { summary, openQuestions } = analysis
  const decisions = analysis.decisions.map(checkRange)
  const actionItems = analysis.actionItems.map(checkRange)
  const hasUnverified = [...decisions, ...actionItems].some(item => !item.evidenceVerified)
  const [selection, setSelection] = useState(null)
  const title = useRef(null)

  useEffect(() => {
    window.scrollTo(0, 0)
    title.current.focus({ preventScroll: true })
  }, [])

  function reveal(item) {
    setSelection({ ...item.evidenceRange })
  }

  return <main className="report mx-auto max-w-[980px] space-y-5 px-4 py-7 text-sm leading-6 sm:px-8 sm:py-10">
    <div className="flex items-center justify-between gap-2">
      <button className="muted flex items-center gap-1.5 text-[13px] font-medium hover:underline" onClick={onBack}>
        <ArrowLeft size={16}/> {fromHistory ? 'Back to Meeting History' : 'Back to Transcript'}
      </button>
      <button className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-[13px] font-semibold text-white hover:bg-indigo-700" onClick={onNew}>
        <Plus size={16}/> New Meeting
      </button>
    </div>
    <div className="pb-1">
      <h2 ref={title} tabIndex={-1} className="text-3xl font-bold tracking-tight outline-none sm:text-4xl">
        {meetingTitle.trim() || 'Untitled Meeting'}
      </h2>
      <p className="muted mt-2">{wordCount.toLocaleString()} words · {characterCount.toLocaleString()} characters</p>
    </div>
    {onSaved && <SaveMeeting result={result} onSaved={onSaved}/>}
    <section className="card rounded-2xl border p-5 sm:p-7">
      <Heading icon={Sparkles} title="Meeting Summary"/>
      <p className="mt-4 whitespace-pre-wrap text-[15px] leading-7">{summary}</p>
    </section>
    {hasUnverified && <p role="status" className="muted rounded-lg border border-amber-500/40 px-4 py-3">
      Some items lack a matching transcript quote. Check items marked “Evidence unverified” against the original transcript.
    </p>}
    <div className="card overflow-hidden rounded-2xl border">
      <section className="p-5 sm:p-7">
        <Heading icon={CircleCheck} title="Key Decisions" count={decisions.length} tone="green"/>
        {decisions.length ? <ul className="mt-5 space-y-4">
          {decisions.map((item, i) => <Decision key={i} item={item} reveal={reveal}/>)}
        </ul> : <p className="muted mt-4">No confirmed decisions were identified.</p>}
      </section>
      <section className="border-t">
        <div className="p-5 sm:p-7">
          <Heading icon={ListChecks} title="Action Items" count={actionItems.length} tone="blue"/>
          {!actionItems.length && <p className="muted mt-4">No tasks were assigned or committed to.</p>}
        </div>
        {actionItems.length > 0 && <table aria-label="Action items">
          <thead><tr>{['Task','Assignee','Deadline','Evidence'].map(name => <th key={name} scope="col">{name}</th>)}</tr></thead>
          {actionItems.map((item, i) => <ActionRow key={i} item={item} reveal={reveal}/>)}
        </table>}
      </section>
      <section className="border-t p-5 sm:p-7">
        <Heading icon={CircleHelp} title="Open Questions" count={openQuestions.length} tone="gold"/>
        {openQuestions.length ? <ul className="mt-4 list-disc space-y-2 pl-5 marker:text-amber-500">
          {openQuestions.map((question, i) => <li key={i} className="pl-1">{question}</li>)}
        </ul> : <p className="muted mt-4">No unresolved questions were identified.</p>}
      </section>
    </div>
    <OriginalTranscript text={transcript} selection={selection}/>
  </main>
}
