/**
 * `pressIn`, `pressOut` and a pressed look, on top of `@effect/ui-native`.
 *
 * Their host knows one touch event, `press`. Snake's swipe needs to know
 * where a finger went down and where the touch ended, and a key should dim
 * while a finger is on it. Their host has no hook for either, so this file
 * stands between Fabric and their host: `wrap(ui)` gives back the same
 * `UIManager` with one method changed. `registerEventHandler` hands Fabric a
 * handler that looks at each touch first and then passes every event on to
 * theirs, unchanged. Their `press` works exactly as they wrote it.
 *
 * What a touch does here:
 *
 * - The finger goes down. The nearest view, from the one touched upwards,
 *   that listens for `press`, `pressIn` or `pressOut`, or has a pressed style,
 *   takes the touch. It gets `pressIn` and shows its pressed style.
 * - The finger drifts more than ten points, lifts, or the phone cancels the
 *   touch (a scroll view that starts to scroll does that). The view gets
 *   `pressOut` with the last point and goes back to its own style. One touch
 *   gives one `pressIn` and one `pressOut`.
 *
 * The drift does not call off their `press`. Theirs fires when the finger
 * lifts on the view or within 20 points of it, however far it went in
 * between.
 *
 * This reads three things of their `NativeNode` that are public but marked
 * experimental: `parent`, `events` and `host`.
 */
import type * as Native from '@effect/ui-native/Native'
import type * as NativeHost from '@effect/ui-native/NativeHost'

/** Where the finger was, in points from the top left of the screen. */
export type PressPayload = Readonly<{ x: number; y: number }>

/** How far a finger may drift, in points, before the touch is over for the view. */
export const PRESS_SLOP = 10

/**
 * What a view may change while a finger is on it. Only props that are not
 * colours: their host changes a colour into a number when it is set, and a
 * number cannot be set back through the same door.
 */
export type PressedStyle = Pick<Native.ViewStyle, 'opacity'>

type Node = NativeHost.NativeNode

const pressedStyles = new WeakMap<Node, PressedStyle>()

/** Keeps a view's pressed style. Called by the `pressable` view kind's prop setter. */
export const setPressedStyle = (node: Node, style: unknown): void => {
  if (typeof style === 'object' && style !== null) pressedStyles.set(node, style as PressedStyle)
  else pressedStyles.delete(node)
}

const commits = new WeakMap<Node, () => void>()

/**
 * Tells this file how to send a change to the phone for the tree under
 * `root`. A pressed look changes between two draws, so it is sent by itself.
 */
export const onRoot = (root: Node, commit: () => void): void => {
  commits.set(root, commit)
}

const commitFor = (node: Node): void => {
  let top = node
  while (top.parent !== undefined) top = top.parent
  commits.get(top)?.()
}

const takes = (node: Node): boolean => {
  const handlers = node.events?.handlers
  return (
    pressedStyles.has(node) ||
    (handlers !== undefined && ('press' in handlers || 'pressIn' in handlers || 'pressOut' in handlers))
  )
}

type Touch = Readonly<{ pageX?: unknown; pageY?: unknown; changedTouches?: ReadonlyArray<Touch> }>

/** Fabric sends the finger's point on the event itself and again in `changedTouches`. */
const pointOf = (payload: unknown): PressPayload | undefined => {
  const event = payload as Touch | null | undefined
  const touch = typeof event?.pageX === 'number' ? event : event?.changedTouches?.[0]
  return typeof touch?.pageX === 'number' && typeof touch.pageY === 'number' ? { x: touch.pageX, y: touch.pageY } : undefined
}

type Active = {
  readonly node: Node
  readonly start: PressPayload
  last: PressPayload
  /** What the pressed style replaced, to put back. */
  readonly before: Record<string, unknown>
}

const ORIGIN: PressPayload = { x: 0, y: 0 }

const makeRecogniser = () => {
  let active: Active | undefined

  const show = (touch: Active, isPressed: boolean): void => {
    const style = pressedStyles.get(touch.node) as Readonly<Record<string, unknown>> | undefined
    if (style === undefined) return
    for (const name in style) {
      if (isPressed) touch.before[name] = touch.node.props[name]
      touch.node.host.set(touch.node, name, isPressed ? style[name] : touch.before[name])
    }
  }

  const end = (point: PressPayload | undefined): void => {
    const touch = active
    if (touch === undefined) return
    active = undefined
    show(touch, false)
    touch.node.host.fire(touch.node, 'pressOut', point ?? touch.last)
    // After the draw a Message from this same event asked for, if there is
    // one: that draw carries the style back, and this then sends nothing.
    queueMicrotask(() => commitFor(touch.node))
  }

  return (handle: unknown, type: string, payload: unknown): void => {
    switch (type) {
      case 'topTouchStart': {
        // One finger at a time.
        if (active !== undefined) return
        let node = handle as Node | undefined
        while (node !== undefined && !takes(node)) node = node.parent
        if (node === undefined) return
        const start = pointOf(payload) ?? ORIGIN
        active = { node, start, last: start, before: {} }
        show(active, true)
        node.host.fire(node, 'pressIn', start)
        commitFor(node)
        return
      }
      case 'topTouchMove': {
        if (active === undefined) return
        const now = pointOf(payload)
        if (now === undefined) return
        active.last = now
        if (Math.hypot(now.x - active.start.x, now.y - active.start.y) > PRESS_SLOP) end(now)
        return
      }
      case 'topTouchEnd':
        return end(pointOf(payload))
      case 'topTouchCancel':
        return end(undefined)
    }
  }
}

type Handler = Parameters<NativeHost.UIManager['registerEventHandler']>[0]

const wrapped = new WeakMap<NativeHost.UIManager, NativeHost.UIManager>()

/**
 * The same `UIManager`, with the touch recogniser in front of the handler
 * their host registers. One wrapper per `UIManager`, so their host registers
 * its handler once, as it does without this.
 */
export const wrap = (ui: NativeHost.UIManager): NativeHost.UIManager => {
  const known = wrapped.get(ui)
  if (known !== undefined) return known
  const recognise = makeRecogniser()
  // Every other method is handed over as it is, read once: on a phone each
  // read of one makes a new function.
  const made: NativeHost.UIManager = {
    createNode: ui.createNode,
    cloneNodeWithNewProps: ui.cloneNodeWithNewProps,
    cloneNodeWithNewChildren: ui.cloneNodeWithNewChildren,
    cloneNodeWithNewChildrenAndProps: ui.cloneNodeWithNewChildrenAndProps,
    appendChild: ui.appendChild,
    createChildSet: ui.createChildSet,
    appendChildToSet: ui.appendChildToSet,
    completeRoot: ui.completeRoot,
    dispatchCommand: ui.dispatchCommand,
    getBoundingClientRect: ui.getBoundingClientRect,
    registerEventHandler: (theirs: Handler) => {
      const register = ui.registerEventHandler
      register((handle, type, payload) => {
        // Theirs first: a `press` it sends is then queued before the style goes back.
        if (type === 'topTouchStart') recognise(handle, type, payload)
        theirs(handle, type, payload)
        if (type !== 'topTouchStart') recognise(handle, type, payload)
      })
    },
  }
  wrapped.set(ui, made)
  return made
}
