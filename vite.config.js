import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const buildTime=Date.now()
export default defineConfig({
  define: {__WITHU_BUILD__:JSON.stringify(buildTime)},
  base: process.env.VITE_PAGES_BASE || '/',
  plugins: [react(), tailwindcss(), {
    name:'withu-version',
    generateBundle(){
      this.emitFile({type:'asset',fileName:'version.json',source:JSON.stringify({buildTime})})
    },
  }],
})
