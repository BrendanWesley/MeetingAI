import { useEffect, useRef, useState } from 'react'
import {
  Plus, Search, Pencil, Trash2, ChevronLeft, ChevronRight, History,
  CircleCheck, ListChecks, CircleHelp, ArrowLeft,
} from 'lucide-react'
import Results from './Results'
import { meetingRequest } from './meetings'

const pageSize = 8
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

function EditDialog({ action, meeting, close, complete }) {
  const dialog = useRef(null)
  const [title, setTitle] = useState(meeting.title)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const deleting = action === 'Delete'

  useEffect(() => { dialog.current.showModal() }, [])

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    try {
      const data = await meetingRequest('/' + meeting.id, {
        method: deleting ? 'DELETE' : 'PATCH',
        body: deleting ? undefined : { title: title.trim() },
      })
      complete(deleting ? { id: meeting.id, deleted: true } : data.meeting)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return <dialog ref={dialog} aria-labelledby="dialog-title" onCancel={event => {
    event.preventDefault()
    if (!busy) close()
  }} className="card fixed inset-0 m-auto w-[min(92vw,430px)] rounded-2xl border p-6 text-inherit backdrop:bg-black/40">
    <form onSubmit={submit} className="space-y-5">
      <h3 id="dialog-title" className="text-xl font-semibold">{action} meeting{deleting && '?'}</h3>
      {deleting ? <p className="muted wrap-anywhere">This permanently deletes “{meeting.title}”, its transcript and all analysis results.</p>
        : <input aria-label="Meeting title" autoFocus value={title} maxLength={300} required
          onChange={event => setTitle(event.target.value)} className="w-full rounded-lg border p-3"/>}
      {error && <p role="alert" className="text-red-500">{error}</p>}
      <div className="flex justify-end gap-3">
        <button type="button" disabled={busy} onClick={close} className="rounded-lg border px-4 py-2">Cancel</button>
        <button disabled={busy || !title.trim()} className={`rounded-lg px-4 py-2 font-medium text-white disabled:opacity-50 ${deleting ? 'bg-red-600' : 'bg-indigo-600'}`}>
          {busy ? 'Working…' : deleting ? 'Delete' : 'Save title'}
        </button>
      </div>
    </form>
  </dialog>
}

function Count({ icon: Icon, count, name }) {
  return <span className="inline-flex items-center gap-1.5"><Icon size={15}/>{count} {name}{count !== 1 && 's'}</span>
}

function MeetingRow({ meeting, edit, view }) {
  const { counts, title, createdAt } = meeting
  return <li className="flex flex-wrap items-center gap-4 border-b p-5 last:border-0 sm:p-6">
    <div className="min-w-0 flex-1 basis-80">
      <h3 className="wrap-anywhere text-base font-semibold">{title}</h3>
      <p className="muted mt-1 text-xs">Saved {dateFormat.format(new Date(createdAt))}</p>
      <div className="muted mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs">
        <Count icon={CircleCheck} count={counts.decisions} name="decision"/>
        <Count icon={ListChecks} count={counts.actionItems} name="action item"/>
        <Count icon={CircleHelp} count={counts.openQuestions} name="open question"/>
      </div>
    </div>
    <div className="flex items-center gap-2">
      <button onClick={view} className="active rounded-lg px-4 py-2 font-medium">View</button>
      <button onClick={() => edit('Rename')} title="Rename" aria-label={`Rename ${title}`} className="icon p-2"><Pencil size={17}/></button>
      <button onClick={() => edit('Delete')} title="Delete" aria-label={`Delete ${title}`} className="icon p-2"><Trash2 size={17}/></button>
    </div>
  </li>
}

export default function MeetingHistory({ id, navigate, onNew, onChange }) {
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('desc')
  const [page, setPage] = useState(1)
  const [refresh, setRefresh] = useState(0)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    setData(null)
    setError('')
    const query = new URLSearchParams({ search, sort, page, limit: pageSize })
    const timer = setTimeout(async () => {
      try {
        const result = await meetingRequest(id ? '/' + encodeURIComponent(id) : '?' + query, { signal: controller.signal })
        if (controller.signal.aborted) return
        if (!id && page > 1 && !result.meetings.length) {
          setPage(Math.max(1, Math.ceil(result.total / pageSize)))
        } else setData(result)
      } catch (err) {
        if (!controller.signal.aborted) setError(err.message)
      }
    }, !id && search ? 250 : 0)
    return () => { clearTimeout(timer); controller.abort() }
  }, [search, page, sort, refresh, id])

  const back = () => navigate('#history')
  const reload = () => setRefresh(value => value + 1)
  if (id && data?.meeting?.id === id) {
    const meeting = data.meeting
    return <Results key={id} result={{ ...meeting, meetingTitle: meeting.title }} onNew={onNew} onBack={back} fromHistory/>
  }

  const pages = Math.ceil((data?.total || 0) / pageSize)
  return <main className="mx-auto max-w-[980px] space-y-6 px-4 py-8 text-sm sm:px-8 sm:py-12">
    {id ? <button className="accent flex items-center gap-2" onClick={back}><ArrowLeft size={16}/>Back to Meeting History</button> : <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-3xl font-bold tracking-tight">Meeting History</h2>
        <button className="row bg-indigo-600 text-white hover:bg-indigo-700" onClick={onNew}><Plus size={18}/>New Meeting</button>
      </div>
      <div className="flex flex-wrap gap-3">
        <label className="card flex flex-1 basis-52 items-center gap-3 rounded-lg border px-3">
          <Search className="muted" size={18}/>
          <input aria-label="Search meetings" type="search" value={search} maxLength={300} placeholder="Search by title"
            className="h-11 min-w-0 flex-1" onChange={event => { setSearch(event.target.value); setPage(1) }}/>
        </label>
        <select className="card h-11 rounded-lg border px-3" aria-label="Sort meetings" value={sort}
          onChange={event => { setSort(event.target.value); setPage(1) }}>
          <option value="desc">Newest first</option><option value="asc">Oldest first</option>
        </select>
      </div>
    </>}
    {error ? <div role="alert" className="card rounded-xl border p-6">{error} <button className="accent font-semibold" onClick={reload}>Retry</button></div>
      : !data || id || !data.meetings ? <p className="muted" role="status">Loading…</p> : <>
        <p role="status" className="muted">{data.total} {search ? 'matching' : 'saved'} meeting{data.total !== 1 && 's'}</p>
        {data.meetings.length ? <ul className="card rounded-2xl border">
          {data.meetings.map(meeting => <MeetingRow key={meeting.id} meeting={meeting}
            view={() => navigate('#history/' + meeting.id)} edit={action => setEditing({ action, meeting })}/>)}
        </ul> : <div className="card rounded-2xl border px-4 py-12 text-center">
          <History size={26} className="accent mx-auto mb-4"/>
          <h3 className="text-lg font-semibold">{search ? 'No matching meetings' : 'No saved meetings yet'}</h3>
          <p className="muted mt-2">{search ? 'Try another title.' : 'Choose Save Meeting after analysis to keep a meeting here.'}</p>
        </div>}
        {pages > 1 && <div className="flex items-center justify-between">
          <button className="row border disabled:opacity-40" disabled={page === 1} onClick={() => setPage(page - 1)}><ChevronLeft size={16}/>Previous</button>
          <span>{page} / {pages}</span>
          <button className="row border disabled:opacity-40" disabled={page === pages} onClick={() => setPage(page + 1)}>Next<ChevronRight size={16}/></button>
        </div>}
      </>}
    {editing && <EditDialog {...editing} close={() => setEditing(null)} complete={meeting => {
      onChange(meeting)
      setEditing(null)
      reload()
    }}/>}
  </main>
}
