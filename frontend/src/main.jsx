import { createRoot } from 'react-dom/client'
import { useState } from 'react'
import { Moon, Sun, UserRound, Menu, PanelLeft, Plus, LayoutDashboard, History, SquareCheckBig, Settings, X } from 'lucide-react'
import Results from './Results'
import TranscriptForm from './TranscriptForm'
import '@fontsource-variable/inter'
import './style.css'

function Sidebar({ collapsed, mobileOpen, close, newMeeting }) {
  return <>
    {mobileOpen && <button aria-label="Close menu" onClick={close} className="fixed inset-0 z-10 bg-black/25 md:hidden" />}
    <aside className={`fixed inset-y-0 left-0 z-20 flex flex-col border-r p-4 md:sticky md:h-dvh ${mobileOpen ? '' : 'max-md:hidden'} ${collapsed ? 'compact' : ''}`}>
      <div className="mb-9 flex h-9 items-center gap-2.5 px-1">
        <div className="flex size-9 shrink-0 items-center justify-center gap-[3px] rounded-[11px] bg-indigo-600 text-white">
          {[8,17,24,14,8].map((height,i) => <span key={i} className="w-[2.5px] rounded-full bg-current" style={{height}} />)}
        </div>
        <strong className="label text-xl tracking-tight">MeetingAI</strong>
        <button className="ml-auto md:hidden" onClick={close} aria-label="Close sidebar"><X /></button>
      </div>
      <button className="row mb-6 justify-center bg-indigo-600 text-white shadow-sm hover:bg-indigo-700" title="New Meeting" onClick={newMeeting}>
        <Plus size={19}/><span className="label">New Meeting</span>
      </button>
      <nav className="flex flex-col gap-1">
        <div className="row active" aria-current="page" title="Dashboard"><LayoutDashboard/><span className="label">Dashboard</span></div>
        <button className="row" disabled title="Meeting History"><History/><span className="label">Meeting History</span></button>
        <button className="row" disabled title="Tasks"><SquareCheckBig/><span className="label">Tasks</span></button>
      </nav>
      <button className="row mt-auto" disabled title="Settings"><Settings/><span className="label">Settings</span></button>
    </aside>
  </>
}

function App() {
  const [dark, setDark] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(0)

  const [result, setResult] = useState(null)

  function newMeeting() {
    setDraft(value => value + 1)
    setResult(null)
    setOpen(false)
    window.scrollTo(0, 0)
  }

  return <div className={`flex min-h-dvh ${dark ? 'dark' : ''}`}>
    <Sidebar collapsed={collapsed} mobileOpen={open} close={() => setOpen(false)}
      newMeeting={newMeeting} />
    <div className="min-w-0 flex-1">
      <header className="flex h-17 items-center gap-4 border-b px-4 md:px-8">
        <button className="icon md:hidden" aria-label="Open menu" onClick={() => setOpen(true)}><Menu/></button>
        <button className="icon max-md:hidden" aria-label="Toggle sidebar" aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}><PanelLeft/></button>
        <h1 className="border-l pl-4 font-semibold tracking-tight">Dashboard</h1>
        <button className="icon ml-auto" aria-label={dark ? 'Use light theme' : 'Use dark theme'} onClick={() => setDark(!dark)}>
          {dark ? <Sun/> : <Moon/>}
        </button>
        <div className="active grid size-9 place-items-center rounded-full"><UserRound size={19} aria-label="Profile"/></div>
      </header>
      {result && <Results result={result} onBack={() => setResult(null)} onNew={newMeeting}/>}
      <main hidden={Boolean(result)} className="mx-auto max-w-[784px] px-4 pb-10 pt-[clamp(36px,9vh,110px)] sm:px-8">
        <h2 className="text-center text-[29px] font-bold tracking-[-0.045em] sm:text-4xl">Analyze your meeting</h2>
        <p className="muted mt-3 mb-8 text-center text-sm sm:text-base">Turn meeting transcripts into clear decisions and actionable tasks.</p>
        <TranscriptForm key={draft} onResult={setResult}/>
      </main>
    </div>
  </div>
}

createRoot(document.getElementById('root')).render(<App/>)
