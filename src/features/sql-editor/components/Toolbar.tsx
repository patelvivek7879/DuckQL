import { TextInitial } from "lucide-react";
import { Button } from "../../../shared/ui/button";

interface ToolbarInterface {
    handleFormatButtonClick: () => void
}

const FormatButton = ({onClickFn}: {onClickFn: () => void}) =>{
    return <Button onClick={onClickFn}><TextInitial /></Button>
}

const Toolbar = ({handleFormatButtonClick}: ToolbarInterface) =>{

        return <div>
            <FormatButton onClickFn={handleFormatButtonClick}/>
        </div>
}

export default Toolbar;
