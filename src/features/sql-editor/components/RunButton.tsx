import { PlayIcon } from "lucide-react"
import { Button } from "../../../shared/ui/button"

interface RunButtonProps {
    onClick?: () => void
} 

const RunButton = ({ onClick }: RunButtonProps) => {
    return (
        <Button aria-label="Run query" title="Run query (Cmd/Ctrl+Enter)" variant="ghost" className="p-0" onClick={onClick}>
            <PlayIcon />
        </Button>
    )
}


export default RunButton;