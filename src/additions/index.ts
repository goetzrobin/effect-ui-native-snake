/**
 * What Snake adds on top of `@effect/ui-native`. Nothing here changes their
 * package. See `docs/OFFICIAL_UI_NATIVE.md` for why each part is here.
 *
 *   Mount       mounts a component with the touch recogniser in front of their host
 *   Touch       `pressIn`, `pressOut` and the pressed look
 *   pressable   a view that takes them
 *   Screens     react-native-screens' stack, screen, title bar and safe area view
 *   Phone       haptics as a Command
 */
export * as Mount from './Mount'
export * as Phone from './Phone'
export { pressable } from './Pressable'
export * as Screens from './Screens'
export * as Touch from './Touch'
