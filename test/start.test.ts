/**
 * The app's entry file, `index.ts`, as the phone runs it: through
 * `@effect/ui-native`'s `NativeApp.register`, on Effect UI's fake Fabric.
 *
 * React Native's own files are Flow and cannot run in Node, so the few that
 * `NativeApp` and the entry file reach into are stood in for, as Effect UI's
 * own `NativeApp.test.ts` does. `expo-haptics` is stood in for too.
 */
import { afterAll, describe, expect, it, vi } from 'vitest'

import * as NativeTest from './NativeTest'
import { boardOf } from './snakeSupport'
import * as FakeFabric from './vendor/effect-ui-FakeFabric'

const phone = vi.hoisted(() => ({ taps: [] as Array<string> }))

vi.mock('react-native/Libraries/EventEmitter/RCTDeviceEventEmitter', () => ({
  default: { addListener() {}, listenerCount: () => 1 },
}))
vi.mock('react-native/Libraries/NativeModules/specs/NativeDeviceEventManager', () => ({ default: null }))
vi.mock('react-native/Libraries/StyleSheet/processColor', () => ({ default: (color: unknown) => color }))
vi.mock('react-native/Libraries/Utilities/Platform', () => ({ default: { OS: 'ios' } }))
vi.mock('react-native/Libraries/Core/Devtools/getDevServer', () => ({ default: () => ({ fullBundleUrl: null }) }))
vi.mock('react-native/Libraries/Utilities/DevSettings', () => ({ default: { reload() {}, onFastRefresh() {} } }))
vi.mock('react-native/Libraries/WebSocket/WebSocket', () => ({ default: function WebSocket() {} }))
vi.mock('expo-haptics', () => ({
  impactAsync: async (style: string) => {
    phone.taps.push(`impact:${style}`)
  },
  selectionAsync: async () => {},
  notificationAsync: async () => {},
}))

const global = globalThis as any

const KEYS = ['nativeFabricUIManager', 'RN$registerCallableModule', 'RN$AppRegistry', 'RN$stopSurface', '__turboModuleProxy']

const microtasks = async (): Promise<void> => {
  for (let turn = 0; turn < 200; turn++) await Promise.resolve()
}

const timers = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 10))

describe('The entry file on the phone', () => {
  const fabric = FakeFabric.make()
  const callable: Array<string> = []
  const asked: Array<string> = []
  global.nativeFabricUIManager = fabric.ui
  global.RN$registerCallableModule = (name: string) => callable.push(name)
  global.__turboModuleProxy = (name: string) => {
    asked.push(name)
    return null
  }
  afterAll(() => {
    for (const key of KEYS) delete global[key]
  })

  const app = { byTestId: (id: string) => FakeFabric.find(fabric.committed(), node => node.props['testID'] === id) as NativeTest.FakeNode }

  it('registers with the phone, and when the phone starts a surface the first screen is drawn before any timer has run', async () => {
    await import('../index')
    expect(callable).toContain('HMRClient')
    expect(asked).toEqual(['RNSModule'])
    expect([...fabric.committed()]).toEqual([])

    // Timers are held back, as on a phone whose timers have not started yet.
    const held: Array<() => void> = []
    const real = { setTimeout: global.setTimeout, setImmediate: global.setImmediate }
    global.setTimeout = (job: () => void) => held.push(job)
    global.setImmediate = (job: () => void) => held.push(job)
    try {
      global.RN$AppRegistry.runApplication('main', { rootTag: 11 })
      await microtasks()
    } finally {
      Object.assign(global, real)
    }
    expect(fabric.calls['completeRoot']).toBe(1)
    expect(FakeFabric.find(fabric.committed(), FakeFabric.byName('RNSSafeAreaView'))).toBeDefined()
    expect(boardOf(app)).toHaveLength(20)
    expect(NativeTest.textOf(app.byTestId('snake-status'))).toBe('PRESS 5')
    // What was waiting on a timer runs now, and the rest of the test uses real timers.
    for (const job of held) job()
    await timers()
  })

  it('a key pressed on that screen reaches the game and asks the phone for a light tap', async () => {
    const key = app.byTestId('snake-key-5')
    fabric.emit(key, 'topTouchStart', NativeTest.touchEvent(key, 'start', { x: 0, y: 0 }))
    fabric.emit(key, 'topTouchEnd', NativeTest.touchEvent(key, 'end', { x: 0, y: 0 }))
    await timers()
    expect(app.byTestId('snake-status')).toBeUndefined()
    expect(phone.taps).toEqual(['impact:light'])
  })

  it('the phone stops the surface: the screen is cleared', async () => {
    global.RN$stopSurface(11)
    await timers()
    expect([...fabric.committed()]).toEqual([])
  })
})
