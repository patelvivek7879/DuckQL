import MonacoEditor, { type Monaco } from '@monaco-editor/react'
import { useRef, useState } from 'react';
import { format } from 'sql-formatter';
import Toolbar from './Toolbar';
import { useTheme } from '../../../providers/ThemeProvider';
import { useDuckdb } from '../../../providers/DuckdbProvider';

interface SQLEditorInterface {
    language: 'sql',
    value: string,
    height: string | number,
    width: string | number
    fontSize: number
}

const SqlEditor = ({ language = 'sql', value = '', width = '100%', height = '100%' }: SQLEditorInterface) => {

    const editorRef = useRef<any>(null);
    const { theme: currentTheme } = useTheme();
    const {runQuery} = useDuckdb();

    const [fontSize, setFontSize] = useState(14);

    const handleEditorBeforeMount = (monaco: Monaco) => {
        // 1. Register custom autocompletions (IntelliSense)
        monaco.languages.registerCompletionItemProvider('sql', {
            provideCompletionItems: (model: any, position: any) => {
                const suggestions = [
                    {
                        label: 'SELECT',
                        kind: monaco.languages.CompletionItemKind.Keyword,
                        insertText: 'SELECT ',
                    },
                ];
                return { suggestions };
            },
        });

        // 2. Register Document Formatter (Triggered via Shift + Alt + F)
        monaco.languages.registerDocumentFormattingEditProvider('sql', {
            provideDocumentFormattingEdits(model: { getValue: () => any; getFullModelRange: () => any }) {
                const formatted = format(model.getValue(), {
                    language: 'sql',
                    tabWidth: 2,
                    keywordCase: 'upper',
                });

                return [
                    {
                        range: model.getFullModelRange(),
                        text: formatted,
                    },
                ];
            },
        });
    }

    // Triggered when the editor mounts to the DOM
    const handleEditorDidMount = (editor: any, monaco: any) => {
        editorRef.current = editor;
    }

    const handleFormatButtonClick = () => {
        if (editorRef.current) {
            (editorRef.current as any)?.getAction('editor.action.formatDocument').run();
        }
    }

    const handleRunQuery = async () => {
        const query = (editorRef.current as any)?.getValue()
        const result = await runQuery(query as string)
    };


    return <div className="flex flex-col h-full w-full p-6 gap-0.5">
        <Toolbar 
          handleFormatButtonClick={handleFormatButtonClick} 
          runQuery={handleRunQuery} 
        />
        <MonacoEditor
            language={language}
            theme={currentTheme === 'dark' ? 'vs-dark' : ''}
            value={value}
            width={width}
            height={height}
            beforeMount={handleEditorBeforeMount}
            onMount={handleEditorDidMount}
            options={{
                minimap: {
                    enabled: false
                },
                fontSize: fontSize,
                automaticLayout: true,
                formatOnPaste: true,
                formatOnType: true,
                // Minimizes the lanes allocated for the overview ruler
                overviewRulerLanes: 0,
                // Removes the border around the overview ruler
                overviewRulerBorder: false,
                // Prevents the cursor position from flashing in the overview ruler
                hideCursorInOverviewRuler: true,
            }}
        />
    </div>
}

export default SqlEditor;