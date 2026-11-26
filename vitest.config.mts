import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Plain Node: no DOM, no requestAnimationFrame.
    environment: 'node',
    include: ['test/**/*.test.ts'],
  },
})
