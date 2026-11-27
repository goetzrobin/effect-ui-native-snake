// The two React Native modules the entry file reaches into, which ship no
// types. `@effect/ui-native` reads the same two, for the same reason:
// importing `react-native` itself would put all of it in the bundle.

declare module 'react-native/Libraries/StyleSheet/processColor' {
  const processColor: (color: unknown) => unknown
  export default processColor
}

declare module 'react-native/Libraries/Utilities/Platform' {
  const Platform: { readonly OS: string }
  export default Platform
}
