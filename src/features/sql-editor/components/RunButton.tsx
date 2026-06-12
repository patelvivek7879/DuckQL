import { PlayIcon } from "lucide-react"
import { Button } from "../../../shared/ui/button"

interface RunButtonProps {
    onClick?: () => void
} 

const RunButton = ({ onClick }: RunButtonProps) => {
    return (
        <Button variant="ghost" className="p-0" onClick={onClick}>
            <PlayIcon />
        </Button>
    )
}


export default RunButton;