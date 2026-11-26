/**
 * The whole app: one screen with the game on it.
 *
 * The stack, the screen and the hidden title bar are react-native-screens'
 * native views. They are here for one reason: the safe area view inside them
 * keeps the handset clear of the notch and the home indicator.
 */
import { Schema } from 'effect'

import { Native } from '../effect-ui-native/index'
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
    h.stack.testId('stack').children(
      h.screen
        .testId('screen')
        // The handset stands on a dark ground, down to the bottom of the phone.
        .style({ backgroundColor: BACKDROP })
        .set({ gestureEnabled: false })
        .children(
          h.header.set({ hidden: true }),
          h.safeArea
            .set({ edges: ALL_EDGES })
            .children(SnakeGame(h, { key: 'snake', props: { hasReadout: h.props.hasReadout } })),
        ),
    ),
})
