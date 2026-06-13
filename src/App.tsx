import { useEffect } from 'react'
import './App.css'
import Navbar from './features/navbar'
import ResultTableView from './features/query-results/ResultTableView'
import SqlEditor from './features/sql-editor/components/SqlEditor'
import UploadFile from './features/upload-file/UploadFile'
import { useDuckdb } from './providers/DuckdbProvider'

function App() {

  // const { runQuery, getSchema } = useDuckdb()
  // useEffect(() => {
  //   const executeQuery = async () => {
  //     try {
  //       await runQuery("SELECT 1")
  //     } catch (error) {
  //       console.error('Error executing query:', error)
  //     }
  //   }

  //   executeQuery()
  // }, [runQuery])

  return (
    <>
      <Navbar />
      <main>
        <UploadFile />
        <SqlEditor language={'sql'} theme={'dark'} value={''} height={'400px'} width={'100%'} fontSize={14} />
        <ResultTableView />
      </main>
    </>
  )
}

export default App
