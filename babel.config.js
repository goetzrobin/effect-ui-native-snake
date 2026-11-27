// Follows the Babel configuration of Effect UI's own native example
// (examples/native/babel.config.cjs).
//
// babel-preset-expo takes the types out of every file with Flow's stripper,
// which rejects TypeScript's `declare` class fields. A builder class that
// extends one of `@effect/ui-native`'s needs one (`src/additions/Pressable.ts`).
// So TypeScript's own stripper runs first on `.ts` files.
//
// Metro needs this in development and in a release without the Vite
// pre-bundle. A pre-bundled release never shows the problem: Vite takes the
// types out itself.
module.exports = api => {
  api.cache(true)
  const preset = require.resolve('babel-preset-expo', { paths: [require.resolve('expo/package.json')] })
  return {
    presets: [preset],
    overrides: [
      {
        test: file => file !== undefined && file.endsWith('.ts'),
        plugins: [
          [
            require.resolve('@babel/plugin-transform-typescript', { paths: [preset] }),
            { allowDeclareFields: true, allowNamespaces: true },
          ],
        ],
      },
    ],
  }
}
