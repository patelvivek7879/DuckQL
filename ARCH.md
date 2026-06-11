src/

├─ app/
│   ├─ router.tsx
│   ├─ providers.tsx
│   └─ layout.tsx
│
├─ features/
│
│   ├─ files/
│   │   ├─ components/
│   │   │   ├─ FileUploader.tsx
│   │   │   ├─ FileTree.tsx
│   │   │   └─ FileList.tsx
│   │   │
│   │   ├─ hooks/
│   │   │   └─ useFileUpload.ts
│   │   │
│   │   ├─ store/
│   │   │   └─ fileStore.ts
│   │   │
│   │   ├─ types.ts
│   │   └─ index.ts
│
│   ├─ sql-editor/
│   │   ├─ components/
│   │   │   ├─ SqlEditor.tsx
│   │   │   ├─ QueryTabs.tsx
│   │   │   └─ RunButton.tsx
│   │   │
│   │   ├─ hooks/
│   │   ├─ store/
│   │   └─ index.ts
│
│   ├─ query-results/
│   │   ├─ components/
│   │   │   ├─ ResultTable.tsx
│   │   │   ├─ VirtualizedGrid.tsx
│   │   │   └─ EmptyState.tsx
│   │   │
│   │   ├─ hooks/
│   │   └─ index.ts
│
│   ├─ charts/
│   │   ├─ components/
│   │   │   ├─ BarChart.tsx
│   │   │   ├─ LineChart.tsx
│   │   │   ├─ ChartBuilder.tsx
│   │   │   └─ ChartContainer.tsx
│   │   │
│   │   ├─ hooks/
│   │   └─ index.ts
│
│   └─ schema-browser/
│       ├─ components/
│       │   ├─ TableTree.tsx
│       │   ├─ ColumnList.tsx
│       │   └─ SchemaPanel.tsx
│       │
│       └─ index.ts
│
├─ shared/
│
│   ├─ ui/
│   │   ├─ button.tsx
│   │   ├─ dialog.tsx
│   │   ├─ tabs.tsx
│   │   └─ ...
│   │
│   ├─ components/
│   │   ├─ PageLoader.tsx
│   │   ├─ ErrorBoundary.tsx
│   │   └─ EmptyState.tsx
│   │
│   ├─ hooks/
│   │   ├─ useDebounce.ts
│   │   └─ useLocalStorage.ts
│   │
│   ├─ types/
│   │   ├─ query.ts
│   │   ├─ chart.ts
│   │   └─ file.ts
│   │
│   └─ utils/
│       ├─ formatBytes.ts
│       ├─ formatDate.ts
│       └─ cn.ts
│
├─ services/
│
│   ├─ duckdb/
│   │   ├─ DuckDBService.ts
│   │   ├─ schema.ts
│   │   └─ query.ts
│   │
│   ├─ storage/
│   │   ├─ IndexedDbService.ts
│   │   └─ repositories/
│   │
│   └─ query/
│       └─ QueryExecutor.ts
│
├─ stores/
│   ├─ uiStore.ts
│   ├─ themeStore.ts
│   └─ appStore.ts
│
└─ main.tsx