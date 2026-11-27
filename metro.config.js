// Metro's configuration, wrapped by `@effect/ui-native`.
//
// A release build (`NODE_ENV=production`, as `expo export` sets it) is first
// bundled with Vite, which leaves out the parts of `effect` and `@effect/ui`
// the app does not use. Metro then bundles the result with React Native. In
// development Metro serves the sources.
const { getDefaultConfig } = require('expo/metro-config')
const { NativeMetro } = require('@effect/ui-native/node')

module.exports = NativeMetro.withEffectUi(getDefaultConfig(__dirname))
