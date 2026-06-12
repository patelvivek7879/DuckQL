import './App.css'
import Navbar from './features/navbar'
import SqlEditor from './features/sql-editor/components/SqlEditor'

function App() {

  return (
    <>
      <Navbar />
      <main>
        <SqlEditor language={'sql'} theme={'dark'} value={''} height={'400px'} width={'100%'} fontSize={14} />
      </main>
    </>
  )
}

export default App
