import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { ThemeProvider } from './providers/ThemeProvider.tsx'
import { DuckdbProvider } from './providers/DuckdbProvider.tsx'

createRoot(document.getElementById('root')!).render(
    <ThemeProvider>
        <DuckdbProvider>
            <App />
        </DuckdbProvider>
    </ThemeProvider>
)
