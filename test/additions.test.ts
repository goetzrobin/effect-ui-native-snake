/**
 * What Snake adds on top of `@effect/ui-native`: `pressIn`, `pressOut` and
 * the pressed look (`src/additions/Touch.ts`, `Pressable.ts`), on a small
 * component, on Effect UI's fake Fabric.
 *
 * Their own `press` is not changed by any of it. Two tests here say what
 * theirs does next to ours, because the two differ: a drift ends the touch
 * for `pressOut`, and does not call off their `press`.
 */
import * as Native from '@effect/ui-native/Native'
import { UiSchema } from '@effect/ui'
import { Effect, Schema } from 'effect'
import { describe, expect, it } from 'vitest'

import { pressable } from '../src/additions/index'
import * as NativeTest from './NativeTest'
import { run } from './support'

const Message = UiSchema.TaggedEnum({ Got: { what: Schema.String } })

let viewRuns = 0

/** A key with a label inside it, and a line that lists what the key was told. */
const Probe = Native.component({
  name: 'Probe',
  props: Schema.Struct({ ownOpacity: Schema.optional(Schema.Number) }),
  model: Schema.Struct({ log: Schema.Array(Schema.String) }),
  message: Message,
}).make({
  init: () => ({ log: [] }),
  update: { Got: ($, { what }) => $.evolve({ log: log => [...log, what] }) },
  view: (h, model) => {
    viewRuns++
    return h.view.children(
      pressable(h)
        .prop('testID', 'key')
        .style({ padding: 8, opacity: h.props.ownOpacity })
        .pressedStyle({ opacity: 0.6 })
        .on('press', Message.Got({ what: 'press' }))
        .on('pressIn', ({ x, y }) => Message.Got({ what: `in ${x},${y}` }))
        .on('pressOut', ({ x, y }) => Message.Got({ what: `out ${x},${y}` }))
        .children(h.text.prop('testID', 'label').children('5')),
      h.text.prop('testID', 'log').children(model.log.join(' | ')),
    )
  },
})

/** A row inside a scroll view, for what a scroll does to a press. */
const List = Native.component({
  name: 'List',
  model: Schema.Struct({ log: Schema.Array(Schema.String) }),
  message: Message,
}).make({
  init: () => ({ log: [] }),
  update: { Got: ($, { what }) => $.evolve({ log: log => [...log, what] }) },
  view: (h, model) =>
    h.view.children(
      h.scroll.prop('testID', 'list').children(
        h.view
          .prop('testID', 'row')
          .on('press', Message.Got({ what: 'press' }))
          .children(h.text.children('Row')),
      ),
      h.text.prop('testID', 'log').children(model.log.join(' | ')),
    ),
})

const start = (ownOpacity?: number) => NativeTest.mount(Probe, { ownOpacity })

const opacity = (app: NativeTest.MountedApp<any, any>) => app.byTestId('key').props['opacity']

describe('pressIn, pressOut and the pressed look', () => {
  it('a finger down on the label inside a pressable: the pressable dims in the same turn, with no view function run, and gets pressIn with the point', () =>
    run(
      Effect.gen(function* () {
        const app = yield* start()
        expect(app.byTestId('key').viewName).toBe('RCTView')
        expect(app.byTestId('key').props['collapsable']).toBe(false)
        expect(opacity(app)).toBeUndefined()
        const runs = viewRuns
        const commits = app.calls().completeRoot
        app.emitNow('label', 'topTouchStart', NativeTest.touchEvent(app.byTestId('label'), 'start', { x: 3, y: 4 }))
        // Nothing was let to run since the touch: the dim is on the phone already.
        expect(opacity(app)).toBe(0.6)
        expect(app.calls().completeRoot - commits).toBe(1)
        expect(viewRuns).toBe(runs)
        yield* app.settle
        expect(app.text('log')).toBe('in 3,4')
      }),
    ))

  it('the finger lifts: their press, then pressOut with the point it lifted at, the dim is gone, and one commit carries all of it', () =>
    run(
      Effect.gen(function* () {
        const app = yield* start()
        yield* app.touchStart('label', { x: 3, y: 4 })
        const commits = app.calls().completeRoot
        yield* app.touchEnd('label', { x: 5, y: 6 })
        expect(app.text('log')).toBe('in 3,4 | press | out 5,6')
        expect(opacity(app)).toBeUndefined()
        expect(app.calls().completeRoot - commits).toBe(1)
      }),
    ))

  it('a pressable with an opacity of its own goes back to it', () =>
    run(
      Effect.gen(function* () {
        const app = yield* start(0.9)
        expect(opacity(app)).toBe(0.9)
        yield* app.touchStart('key')
        expect(opacity(app)).toBe(0.6)
        yield* app.touchEnd('key')
        expect(opacity(app)).toBe(0.9)
      }),
    ))

  it('a drift of more than ten points ends the touch for the view: one pressOut at that point, and none when the finger lifts later', () =>
    run(
      Effect.gen(function* () {
        const app = yield* start()
        yield* app.touchStart('key', { x: 100, y: 100 })
        // Ten points is still the same touch.
        yield* app.touchMove('key', { x: 100, y: 110 })
        expect(app.text('log')).toBe('in 100,100')
        expect(opacity(app)).toBe(0.6)
        yield* app.touchMove('key', { x: 100, y: 111 })
        expect(app.text('log')).toBe('in 100,100 | out 100,111')
        expect(opacity(app)).toBeUndefined()
        yield* app.touchMove('key', { x: 100, y: 150 })
        yield* app.touchEnd('key', { x: 100, y: 150 })
        // Their press still comes: the fake phone has no layout, so the lift counts as on the view.
        expect(app.text('log')).toBe('in 100,100 | out 100,111 | press')
      }),
    ))

  it('their press, for comparison: a drift does not call it off, a lift more than 20 points outside the view does', () =>
    run(
      Effect.gen(function* () {
        const app = yield* start()
        // The key is 50 points square at the top left.
        app.fabric.place(app.byTestId('key'), [0, 0, 50, 50])
        yield* app.touchStart('key', { x: 10, y: 10 })
        yield* app.touchMove('key', { x: 40, y: 40 })
        yield* app.touchEnd('key', { x: 69, y: 40 })
        expect(app.text('log')).toBe('in 10,10 | out 40,40 | press')
        yield* app.touchStart('key', { x: 10, y: 10 })
        yield* app.touchEnd('key', { x: 71, y: 40 })
        expect(app.text('log')).toBe('in 10,10 | out 40,40 | press | in 10,10 | out 71,40')
      }),
    ))

  it('the phone cancels the touch, as it does when a scroll view starts to scroll: pressOut with the last point, the dim is gone, and no press', () =>
    run(
      Effect.gen(function* () {
        const app = yield* start()
        yield* app.touchStart('key', { x: 20, y: 20 })
        yield* app.touchMove('key', { x: 22, y: 25 })
        yield* app.touchCancel('key')
        expect(app.text('log')).toBe('in 20,20 | out 22,25')
        expect(opacity(app)).toBeUndefined()
        // The lift that would have followed is not a press either.
        yield* app.touchEnd('key', { x: 22, y: 25 })
        expect(app.text('log')).toBe('in 20,20 | out 22,25')
      }),
    ))

  it('their press, for comparison: scroll events under the finger do not call it off, only a cancel from the phone does', () =>
    run(
      Effect.gen(function* () {
        const app = yield* NativeTest.mount(List, {})
        const moved = { contentOffset: { x: 0, y: 40 }, contentSize: { width: 300, height: 900 }, layoutMeasurement: { width: 300, height: 600 } }
        // A finger goes down on the row, the list starts to scroll and moves, the finger lifts.
        yield* app.touchStart('row', { x: 10, y: 100 })
        yield* app.emit('list', 'topScrollBeginDrag', moved)
        yield* app.emit('list', 'topScroll', moved)
        yield* app.touchEnd('row', { x: 10, y: 60 })
        expect(app.text('log')).toBe('press')
        // The same, with the phone cancelling the touch when the scroll starts.
        yield* app.touchStart('row', { x: 10, y: 100 })
        yield* app.touchCancel('row')
        yield* app.emit('list', 'topScroll', moved)
        yield* app.touchEnd('row', { x: 10, y: 60 })
        expect(app.text('log')).toBe('press')
      }),
    ))
})
