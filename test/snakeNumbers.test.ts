/**
 * The numbers for how the Snake board is drawn: JavaScript time per tick and
 * how many native operations one tick sends to the phone.
 *
 * One native view per cell, 400 of them, and a tick gives two of them a new
 * colour. Measured on the real screen, on the simulated phone.
 *
 * Time here is Node on a laptop. Hermes on a phone has no JIT and is slower.
 * The counts are exact everywhere.
 *
 * Set SNAKE_NUMBERS to a file path to also get the result as a line of JSON.
 */
import { appendFileSync } from 'node:fs'

import { Effect, Random } from 'effect'
import { TestClock } from 'effect/testing'
import { describe, expect, it } from 'vitest'

import { Phone } from '../src/effect-ui-native/index'
import { SnakeGame, SnakeGameMessage, viewRuns } from '../src/snake/SnakeGame'
import { snakeServices } from '../src/snake/start'
import * as NativeTest from './NativeTest'
import { cellsOf } from './snakeSupport'
import { provideForTest, run } from './support'

const TICKS = 300

const drain = async (): Promise<void> => {
  for (let turn = 0; turn < 6; turn++) await Promise.resolve()
}

type Calls = Readonly<{ createNode: number; cloneWithChildren: number; cloneWithProps: number; cloneWithChildrenAndProps: number; completeRoot: number }>

const round = (value: number): number => Math.round(value * 100) / 100

/** Sends `ticks` ticks one after another and says what each cost. Only microtasks run in between, so no timer gets in. */
const measure = (label: string, app: NativeTest.MountedApp<any, any>, tick: () => void, ticks = TICKS) =>
  Effect.promise(async () => {
    // Warm up, so the first compile of the code is not in the numbers.
    for (let warm = 0; warm < 30; warm++) {
      tick()
      await drain()
    }
    const times: Array<number> = []
    const before: Calls = { ...app.fabric.calls }
    const made = app.stats.created
    for (let at = 0; at < ticks; at++) {
      const started = performance.now()
      tick()
      await drain()
      times.push(performance.now() - started)
    }
    const after: Calls = app.fabric.calls
    const sorted = [...times].sort((a, b) => a - b)
    const per = (name: keyof Calls): number => round((after[name] - before[name]) / ticks)
    const result = {
      label,
      ticks,
      msPerTick: {
        mean: round(times.reduce((sum, each) => sum + each, 0) / ticks),
        p95: round(sorted[Math.floor(ticks * 0.95)] ?? 0),
        max: round(sorted[ticks - 1] ?? 0),
      },
      perTick: {
        viewsWithNewProps: round(per('cloneWithProps') + per('cloneWithChildrenAndProps')),
        ancestorsCopied: per('cloneWithChildren'),
        viewsMade: round((app.stats.created - made) / ticks),
        commits: per('completeRoot'),
      },
    }
    const file = process.env['SNAKE_NUMBERS']
    if (file !== undefined && file !== '') appendFileSync(file, JSON.stringify(result) + '\n')
    return result
  })

const services = () => snakeServices(Phone.makeTest().layer)

describe('Snake: what a tick costs', () => {
  it('a view per cell: a tick gives two views a new colour, copies their ancestors and makes no view', () =>
    run(
      Effect.gen(function* () {
        const app = yield* NativeTest.mount(SnakeGame, { hasReadout: false }).pipe(provideForTest(services()))
        yield* app.press('snake-key-5')
        const runs = { ...viewRuns }
        const result = yield* measure('a native view per cell', app, () => app.root.send(SnakeGameMessage.TickedClock()))
        const views = {
          game: (viewRuns.game - runs.game) / (TICKS + 30),
          rows: (viewRuns.rows - runs.rows) / (TICKS + 30),
          digits: viewRuns.digits - runs.digits,
          keypad: viewRuns.keypad - runs.keypad,
        }
        console.log(JSON.stringify({ ...result, viewRunsPerTick: views }))
        // The snake ran along its row the whole time, and is still three cells long.
        expect(cellsOf(app, '#')).toHaveLength(3)
        expect(result.perTick.viewsWithNewProps).toBe(2)
        expect(result.perTick.viewsMade).toBe(0)
        expect(result.perTick.commits).toBe(1)
        // The two cells are in one row here. Its ancestors are copied once, up to the top of the screen.
        expect(result.perTick.ancestorsCopied).toBeLessThanOrEqual(12)
        expect(views).toEqual({ game: 1, rows: 1, digits: 0, keypad: 0 })
        // Generous: a laptop does this in well under a millisecond.
        expect(result.msPerTick.mean).toBeLessThan(8)
      }).pipe(Effect.provide(TestClock.layer()), Random.withSeed('e')),
    ))
})
