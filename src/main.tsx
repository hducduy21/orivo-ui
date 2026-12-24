import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { confirmedCountry, getSession } from './auth/session'
import { setDisplayLang } from './data/displayLang'
import { readStoredLang, resolveLang } from './data/uiLanguage'

// US-128: set before the first render, so the page never shows the other language.
const initialLang = resolveLang(readStoredLang(), confirmedCountry(getSession()))
document.documentElement.lang = initialLang
setDisplayLang(initialLang)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
