/**
 * A place on the phone screen to draw into, with no view library attached.
 *
 * It starts ng-native's engine on the screen the phone gave, puts one view
 * that fills it under the root and commits that at once, and commits again
 * whenever the engine changes something on its own clock. A view library
 * then draws inside that view (see `../../effect-ui-native/NativeHost.ts`).
 */
import {
  Engine,
  type EngineNode,
  type EngineOptions,
  type FabricUIManager,
} from '@ng-native/fabric'

export type HostSurfaceOptions = EngineOptions

export type HostSurface = Readonly<{
  engine: Engine
  /** Queues work for after the current draw has reached the phone. */
  afterCommit: (job: () => void) => void
  /** Sends the current draw to the phone, then runs what was queued for after it. */
  commit: () => void
  /** A placeholder inside the full-screen view, for the first draw to replace. */
  placeholder: () => EngineNode
  /** Stops drawing and releases the engine. */
  dispose: () => void
}>

const HOST_STYLE = { height: '100%' } as const

export const createHostSurface = (
  fabric: FabricUIManager,
  rootTag: number,
  options: HostSurfaceOptions,
  /** Runs once the engine exists and before anything is drawn: build the updater here. */
  prepare: (engine: Engine, afterCommit: (job: () => void) => void) => void,
): HostSurface => {
  const engine = new Engine(fabric, rootTag, options)
  // Work that needs the latest draw to have reached the phone first.
  const afterCommitJobs: Array<() => void> = []
  const afterCommit = (job: () => void): void => {
    afterCommitJobs.push(job)
  }
  prepare(engine, afterCommit)

  // Work the engine does on its own clock, such as a style transition, asks
  // for a commit here. One per task is enough.
  let isCommitQueued = false
  engine.setOnDirty(() => {
    if (isCommitQueued) return
    isCommitQueued = true
    queueMicrotask(() => {
      isCommitQueued = false
      engine.commit()
    })
  })

  // A view that fills the screen, committed now, in the same turn the phone
  // started this surface. ng-native does the same. The program draws inside
  // it a frame later. Without it the first screen stayed blank on a real
  // iPhone until the app was sent to the background and brought back.
  const host = engine.createElement('view')
  engine.appendChild(engine.root, host)
  engine.setDefaultStyle(host, HOST_STYLE)
  engine.commit()

  return {
    engine,
    afterCommit,
    commit: () => {
      engine.commit()
      for (const job of afterCommitJobs.splice(0)) job()
    },
    placeholder: () => {
      const placeholder = engine.createAnchor()
      engine.appendChild(host, placeholder)
      return placeholder
    },
    dispose: () => {
      // Newer engines have a `dispose`. The published 0.25.0 does not.
      ;(engine as { dispose?: () => void }).dispose?.()
    },
  }
}
