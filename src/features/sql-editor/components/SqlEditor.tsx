import MonacoEditor, { type Monaco } from '@monaco-editor/react'
import { useRef } from 'react';
import { format } from 'sql-formatter';
import Toolbar from './Toolbar';

interface SQLEditorInterface {
    language: 'sql',
    theme: 'light' | 'dark',
    value: string,
    height: string | number,
    width: string | number
    fontSize: number
}

const SqlEditor = ({ language = 'sql', theme = 'light', value = '', width = '100%', height = '100%', fontSize = 14 }: SQLEditorInterface) => {

    const editorRef = useRef(null)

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
            editorRef.current?.getAction('editor.action.formatDocument').run();
        }
    }


    return <div>
        <Toolbar handleFormatButtonClick={handleFormatButtonClick} />
        <MonacoEditor
            language={language}
            theme={theme === 'dark' ? "vs-dark" : theme}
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
            }}
        />
    </div>
}

export default SqlEditor;