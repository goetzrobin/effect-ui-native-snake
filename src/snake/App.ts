/**
 * The whole app: one screen with the game on it.
 *
 * The stack, the screen and the hidden title bar are react-native-screens'
 * native views. They are here for one reason: the safe area view inside them
 * keeps the handset clear of the notch and the home indicator.
 */
import * as Native from '@effect/ui-native/Native'
import { Schema } from 'effect'

import { Screens } from '../additions/index'
import { BACKDROP } from './look'
import { SnakeGame } from './SnakeGame'

const ALL_EDGES = { top: true, right: true, bottom: true, left: true }

export const App = Native.component({
  name: 'SnakeApp',
  props: Schema.Struct({
    /** The line of numbers, which draws twice a second while it is on. Off in tests that count draws. */
    hasReadout: Schema.Boolean,
  }),
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: $ => $.model,
  view: h =>
    Screens.stack(h)
      .prop('testID', 'stack')
      .children(
        Screens.screen(h)
          .prop('testID', 'screen')
          // The handset stands on a dark ground, down to the bottom of the phone.
          .style({ backgroundColor: BACKDROP })
          .prop('gestureEnabled', false)
          .children(
            Screens.header(h).prop('hidden', true),
            Screens.safeArea(h)
              .prop('edges', ALL_EDGES)
              .children(SnakeGame(h, { key: 'snake', props: { hasReadout: h.props.hasReadout } })),
          ),
      ),
})
