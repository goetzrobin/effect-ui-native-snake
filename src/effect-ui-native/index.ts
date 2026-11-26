/**
 * Effect UI on native iOS and Android views.
 *
 *   Native       the element vocabulary: `Native.component`, `h.view`, `h.text`, ...
 *   NativeHost   the host: `NativeHost.mount(App, props, { fabric, rootTag })`, `NativeHost.run`
 *   Phone        haptics as a Command
 */
export * as Native from './Native'
export * as NativeHost from './NativeHost'
export * as Phone from './Phone'
