import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import {gardenRelease} from './scripts/garden-release.mjs'

const buildTime=Date.now()
export default defineConfig({
  define: {
    __WITHU_BUILD__:JSON.stringify(buildTime),
    __GARDEN_RELEASE__:JSON.stringify(gardenRelease('HEAD',process.env.GITHUB_ACTIONS==='true')),
  },
  base: process.env.VITE_PAGES_BASE || '/',
  plugins: [react(), tailwindcss(), {
    name:'withu-version',
    generateBundle(){
      this.emitFile({type:'asset',fileName:'version.json',source:JSON.stringify({buildTime})})
    },
  }],
})
