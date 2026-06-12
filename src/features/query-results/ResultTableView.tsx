import { useVirtualizer } from '@tanstack/react-virtual';

const ResultTableView = () => {

    const virtualizer = useVirtualizer({
        count: 1000, // Total number of rows in the result set
        getScrollElement: () => document.getElementById('result-table-container'), // The scrollable container
        estimateSize: () => 30, // Estimated height of each row (can be dynamic), using 30 as compect view
    });

    return <div>
        {virtualizer?.getVirtualItems().map(virtualRow => (
            <div
                key={virtualRow.key}
                style={{
                    height: `${virtualRow.size}px`,
                    transform: `translateY(${virtualRow.start}px)`,
                }}
            >
                Virtual Row {virtualRow.index}
            </div>
        ))}
    </div>
}

export default ResultTableView;