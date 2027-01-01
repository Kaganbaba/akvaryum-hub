import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './tasarim/tema.css'
import './tasarim/tema'
import { Uygulama } from './Uygulama'

createRoot(document.getElementById('kok')!).render(
  <StrictMode>
    <Uygulama />
  </StrictMode>,
)
