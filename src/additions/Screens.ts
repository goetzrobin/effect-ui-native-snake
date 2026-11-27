/**
 * Four native views of react-native-screens: a stack, a screen, its title
 * bar and a safe area view. None of that package's JavaScript is used.
 *
 * `@effect/ui-native` has no safe area view and no way to ask for the
 * phone's insets. React Native's own safe area view works on iOS only. So
 * Snake keeps the one it had: the safe area view of react-native-screens,
 * inside one screen of one stack. Each is added with `Native.defineView`.
 */
import * as Native from '@effect/ui-native/Native'

/**
 * Asks React Native for react-native-screens' native module, which on
 * Android installs the listener that animates a removed screen away.
 * Call once at start-up, on a phone.
 */
export const loadScreensModule = (): void => {
  const host = globalThis as {
    __turboModuleProxy?: (name: string) => unknown
    nativeModuleProxy?: Record<string, unknown>
  }
  void (host.__turboModuleProxy?.('RNSModule') ?? host.nativeModuleProxy?.['RNSModule'])
}

type Box<Tag extends string> = Native.ViewElement<any, never, Native.ViewEvents, Tag>

const stackBuilder: Box<'stack'> = Native.defineView(() => new Native.ViewElement<any, never, Native.ViewEvents, 'stack'>('stack'), {
  viewName: 'RNSScreenStack',
  defaults: { flex: 1 },
})

const screenBuilder: Box<'screen'> = Native.defineView(() => new Native.ViewElement<any, never, Native.ViewEvents, 'screen'>('screen'), {
  viewName: 'RNSScreen',
  defaults: {
    // Fills the stack.
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    // A native stack shows its last child once this is 2.
    activityState: 2,
    // No limit on where a swipe-back may start. An edge left out is 0 natively.
    gestureResponseDistance: { start: -1, end: -1, top: -1, bottom: -1 },
  },
})

const headerBuilder: Box<'header'> = Native.defineView(() => new Native.ViewElement<any, never, Native.ViewEvents, 'header'>('header'), {
  viewName: 'RNSScreenStackHeaderConfig',
  // The absolute position matters: without it the header takes part in the
  // screen's layout and every page starts a header's height too far down.
  defaults: { position: 'absolute', width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
})

const safeAreaBuilder: Box<'safeArea'> = Native.defineView(
  () => new Native.ViewElement<any, never, Native.ViewEvents, 'safeArea'>('safeArea'),
  { viewName: 'RNSSafeAreaView', defaults: { flex: 1 } },
)

type Typed<Msg, Tag extends string> = Native.ViewElement<Msg, never, Native.ViewEvents, Tag>

export const stack = <Msg>(_h: Native.H<Msg>): Typed<Msg, 'stack'> => stackBuilder
export const screen = <Msg>(_h: Native.H<Msg>): Typed<Msg, 'screen'> => screenBuilder
export const header = <Msg>(_h: Native.H<Msg>): Typed<Msg, 'header'> => headerBuilder
export const safeArea = <Msg>(_h: Native.H<Msg>): Typed<Msg, 'safeArea'> => safeAreaBuilder
