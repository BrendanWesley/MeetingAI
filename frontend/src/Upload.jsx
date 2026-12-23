import { useState } from 'react'
import { CloudUpload, FileText, X } from 'lucide-react'

function formatSize(bytes) {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 ** 2) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / 1024 ** 2).toFixed(2) + ' MB'
}

function FilePicker({ onSelect, children }) {
  return <label className="accent cursor-pointer rounded font-semibold hover:underline focus-within:ring-2">
    {children}
    <input className="sr-only" type="file" accept=".txt,.pdf,.docx" onChange={event => {
      const file = event.target.files[0]
      if (file) onSelect(file)
      event.target.value = ''
    }}/>
  </label>
}

export default function Upload({ file, loading, error, onSelect }) {
  const [dragging, setDragging] = useState(false)
  return <div
    onDragOver={event => { event.preventDefault(); setDragging(true) }}
    onDragLeave={() => setDragging(false)}
    onDrop={event => {
      event.preventDefault()
      setDragging(false)
      const next = event.dataTransfer.files[0]
      if (next) onSelect(next)
    }}>
    {file ? <div className="mb-4 flex flex-wrap items-center gap-3">
      <FileText className="accent" size={22}/>
      <div className="min-w-0 flex-1 basis-28">
        <p className="truncate font-medium" title={file.name}>{file.name}</p>
        <p className="muted text-xs">{formatSize(file.size)}</p>
      </div>
      <FilePicker onSelect={onSelect}>Replace</FilePicker>
      <button className="muted flex items-center gap-1" onClick={() => onSelect(null)}><X size={16}/>Remove</button>
    </div> : <div className={`drop panel flex flex-col items-center justify-center gap-2 px-3 text-center ${dragging ? 'dragging' : ''}`}>
      <div className="active mb-3 grid size-14 place-items-center rounded-2xl"><CloudUpload size={29}/></div>
      <p className="text-[15px] font-semibold">Drag and drop your transcript here</p>
      <p className="muted">or <FilePicker onSelect={onSelect}>browse files</FilePicker></p>
      <p className="muted mt-3 text-xs">Supported formats: TXT, PDF, DOCX · Max 10 MB</p>
    </div>}
    {loading && <p role="status" className="panel muted grid place-items-center border">Extracting text…</p>}
    {error && <p role="alert" className="mt-3 text-red-500">{error}</p>}
  </div>
}
