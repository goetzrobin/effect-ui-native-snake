/**
 * A test harness on Effect UI's own fake Fabric: mounts a component on a
 * simulated phone through `@effect/ui-native`'s host, plays the phone's side
 * (touches, layout) and reads back what was committed.
 *
 *   const app = yield* NativeTest.mount(Counter, {})
 *   yield* app.press('add')
 *   expect(app.text('count')).toBe('1')
 *
 * The simulated phone records what the program asks for. It cannot show
 * layout or movement: a test here checks logic only.
 */
import type * as Native from '@effect/ui-native/Native'
import type * as Component from '@effect/ui/Component'
import type * as Renderer from '@effect/ui/Renderer'
import type * as View from '@effect/ui/View'
import * as Effect from 'effect/Effect'
import type * as Scope from 'effect/Scope'

import { Mount } from '../src/additions/index'
import * as FakeFabric from './vendor/effect-ui-FakeFabric'

export type FakeNode = FakeFabric.ShadowNode

export type TestOptions = Readonly<{ platform?: 'ios' | 'android' }>

type Point = Readonly<{ x: number; y: number }>

/** How many times each Fabric method was called since the start. A method never called reads 0. */
export type Calls = Readonly<{
  createNode: number
  cloneNodeWithNewProps: number
  cloneNodeWithNewChildren: number
  cloneNodeWithNewChildrenAndProps: number
  appendChild: number
  completeRoot: number
}>

export interface MountedApp<out Model, in Msg> {
  readonly root: Renderer.Root<Model, Msg>
  readonly fabric: ReturnType<typeof FakeFabric.make>
  /** Lets queued Messages, fibers and draws finish. */
  readonly settle: Effect.Effect<void>
  /** Real time passing. */
  readonly wait: (ms: number) => Effect.Effect<void>
  /** Every committed view, parents before children. */
  readonly views: () => ReadonlyArray<FakeNode>
  /** The committed view with this testID. Throws if there is none. */
  readonly byTestId: (id: string) => FakeNode
  readonly has: (id: string) => boolean
  /** The words drawn inside the view with this testID. */
  readonly text: (id: string) => string
  /** Every piece of text on screen, in order. */
  readonly allText: () => ReadonlyArray<string>
  /** A finger going down and up on a view. */
  readonly press: (id: string) => Effect.Effect<void>
  readonly touchStart: (id: string, at?: Point) => Effect.Effect<void>
  readonly touchMove: (id: string, at: Point) => Effect.Effect<void>
  readonly touchEnd: (id: string, at?: Point) => Effect.Effect<void>
  readonly touchCancel: (id: string) => Effect.Effect<void>
  /** Any native event, as the phone would send it. */
  readonly emit: (id: string, topLevelType: string, nativeEvent?: unknown) => Effect.Effect<void>
  /** The same, with nothing let to finish after it: for a test that looks between an event and its draw. */
  readonly emitNow: (id: string, topLevelType: string, nativeEvent?: unknown) => void
  readonly calls: () => Calls
}

const turn = (ms = 0): Effect.Effect<void> =>
  Effect.promise(() => new Promise<void>(resolve => setTimeout(resolve, ms)))

const settle: Effect.Effect<void> = Effect.gen(function* () {
  for (let round = 0; round < 4; round++) yield* turn()
})

export const flatten = (nodes: ReadonlyArray<FakeNode>): Array<FakeNode> =>
  nodes.flatMap(node => [node, ...flatten(node.children)])

export const textOf = (node: FakeNode): string =>
  flatten([node])
    .filter(each => each.viewName === 'RCTRawText')
    .map(each => each.props['text'])
    .filter((value): value is string => typeof value === 'string')
    .join('')

/** A touch as Fabric sends it: the finger's point on the event, and again in `changedTouches`. */
export const touchEvent = (node: FakeNode, phase: 'start' | 'move' | 'end', at: Point) => {
  const point = {
    identifier: 0,
    target: node.tag,
    pageX: at.x,
    pageY: at.y,
    locationX: at.x,
    locationY: at.y,
    timestamp: Date.now(),
  }
  return { ...point, touches: phase === 'end' ? [] : [point], changedTouches: [point] }
}

const ORIGIN: Point = { x: 0, y: 0 }

/** Mounts `component` on a simulated phone for the life of the current Scope. */
export const mount = <Name extends string, Props, Model, Msg, Events, R, V extends View.Elements, RP = never>(
  component: Component.Members<Name, Props, Model, Msg, Events, R, V, any> & Mount.NativeRoot<V>,
  props: Props | Effect.Effect<Props, never, RP>,
  options: TestOptions = {},
): Effect.Effect<MountedApp<Model, Msg>, never, Exclude<R | RP, Native.Host> | Scope.Scope> =>
  Effect.gen(function* () {
    const fabric = FakeFabric.make()
    const root = yield* Mount.mountOn(
      { ui: fabric.ui, rootTag: 1, os: options.platform ?? 'ios', processColor: color => color },
      component as any,
      props as any,
    )
    yield* settle

    const views = (): ReadonlyArray<FakeNode> => flatten([...fabric.committed()])
    const byTestId = (id: string): FakeNode => {
      const found = views().find(node => node.props['testID'] === id)
      if (found === undefined) throw new Error(`No view with testID ${id}`)
      return found
    }
    const act = (run: () => void): Effect.Effect<void> => Effect.andThen(Effect.sync(run), settle)
    const emitNow = (id: string, type: string, nativeEvent?: unknown): void => fabric.emit(byTestId(id), type, nativeEvent)

    const app: MountedApp<Model, Msg> = {
      root: root as Renderer.Root<Model, Msg>,
      fabric,
      settle,
      wait: ms => Effect.andThen(turn(ms), settle),
      views,
      byTestId,
      has: id => views().some(node => node.props['testID'] === id),
      text: id => textOf(byTestId(id)),
      allText: () =>
        views()
          .filter(node => node.viewName === 'RCTRawText')
          .map(node => node.props['text'])
          .filter((value): value is string => typeof value === 'string'),
      press: id =>
        act(() => {
          emitNow(id, 'topTouchStart', touchEvent(byTestId(id), 'start', ORIGIN))
          emitNow(id, 'topTouchEnd', touchEvent(byTestId(id), 'end', ORIGIN))
        }),
      touchStart: (id, at = ORIGIN) => act(() => emitNow(id, 'topTouchStart', touchEvent(byTestId(id), 'start', at))),
      touchMove: (id, at) => act(() => emitNow(id, 'topTouchMove', touchEvent(byTestId(id), 'move', at))),
      touchEnd: (id, at = ORIGIN) => act(() => emitNow(id, 'topTouchEnd', touchEvent(byTestId(id), 'end', at))),
      touchCancel: id => act(() => emitNow(id, 'topTouchCancel', touchEvent(byTestId(id), 'end', ORIGIN))),
      emit: (id, type, nativeEvent) => act(() => emitNow(id, type, nativeEvent)),
      emitNow,
      calls: () => ({
        createNode: fabric.calls['createNode'] ?? 0,
        cloneNodeWithNewProps: fabric.calls['cloneNodeWithNewProps'] ?? 0,
        cloneNodeWithNewChildren: fabric.calls['cloneNodeWithNewChildren'] ?? 0,
        cloneNodeWithNewChildrenAndProps: fabric.calls['cloneNodeWithNewChildrenAndProps'] ?? 0,
        appendChild: fabric.calls['appendChild'] ?? 0,
        completeRoot: fabric.calls['completeRoot'] ?? 0,
      }),
    }
    return app
  }) as any
