import './App.css'
import SqlEditor from './features/sql-editor/components/SqlEditor'

function App() {

  return (
    <>
      <h1 className='text-3xl'>
        DuckQL - Explore with DuckDB-Wasm
      </h1>
      <main>
        <SqlEditor language={'sql'} theme={'dark'} value={''} height={'500px'} width={'680px'} fontSize={14} />
      </main>
    </>
  )
}

export default App
