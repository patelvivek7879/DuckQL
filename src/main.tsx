import { createRoot } from 'react-dom/client'
import './index.css'
import './lib/monaco'
import { Toaster } from 'sonner'
import App from './App.tsx'
import { ThemeProvider } from './providers/ThemeProvider.tsx'
import { DuckdbProvider } from './providers/DuckdbProvider.tsx'

createRoot(document.getElementById('root')!).render(
    <ThemeProvider>
        <DuckdbProvider>
            <App />
            <Toaster richColors />
        </DuckdbProvider>
    </ThemeProvider>
)
