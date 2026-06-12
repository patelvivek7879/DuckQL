import { Input } from "../../shared/ui/input"
import { useDropzone } from 'react-dropzone'

const UploadFile = () => {

    const onDrop = (acceptedFiles: File[]) => {
        // Do something with the files
        console.log(acceptedFiles)
    }
    const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept: { 'parquet': ['.parquet'] } })


    return (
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
    )
}

export default UploadFile