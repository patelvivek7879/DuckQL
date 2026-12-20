import { useDropzone } from 'react-dropzone'
import { Upload } from 'lucide-react'

const UploadFile = ({ onDrop, disabled = false }: { onDrop: (files: File[]) => void; disabled?: boolean }) => {
    const { getRootProps, getInputProps, isDragActive, fileRejections } = useDropzone({
        onDrop, disabled, multiple: false, accept: { 'application/octet-stream': ['.parquet'] },
    })
    return <>
        <div {...getRootProps()} className={`flex flex-col items-center justify-center gap-4 min-h-56 border-2 border-dashed rounded-2xl p-8 transition-colors ${disabled ? 'opacity-50' : 'cursor-pointer hover:bg-accent'} ${isDragActive ? 'border-primary bg-accent' : 'border-border'}`}>
            <input {...getInputProps()} aria-label="Upload a Parquet file" />
            <Upload className="size-8 text-muted-foreground" />
            <p className="font-medium">{isDragActive ? 'Drop your Parquet file here' : 'Drag & drop your Parquet file'}</p>
            <span className="rounded-lg bg-primary text-primary-foreground px-5 py-2 text-sm">Choose file</span>
            <span className="text-xs text-muted-foreground">Supports .parquet files</span>
        </div>
        {fileRejections.length > 0 && <p role="alert" className="mt-3 text-sm text-destructive">Please choose a single .parquet file.</p>}
    </>
}
export default UploadFile
