/**
 * The native views of navigation, by tag: react-native-screens' stack,
 * screen, title bar and safe area. None of its JavaScript is used.
 *
 * Snake has one screen and no title bar. The stack and the screen are here
 * because the safe area view is the one that keeps the handset clear of the
 * notch and the home indicator.
 */
import { registerViewName } from '@ng-native/fabric'

/** Asks React Native for react-native-screens' native module, which on
 *  Android installs the listener that animates a removed screen away. */
const loadScreensModule = (): void => {
  const host = globalThis as {
    __turboModuleProxy?: (name: string) => unknown
    nativeModuleProxy?: Record<string, unknown>
  }
  void (host.__turboModuleProxy?.('RNSModule') ?? host.nativeModuleProxy?.['RNSModule'])
}

let isRegistered = false

/** Call once at startup, before the first draw. */
export const registerNavigation = (): void => {
  if (isRegistered) return
  isRegistered = true
  loadScreensModule()
  registerViewName('stack', 'RNSScreenStack', { flex: 1 })
  registerViewName('screen', 'RNSScreen')
  // The absolute position matters: without it the header takes part in the
  // screen's layout and every page starts a header's height too far down.
  registerViewName('native-header', 'RNSScreenStackHeaderConfig', {
    position: 'absolute',
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  })
  registerViewName('screen-safe-area', 'RNSSafeAreaView', { flex: 1 })
}
