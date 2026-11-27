/**
 * Mounts a component on a phone screen through `@effect/ui-native`'s host,
 * with the touch recogniser of `./Touch.ts` in front of it.
 *
 * This is their `NativeApp.mountEffect` with one difference: the `UIManager`
 * goes through `Touch.wrap` first. Theirs reads `nativeFabricUIManager`
 * itself and takes no other, so it could not be used as it is. The parts
 * that only a phone has (the real `UIManager`, `Platform.OS`,
 * `processColor`) are passed in, which lets the tests run this same code in
 * plain Node.
 */
import * as Native from '@effect/ui-native/Native'
import * as NativeHost from '@effect/ui-native/NativeHost'
import type * as Component from '@effect/ui/Component'
import * as Renderer from '@effect/ui/Renderer'
import type * as View from '@effect/ui/View'
import * as Context from 'effect/Context'
import * as Effect from 'effect/Effect'
import type * as Scope from 'effect/Scope'

import * as Touch from './Touch'

export type Screen = Readonly<{
  /** `nativeFabricUIManager` on a phone, a fake in a test. */
  ui: NativeHost.UIManager
  /** The surface to draw on, as the phone passes it to `runApplication`. */
  rootTag: number
  /** `Platform.OS`. */
  os: string
  /** React Native's `processColor`. */
  processColor: (color: unknown) => unknown
  /** Called after every commit to the phone. */
  onCommit?: (() => void) | undefined
}>

/** Passes when a root component draws native elements, as `NativeApp.NativeRoot` does. */
export type NativeRoot<V> = [Renderer.HostOf<V>] extends [Native.Host]
  ? unknown
  : { readonly 'This root does not draw native elements. Its vocabulary needs': Renderer.HostOf<V> }

/** Mounts `component` on `screen` for the life of the Scope. */
export const mountOn = <Name extends string, Props, Model, Msg, Events, R, V extends View.Elements, RP = never>(
  screen: Screen,
  component: Component.Members<Name, Props, Model, Msg, Events, R, V, any> & NativeRoot<V>,
  props: Props | Effect.Effect<Props, never, RP>,
): Effect.Effect<Renderer.Root<Model, Msg>, never, Exclude<R | RP, Native.Host> | Scope.Scope> =>
  Effect.suspend(() => {
    const made = NativeHost.make({ ...screen, ui: Touch.wrap(screen.ui) })
    Touch.onRoot(made.root, () => made.host.commit?.())
    return Effect.provideContext(
      Renderer.mount(component as any, props as any, made.root),
      Context.make(Renderer.Renderer, { host: made.host }).pipe(Context.add(Native.Host, made.operations)),
    )
  }) as any
