import RunButton from "./RunButton";
import FormatButton from "./FormatButton";

interface ToolbarInterface {
    handleFormatButtonClick: () => void
    runQuery: () => void
}

const Toolbar = ({ handleFormatButtonClick, runQuery }: ToolbarInterface) => {
    return <div className="flex justify-end items-center gap-2 px-4">
        <RunButton onClick={runQuery} />
        <FormatButton onClickFn={handleFormatButtonClick} />
    </div>
}

export default Toolbar;