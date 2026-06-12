import { TextInitial } from "lucide-react";
import { Button } from "../../../shared/ui/button";


const FormatButton = ({ onClickFn }: { onClickFn: () => void }) => {
    return <Button variant="ghost" className="p-0" onClick={onClickFn}><TextInitial /></Button>
}

export default FormatButton;