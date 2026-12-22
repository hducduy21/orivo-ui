import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'jsdom',
    css: { include: [/ui\/v2\.css/, /src\/index\.css/, /home\/home\.css/] },
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
