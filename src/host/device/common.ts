/**
 * Pieces every phone feature in this folder shares.
 *
 * Each feature is an Effect service. The app builds a `live` Layer from the
 * real module (an `expo-*` package). A test builds a fake with `makeTest`.
 * Nothing in this folder imports a native module itself, which is what lets
 * the tests run in plain Node.
 */
import { Data, Effect } from 'effect'

/** A phone feature did not work: the module is missing, or the call failed. */
export class DeviceError extends Data.TaggedError('DeviceError')<{
  /** Which feature, such as `haptics`. */
  capability: string
  /** What went wrong, in the module's own words. */
  reason: string
}> {}

export const reasonOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error)

/**
 * Calls a native function and turns a throw or a rejection into a
 * `DeviceError`. A module that is installed but not linked throws at the
 * call, before any promise exists, so that is caught as well.
 */
export const attempt = <A>(
  capability: string,
  run: () => Promise<A> | A,
): Effect.Effect<A, DeviceError> =>
  Effect.tryPromise({
    try: async () => run(),
    catch: error => new DeviceError({ capability, reason: reasonOf(error) }),
  })

/** Makes a test fake's method fail the next time it is called, once. */
export type FailNext = (reason: string) => void

/** Shared by the test fakes: `failNext('why')` makes the next call fail. */
export const makeFailure = (capability: string) => {
  let pending: string | undefined
  const failNext: FailNext = reason => {
    pending = reason
  }
  /** Runs `run`, unless a failure is pending. */
  const guard = <A>(run: () => A): Effect.Effect<A, DeviceError> =>
    Effect.suspend(() => {
      if (pending !== undefined) {
        const reason = pending
        pending = undefined
        return Effect.fail(new DeviceError({ capability, reason }))
      }
      return Effect.sync(run)
    })
  return { failNext, guard }
}
