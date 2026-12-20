import RunButton from "./RunButton";
import FormatButton from "./FormatButton";
// import EditorFontSizeButtons from "./EditorFontSizeButtons";

interface ToolbarInterface {
    handleFormatButtonClick: () => void
    runQuery: () => void
    // updateFontSize: (newSize: number) => void
    // fontSize: number
}

const Toolbar = ({ handleFormatButtonClick, runQuery, updateFontSize, fontSize }: ToolbarInterface) => {
    return <div className="flex justify-end items-center gap-2 px-4">
        
        <RunButton onClick={runQuery} />
        <FormatButton onClickFn={handleFormatButtonClick} />
        {/* <EditorFontSizeButtons fontSize={fontSize} updateFontSize={updateFontSize}/> */}
    </div>
}

export default Toolbar;