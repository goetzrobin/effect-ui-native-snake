/**
 * The phone's haptics as an Effect UI Command.
 *
 *   // update
 *   PressedKey: $ => $.run(Phone.Impact.make({ style: 'light' }))
 *
 * The service itself is the host layer's (`../host/device/haptics.ts`):
 * `Phone.live({ haptics })` over the real `expo-haptics` module,
 * `Phone.makeTest()` as a fake a test can read and drive. `Phone.layer`
 * turns it into the Command service a component asks for.
 */
import * as Command from '@effect/ui/Command'
import * as Effect from 'effect/Effect'
import * as Layer from 'effect/Layer'
import * as Schema from 'effect/Schema'

import type { DeviceError } from '../host/device/common'
import * as Haptics from '../host/device/haptics'

export { Haptics }

/** What a Command that can fail answers: it worked, or why not. */
export const Outcome = Schema.Union([
  Schema.TaggedStruct('Done', {}),
  Schema.TaggedStruct('Failed', { reason: Schema.String }),
])
export type Outcome = typeof Outcome.Type

const done: Outcome = { _tag: 'Done' }
const failed = (error: DeviceError): Outcome => ({ _tag: 'Failed', reason: error.reason })

/**
 * A tap under the finger. `Done` means the phone took the request; whether
 * anything is felt is the phone's own choice (its settings can turn taps off).
 * `Failed` carries the reason, such as the native module missing from the build.
 */
export class Impact extends Command.Service<Impact>()('Phone/Impact', {
  args: { style: Haptics.ImpactStyle },
  success: Outcome,
}) {
  static readonly layer = this.toLayer(
    Effect.gen(function* () {
      const haptics = yield* Haptics.Haptics
      return ({ style }) => Effect.match(haptics.impact(style), { onSuccess: () => done, onFailure: failed })
    }),
  )
}

/** The Command service, over the phone's service: `Layer.provide(Phone.layer, Phone.live(modules))`. */
export const layer: Layer.Layer<Impact, never, Haptics.Haptics> = Impact.layer

/** The service the Command here reads. */
export type Services = Haptics.Haptics

/** The real module behind the service, as the app imports it. */
export type LiveModules = Readonly<{
  /** `import * as ExpoHaptics from 'expo-haptics'` */
  haptics: Haptics.HapticsModule
}>

export const live = (modules: LiveModules): Layer.Layer<Services> => Haptics.live(modules.haptics)

/**
 * A fake phone for tests:
 *
 *   const device = Phone.makeTest()
 *   // ... provide device.layer, press a key ...
 *   expect(device.haptics.calls).toEqual(['impact:light'])
 */
export const makeTest = () => {
  const haptics = Haptics.makeTest()
  return { layer: haptics.layer as Layer.Layer<Services>, haptics }
}
