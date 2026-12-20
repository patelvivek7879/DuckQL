import './App.css'
import Navbar from './features/navbar'
import ResultTableView from './features/query-results/ResultTableView'
import SqlEditor from './features/sql-editor/components/SqlEditor'
import UploadFile from './features/upload-file/UploadFile'
import { useDuckdb } from './providers/DuckdbProvider'
import { useState } from 'react';

function App() {

  const { db, getSchema } = useDuckdb();

  const [uploadedFileName, setUploadedFileName] = useState('');
  const [fileSchema, setFileSchema] = useState<{ schema: { column_name: string, type: string }[], view: string }>({
    schema: [],
    view: ''
  })

  const onDrop = async (acceptedFiles: File[]) => {
    const file = acceptedFiles?.[0];

    setUploadedFileName(file?.name);

    if (!db || !file) {
      return;
    }

    const fileArraybuffer = await file.arrayBuffer();

    await db.registerFileBuffer(file.name, new Uint8Array(fileArraybuffer));
    const metadataQuery = `SELECT * FROM parquet_metadata('${file.name}')`
    const { columns, view }: any = await getSchema(metadataQuery)

    setFileSchema({
      view: view,
      schema: columns
    });
  }

  return (
    <>
      <Navbar />
      <main>
        <UploadFile onDrop={onDrop} />
        <section className="flex flex-1">
          <div className='flex flex-col w-full max-w-55 p-4'>
            <span className='text-black font-bold'>
              {fileSchema?.view}
            </span>
            {fileSchema?.schema?.length > 0 ? fileSchema?.schema?.map(({ column_name, type }) => {
              return (
                <div className="flex flex-col">
                  <div className='flex justify-between'>
                    <span>
                      {column_name}
                    </span>
                    <span>
                      {type}
                    </span>
                  </div>
                </div>
              )
            }) :
              <div>
                No Schema
              </div>
            }
          </div>
          <div className='w-full'>
            <SqlEditor language={'sql'} theme={'dark'} value={''} height={'400px'} width={'100%'} fontSize={14} />
            <ResultTableView />
          </div>
        </section>
      </main>
    </>
  )
}

export default App
