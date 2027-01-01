import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { SITE } from './src/ayarlar/site.ts'

export default defineConfig({
  // Göreli yollar: site GitHub Pages'te /depo-adi/ altında da çalışır.
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    { name: 'site-adi', transformIndexHtml: (html) => html.replaceAll('%SITE_ADI%', SITE.ad) },
  ],
  // Tarayıcıdaki kayıtlar adrese bağlıdır. Port kayarsa veriler kaybolmuş görünür, bu yüzden sabit.
  server: { port: 5180, strictPort: true, open: true },
  preview: { port: 5181, strictPort: true },
  build: { assetsInlineLimit: 0 },
})
