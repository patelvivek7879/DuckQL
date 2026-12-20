import { Input } from "../../shared/ui/input"
import { useDropzone } from 'react-dropzone'

const UploadFile = ({onDrop}) => {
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