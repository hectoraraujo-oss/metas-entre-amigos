import '@fontsource-variable/bricolage-grotesque'
import './ui/base.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { vigilaVersion } from './actualiza'

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
vigilaVersion()
