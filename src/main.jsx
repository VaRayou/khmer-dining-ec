import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { migrateLegacyStorage } from './services/dataVersion.js'
import App from './App.jsx'

migrateLegacyStorage()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
