/**
 * Starts Snake on a phone screen.
 *
 *   startSnake({ fabric: getFabricUIManager(), rootTag, device: Phone.live({ haptics }) })
 *
 * `device` is the phone's services: `Phone.live(modules)` over the real
 * native modules, or a test's fakes.
 */
import type { FabricUIManager } from '@ng-native/fabric'
import { Layer } from 'effect'

import { NativeHost, Phone } from '../effect-ui-native/index'
import { registerNavigation } from '../host/navigation/views'
import { App } from './App'

export type StartOptions = NativeHost.SurfaceOptions &
  Readonly<{
    fabric: FabricUIManager
    rootTag: number
    device: Layer.Layer<Phone.Services>
    hasReadout?: boolean
    onSurface?: (surface: NativeHost.NativeSurface) => void
  }>

/** What the game's Commands ask for, over the phone's services. */
export const snakeServices = (device: Layer.Layer<Phone.Services>) => Layer.provide(Phone.layer, device)

/** The whole app as one Layer: the mount and the Command services. */
export const snakeLayer = (options: StartOptions): Layer.Layer<never> => {
  const { device, hasReadout = true, ...mountOptions } = options
  registerNavigation()
  return NativeHost.mount(App, { hasReadout }, mountOptions).pipe(Layer.provide(snakeServices(device)))
}

/** Starts it. Returns a function that stops it. */
export const startSnake = (options: StartOptions): (() => void) => NativeHost.run(snakeLayer(options))
