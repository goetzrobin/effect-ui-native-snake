/**
 * `pressable`: a view that says when a finger goes down on it and when that
 * touch is over, and can dim while it is held.
 *
 *   pressable(h)
 *     .style({ padding: 8 })
 *     .pressedStyle({ opacity: 0.6 })
 *     .on('press', Message.PressedAdd())
 *     .children(h.text.children('Add'))
 *
 * It is a plain native view (`RCTView`), added to `@effect/ui-native` with
 * its own `Native.defineView`. The touch work is in `./Touch.ts`.
 */
import * as Native from '@effect/ui-native/Native'

import { type PressPayload, type PressedStyle, setPressedStyle } from './Touch'

export interface PressableEvents extends Native.ViewEvents {
  /** A finger came down on the view. */
  readonly pressIn: PressPayload
  /** That touch is over for the view: lifted, drifted more than ten points, or cancelled by the phone. */
  readonly pressOut: PressPayload
}

export class PressableElement<out Msg, out R = never> extends Native.ViewElement<Msg, R, PressableEvents, 'pressable'> {
  declare readonly '~With'?: PressableElement<Msg, R | this['~Add']>

  /** Laid over `style` while a finger is down. No Message is sent and no view function runs. */
  pressedStyle(style: PressedStyle): this {
    return this.prop('pressedStyle', style)
  }
}

const builder = Native.defineView(() => new PressableElement<any>('pressable'), {
  viewName: 'RCTView',
  // Always a native view of its own, so there is something for a finger to land on.
  defaults: { collapsable: false },
  props: { pressedStyle: setPressedStyle },
})

/** The `pressable` builder, typed for the Messages of the view it is used in. */
export const pressable = <Msg>(_h: Native.H<Msg>): PressableElement<Msg> => builder
