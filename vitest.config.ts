import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// Vitest doesn't read `paths` from tsconfig.json, so we repeat the
// "@/..." -> "src/..." alias here. Then tests import files like the app does.
export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
