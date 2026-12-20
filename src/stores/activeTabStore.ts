import { create } from "zustand";

type QueryTab = {
  id: string;
  title: string;
  sql: string;
  resultId?: string;
};

type TabsStore = {
    tabs: QueryTab[],
    activeTabId: string | null,
    addTab: () => void;
    setActiveTab: (id: string) => void;
    updateSql: (id: string, sql: string) => void;
    closeTab: (id: string) => void;
}

export const useTabStore = create<TabsStore>((set) =>({
    tabs: [],
    activeTabId: '',

    addTab: () =>set((state)=>{
        const id = crypto.randomUUID();
        return {
            activeTabId: id,
            tabs: [
                ...state.tabs,
                { id, title: `Query ${state.tabs.length + 1}`, sql: "" },
            ]
        }
    }),

    setActiveTab: (id) =>{
        set({
            activeTabId: id
        })
    },
    updateSql: (id, sql) => set(state => ({ tabs: state.tabs.map(tab => tab.id === id ? { ...tab, sql } : tab) })),
    closeTab: (id) => set(state => ({ tabs: state.tabs.filter(tab => tab.id !== id), activeTabId: state.activeTabId === id ? state.tabs.find(tab => tab.id !== id)?.id ?? null : state.activeTabId }))
}))