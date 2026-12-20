import './App.css'
import AgentPanel from './features/agent/AgentPanel'
import { useEffect, useRef, useState } from 'react'
import Navbar from './features/navbar'
import SqlEditor from './features/sql-editor/components/SqlEditor'
import UploadFile from './features/upload-file/UploadFile'
import { useDuckdb } from './providers/DuckdbProvider'

function App() {
  const { db, connection } = useDuckdb()
  const [path, setPath] = useState(window.location.pathname)
  const [fileName, setFileName] = useState('')
  const [columns, setColumns] = useState<{ column_name: string; column_type: string }[]>([])
  const registeredFile = useRef<string | null>(null)
  const uploadInProgress = useRef(false)
  const [busy, setBusy] = useState(false)
  const [agentOpen, setAgentOpen] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const navigate = (url: string) => {
    window.history.pushState(null, '', url)
    setPath(url)
  }

  const onDrop = async (files: File[]) => {
    const file = files[0]
    if (!file || !db || !connection || uploadInProgress.current) return
    uploadInProgress.current = true
    setBusy(true)
    setError('')
    const nextFile = `upload_${crypto.randomUUID()}.parquet`
    let activated = false
    try {
      await db.registerFileBuffer(nextFile, new Uint8Array(await file.arrayBuffer()))
      // Validate the new file before replacing the current view.
      const schema = await connection.query(`DESCRIBE SELECT * FROM read_parquet('${nextFile}')`)
      await connection.query(`CREATE OR REPLACE VIEW data AS SELECT * FROM read_parquet('${nextFile}')`)
      const previousFile = registeredFile.current
      registeredFile.current = nextFile
      activated = true
      if (previousFile) await db.dropFile(previousFile).catch(console.error)
      setColumns(schema.toArray().map(row => ({ column_name: String(row.column_name), column_type: String(row.column_type) })))
      setFileName(file.name)
      navigate('/explore')
    } catch {
      if (!activated) await db.dropFile(nextFile).catch(console.error)
      setError('Could not open this file. Please select a valid Parquet file.')
    } finally {
      uploadInProgress.current = false
      setBusy(false)
    }
  }

  const loadSample = async () => {
    if (busy || !connection) return
    setError('')
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}samples/orders.parquet`)
      if (!response.ok) throw new Error('Sample unavailable')
      await onDrop([new File([await response.arrayBuffer()], 'orders.parquet')])
    } catch {
      setError('Could not load the sample. Please try again.')
    }
  }

  const exploring = path === '/explore' && Boolean(fileName)
  return <>
    <Navbar />
    {exploring ? <main className="explorer flex flex-1 min-h-0 flex-col overflow-hidden">
      <div className="flex shrink-0 items-center justify-between border-b p-4 gap-4">
        <span className="font-medium truncate">{fileName}</span>
        <div className="flex gap-4"><button className="text-sm underline" aria-expanded={agentOpen} onClick={() => setAgentOpen(open => !open)}>Ask your data</button><button className="underline text-sm shrink-0" onClick={() => navigate('/')}>Open another file</button></div>
      </div>
      <section className="relative flex flex-1 min-h-0 overflow-hidden">
        <aside className="w-44 md:w-64 shrink-0 border-r p-5 overflow-y-auto">
          <h2 className="font-semibold mb-4">data <span className="text-muted-foreground text-xs">{columns.length} columns</span></h2>
          {columns.map(column => <div key={column.column_name} className="py-2 border-b text-sm">
            <div className="break-all">{column.column_name}</div>
            <span className="text-xs text-muted-foreground">{column.column_type}</span>
          </div>)}
        </aside>
        <div className="min-w-0 min-h-0 flex-1"><SqlEditor language="sql" value="SELECT * FROM data LIMIT 100;" height="400px" width="100%" fontSize={14} /></div>
        {agentOpen && <AgentPanel key={registeredFile.current} columns={columns} />}
      </section>
    </main> : <main className="landing-page mx-auto w-full max-w-3xl px-6 text-center">
      <span className="text-sm font-medium text-muted-foreground">LOCAL FILES. POWERFUL SQL.</span>
      <h1 className="text-4xl md:text-6xl font-semibold tracking-tight mt-5 mb-6">Your Parquet file.<br />Ready to explore.</h1>
      <p className="text-lg text-muted-foreground max-w-xl mx-auto mb-10">Drop in a Parquet file, inspect its columns, and query your data with SQL. Everything runs right in your browser.</p>
      <UploadFile onDrop={onDrop} disabled={busy || !connection} />
      <button type="button" className="mt-4 text-sm font-medium underline disabled:opacity-50" disabled={busy || !connection} onClick={loadSample}>Try sample data</button>
      <p className="mt-4 text-sm text-muted-foreground" role="status">{busy ? 'Opening your file…' : !connection ? 'Starting DuckDB…' : 'Your data stays on your device. No account needed.'}</p>
      {error && <p role="alert" className="mt-4 text-destructive">{error}</p>}
    </main>}
  </>
}
export default App
