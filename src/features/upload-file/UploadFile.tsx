import { useDuckdb } from "../../providers/DuckdbProvider"
import { Input } from "../../shared/ui/input"
import { useDropzone } from 'react-dropzone'

const UploadFile = () => {

    const {db, runQuery, getSchema} = useDuckdb();

    const onDrop = async(acceptedFiles: File[]) => {
        const file = acceptedFiles?.[0];

        console.log(" file ======>>>>> ",file)

        const fileArraybuffer = await file.arrayBuffer();

        await db.registerFileBuffer(file?.name, new Uint8Array(fileArraybuffer));


        // runQuery(`select * from '${file.name}'`);


        const metadataQuery = `SELECT * FROM parquet_metadata(${file.name})`

        console.log(" metadataQuery ======>>>> ",metadataQuery)

        getSchema(metadataQuery)
        // runQuery(metadataQuery)

        // acceptedFiles.forEach((file) => {
        //     const reader = new FileReader()

        //     reader.onabort = () => console.log('file reading was aborted')
        //     reader.onerror = () => console.log('file reading has failed')
        //     reader.onload = () => {
        //         // Do whatever you want with the file contents
        //         const binaryStr = reader.result
        //         console.log(binaryStr)
        //     }
        //     reader.readAsArrayBuffer(file)
        // })
    }


    const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept: { 'parquet': ['.parquet'] } })


    return (
        <div className="flex flex-col items-center justify-center w-full h-full p-4">
            <div {...getRootProps()}
                className="flex flex-col items-center justify-center w-full h-20 border-2 border-dashed border-gray-300 rounded-md cursor-pointer"
            >
                <Input {...getInputProps()} />
                {
                    isDragActive ?
                        <p>Drop the files here ...</p> :
                        <p>Drag 'n' drop a file here, or click to select a file</p>
                }
            </div>
        </div>
    )
}

export default UploadFile