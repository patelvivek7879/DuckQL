import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Maximize2, Minimize2 } from 'lucide-react';
import { useVirtualizer } from '@tanstack/react-virtual';

function formatCell(value: unknown): string {
    if (value == null) return 'NULL';
    if (typeof value === 'object') {
        try { return JSON.stringify(value, (_, item) => typeof item === 'bigint' ? String(item) : item); }
        catch { return String(value); }
    }
    return String(value);
}

const ResultTableView = ({ data }: { data: Record<string, unknown>[] }) => {
    const [fullscreen, setFullscreen] = useState(false);
    const toggleRef = useRef<HTMLButtonElement>(null);
    useEffect(() => {
        if (!fullscreen) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setFullscreen(false);
        };
        window.addEventListener('keydown', onKeyDown);
        toggleRef.current?.focus();
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [fullscreen]);
    const scrollRef = useRef<HTMLDivElement>(null);
    const columns = data.length ? Object.keys(data[0]) : [];
    const virtualizer = useVirtualizer({
        count: data.length,
        getScrollElement: () => scrollRef.current,
        estimateSize: () => 32,
        overscan: 10,
    });
    const gridTemplateColumns = `repeat(${columns.length}, minmax(160px, 1fr))`;

    const table = <section className={`flex min-h-0 min-w-0 flex-col border overflow-hidden bg-background ${fullscreen ? 'fixed inset-0 z-50' : 'flex-1 rounded-md'}`} aria-label="Query results">
        <div className="flex items-center justify-between shrink-0 border-b px-3 py-2 text-xs text-muted-foreground">
            <span>{data.length} rows</span>
            <button ref={toggleRef} type="button" onClick={() => setFullscreen(value => !value)} aria-label={fullscreen ? 'Exit fullscreen results' : 'Fullscreen results'} aria-pressed={fullscreen} title={fullscreen ? 'Exit fullscreen (Esc)' : 'Fullscreen results'} className="flex items-center gap-2 rounded px-2 py-1 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
                {fullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                {fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            </button>
        </div>
        <div ref={scrollRef} className="flex-1 min-h-0 overflow-auto">
            {!data.length ? <p className="p-4 text-sm text-muted-foreground">No results. Run a query to explore your data.</p> :
                <div role="table" aria-rowcount={data.length + 1} style={{ minWidth: columns.length * 160 }}>
                    <div role="row" className="sticky top-0 z-10 grid bg-background border-b" style={{ gridTemplateColumns }}>
                        {columns.map(column => <div role="columnheader" key={column} className="px-3 py-2 text-left text-xs font-semibold truncate" title={column}>{column}</div>)}
                    </div>
                    <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
                        {virtualizer.getVirtualItems().map(row => <div role="row" aria-rowindex={row.index + 2} key={row.key} className="absolute top-0 left-0 w-full grid border-b text-xs" style={{ height: row.size, transform: `translateY(${row.start}px)`, gridTemplateColumns }}>
                            {columns.map(column => {
                                const value = formatCell(data[row.index][column]);
                                return <div role="cell" key={column} title={value} className="px-3 py-2 truncate">{value}</div>;
                            })}
                        </div>)}
                    </div>
                </div>}
        </div>
    </section>;
    return fullscreen ? createPortal(table, document.body) : table;
};
export default ResultTableView;
