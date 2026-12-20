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
            tabs: [
                ...state.tabs,
                
            ]
        }
    }),

    setActiveTab: (id) =>{
        set({
            activeTabId: id
        })
    },
    updateSql: (id, sql) =>{},
    closeTab: (id) =>{}
}))