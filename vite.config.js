import { env } from 'node:process'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const [owner = '', repository = ''] = (env.GITHUB_REPOSITORY || '').split('/')
const isUserSite = repository === `${owner}.github.io`
const base = env.GITHUB_ACTIONS === 'true' && repository && !isUserSite ? `/${repository}/` : '/'

export default defineConfig({
  base,
  plugins: [react()],
})
