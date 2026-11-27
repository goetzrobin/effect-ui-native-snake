/**
 * Snake on one phone screen, as a Layer.
 *
 *   snakeOn(screen, { device: Phone.live({ haptics }) })
 *
 * `screen` is where to draw: the phone's `UIManager` and surface, or a
 * test's fake. `device` is the phone's services: `Phone.live(modules)` over
 * the real native modules, or a test's fakes.
 */
import { Layer } from 'effect'

import { Mount, Phone } from '../additions/index'
import { App } from './App'

export type SnakeOptions = Readonly<{
  device: Layer.Layer<Phone.Services>
  hasReadout?: boolean
}>

/** What the game's Commands ask for, over the phone's services. */
export const snakeServices = (device: Layer.Layer<Phone.Services>) => Layer.provide(Phone.layer, device)

/** The whole app as one Layer: the mount and the Command services. */
export const snakeOn = (screen: Mount.Screen, options: SnakeOptions): Layer.Layer<never> =>
  Layer.effectDiscard(Mount.mountOn(screen, App, { hasReadout: options.hasReadout ?? true })).pipe(
    Layer.provide(snakeServices(options.device)),
  )
