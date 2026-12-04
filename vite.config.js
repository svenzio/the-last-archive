import fs from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const GREENSKILL_VIRTUAL_ID = 'virtual:greenskill-md'
const GREENSKILL_RESOLVED_ID = `\0${GREENSKILL_VIRTUAL_ID}`

function greenSkillVirtualPlugin() {
  return {
    name: 'greenskill-virtual-md',
    resolveId(id) {
      if (id === GREENSKILL_VIRTUAL_ID) return GREENSKILL_RESOLVED_ID
      return null
    },
    load(id) {
      if (id !== GREENSKILL_RESOLVED_ID) return null
      const skillPath = path.resolve(
        process.cwd(),
        '.claude/skills/greenskill-analyser/SKILL.md',
      )
      const content = fs.readFileSync(skillPath, 'utf8')
      return `export default ${JSON.stringify(content)}`
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react(), greenSkillVirtualPlugin()],
})
