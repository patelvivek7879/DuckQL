import { Minus, Plus } from "lucide-react";
import { Button } from "../../../shared/ui/button";

const EditorFontSizeButtons = ({fontSize = 14, updateFontSize}: {fontSize: number, updateFontSize: (newSize: number) => void}) => {
    return <div className="flex items-center gap-1">
        <Button variant="ghost" className="p-0 text-sm"
        disabled={fontSize <= 10}
        onClick={() => updateFontSize(fontSize - 1)}>
            <Minus />
        </Button>
        <span className="text-sm">
        {fontSize}
        </span>
        <Button variant="ghost" className="p-0 text-sm" disabled={fontSize >= 24} onClick={() => updateFontSize(fontSize + 1)}>
            <Plus />
        </Button>
    </div>
}

export default EditorFontSizeButtons;