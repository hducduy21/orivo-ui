import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { getSession } from './auth/session'
import { readStoredLang, resolveLang } from './data/uiLanguage'

// US-128: set before the first render, so the page never shows the other language.
document.documentElement.lang = resolveLang(readStoredLang(), getSession()?.country)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
