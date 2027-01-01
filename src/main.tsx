import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './tasarim/tema.css'
import { kurulumuIzle } from './pwa/kurulum'
import { surumuIzle } from './pwa/surum'
import { Uygulama } from './Uygulama'

kurulumuIzle()
void surumuIzle()

createRoot(document.getElementById('kok')!).render(
  <StrictMode>
    <Uygulama />
  </StrictMode>,
)
