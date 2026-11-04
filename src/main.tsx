import { createRoot } from 'react-dom/client'
// NYFF mavzusi: Poppins (lotin) + Montserrat (kirill — Poppins'da yo'q). Ilova ichida — internetsiz ham ishlaydi;
// fayllar faqat mavzu yoqilganda yuklanadi.
import '@fontsource/poppins/400.css'
import '@fontsource/poppins/500.css'
import '@fontsource/poppins/600.css'
import '@fontsource/poppins/700.css'
import '@fontsource/poppins/800.css'
import '@fontsource-variable/montserrat/index.css'
import './index.css'
import App from './App'
import { initAppearance } from './theme/appearance'

initAppearance()

createRoot(document.getElementById('root')!).render(<App />)
