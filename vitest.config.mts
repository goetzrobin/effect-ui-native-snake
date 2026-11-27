import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Plain Node: no DOM, no requestAnimationFrame.
    environment: 'node',
    include: ['test/**/*.test.ts'],
    // `@effect/ui-native/NativeApp` imports React Native's own files, which
    // are Flow and cannot run in Node. `test/start.test.ts` stands in for
    // them with `vi.mock`, which only reaches packages that are inlined.
    server: { deps: { inline: ['@effect/ui-native'] } },
  },
})
