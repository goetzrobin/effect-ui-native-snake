# Effect UI Native: Snake

This is Effect UI's Snake example running on native iOS and Android views.
A small native host implements Effect UI's `Renderer.Host` on top of
ng-native's Fabric engine, so the game draws real native views. No React
component renders anything.

This is an experiment, not a product. Effect UI is in public preview, and
its API may change. Nothing here has run on a real device yet. See
[Status](#status).

## This branch: Effect UI's own native package

On the branch `spike/official-ui-native` Snake does not use the host
described below. It runs on `@effect/ui-native`, the native package Effect
UI merged on 27 November 2026, with no patch to it and with
`@ng-native/fabric` removed. What that took, what the package lacks and the
numbers side by side are in
[`docs/OFFICIAL_UI_NATIVE.md`](docs/OFFICIAL_UI_NATIVE.md). The rest of this
README still describes `main` and has not been rewritten.

## One game, three screens

Effect UI ships Snake twice: once for the browser and once for a terminal.
Both use the same rules files. This repo is a third screen for those rules.

| Screen | Where | Screen code | What the screen adds |
|---|---|---|---|
| Browser | [`examples/snake`](https://github.com/Effect-TS/ui/tree/c73e7ced5db633031bbdadbd7b71c8b903e9043b/examples/snake) in Effect UI | `SnakeGame.ts`, 198 lines | HTML elements with CSS classes, keyboard shortcuts, the page title |
| Terminal | [`examples/snake-tui`](https://github.com/Effect-TS/ui/tree/c73e7ced5db633031bbdadbd7b71c8b903e9043b/examples/snake-tui) in Effect UI | `SnakeGame.ts`, 232 lines | OpenTUI boxes with colours, keyboard shortcuts, a quit key |
| Native | `src/snake` here | `SnakeGame.ts`, 526 lines, and `look.ts`, 297 lines | Native views, an on-screen keypad, swipe, sizes from the phone, haptics, a line of numbers |

The native screen also has five small files: `App.ts` (41 lines),
`start.ts` (36), `swipe.ts` (24), `tickMeter.ts` (45) and `frameMeter.ts`
(57).

The rules, shared unchanged by all three:

| File | Lines in Effect UI | What it holds |
|---|---|---|
| `constants.ts` | 10 | Where the snake starts, points per apple, the fastest and slowest tick |
| `domain/position.ts` | 33 | A cell, the board size (20 by 20), one step, coming back in on the other side |
| `domain/direction.ts` | 17 | The four directions and which is opposite to which |
| `domain/snake.ts` | 43 | The snake: make, move, grow, has it run into itself |
| `domain/apple.ts` | 24 | A random free cell for the apple |

That is 127 lines. The copies here differ from the originals in one way:
each has a nine-line comment on top that says where it came from and names
the MIT licence. Under that comment each file is the original, byte for
byte. `diff` against commit `c73e7ce` shows only the added comment.

`SnakeGame.ts` here keeps what the other two have: the same seven Model
fields, the Messages `TickedClock`, `PressedKey` and
`CompletedGenerateApplePosition`, the `GenerateApplePosition` Command, and
the `gameClock` Subscription with the same speed rule (150 ms, one less for
each point, never under 80).

## How it works

An Effect UI component returns a view. Effect UI's renderer works out what
changed and calls a `Renderer.Host` to change the screen. In a browser that
host writes to the DOM. Here `src/effect-ui-native/NativeHost.ts` is the
host. It writes to ng-native's Fabric engine, which builds the tree that
React Native's Fabric turns into native views.

```
Effect UI component          src/snake/SnakeGame.ts
        |  view, Messages
Effect UI renderer           @effect/ui (vendored build, not changed)
        |  Renderer.Host calls
Native host                  src/effect-ui-native, on src/host
        |  engine nodes, one commit per flush
ng-native Fabric engine      @ng-native/fabric 0.25.0 (from npm)
        |  Fabric's UIManager
React Native Fabric          UIView on iOS, android.view.View on Android
```

React Native is still used for the app shell, Metro, Hermes and the native
view layer. It is not used for rendering: the entry file (`index.ts`)
registers a runnable and no React component is ever mounted. The `react`
package is installed because React Native needs it to be there.
`react-native-screens` is installed for three of its native views (stack,
screen, safe area), which keep the handset clear of the notch and the home
indicator. None of its JavaScript is used.

## How the board is drawn and what a tick costs

The board is one native view per cell: 400 views that stay. It is 20 rows,
and each row is a small component. Its only props are its 20 cells as a
short text and the cell size. A tick moves the head and the tail, so two
cells change. Then:

- one or two rows run their view again, and the other rows do not;
- the keypad and the score digits are components too, and do not run;
- two native views get a new colour, and no view is made or taken away.

Measured by the tests on a simulated phone (ng-native's fake Fabric in
Node 22). No real phone was involved.

| Per tick | Number | Where |
|---|---|---|
| Native views given new props | 2 | `test/snake.test.ts`, `test/snakeNumbers.test.ts` |
| Native views made | 0 | both |
| Commits to the phone | 1 | both |
| Ancestor views copied | 11 in the app, 8 with the game mounted alone | `snake.test.ts`, `snakeNumbers.test.ts` |
| Runs of a view function | the game once, one row once (two rows when the head and the tail are in different rows), digits 0, keypad 0 | `snakeNumbers.test.ts` |
| JavaScript time | 0.5 to 0.7 ms on average, 95 in 100 under 1.0 to 2.2 ms | `snakeNumbers.test.ts`, five runs of 300 ticks |

The counts are exact and should be the same on a phone. The times are
Node with a JIT on a Linux machine. Hermes on a phone will be slower, and
nobody has measured it. The line of numbers in the app is there to do that.

## Controls

| Key | What it does |
|---|---|
| 2, 4, 6, 8 | Up, left, right, down |
| 5 | Start, pause, go on |
| 0 | New game |

A swipe on the green screen steers too. One touch gives one turn.

The rules are Effect UI's. The snake comes back in on the other side at a
wall. Only running into itself ends the game. A turn straight back is
ignored.

Under the handset is a switch, "Numbers: off". Pressing it shows two
lines: how long JavaScript frames and the last tick took, and what the phone
last answered when asked for a haptic tap ("the phone took it", or
"failed:" and the reason).

## Run it

For an iPhone you need a Mac with Xcode and CocoaPods, Node (22 was used
here), your Apple ID added in Xcode, and the iPhone connected and in
Developer Mode.

```
npm install
npx expo prebuild --clean
npx expo run:ios --device
```

For Android you need Android Studio with an SDK, a JDK, and a phone with
USB debugging on.

```
npm install
npx expo prebuild --clean
npx expo run:android --device
```

`expo prebuild` prints a note that `userInterfaceStyle` needs
`expo-system-ui` on Android. It can be ignored: it only affects the colour
of the status bar icons.

The tests need no phone and no other checkout:

```
npm install
npm test
```

## Status

Verified, on a Linux machine with no phone:

- `npm test`: 25 tests pass on a simulated phone, against the published
  `@ng-native/fabric` 0.25.0 that the app installs.
- `npx tsc --noEmit` passes.
- `npx expo export` builds the iOS and Android bundles (Hermes bytecode).
- `npx expo prebuild --clean` generates the iOS and Android projects.

Not verified:

- Any build with Xcode or Gradle. The native projects were generated but
  never compiled.
- Any run on a real device or a simulator, on either platform.
- Layout, colours, safe areas and how touches feel. The simulated phone
  records what the app asks for. It cannot show a screen.
- Haptics. In a larger app that this code was cut from, key taps were not
  felt on one iPhone, and the cause is not known. The code path here is
  `Phone.Impact` in `src/effect-ui-native/Phone.ts`, then `expo-haptics`
  `impactAsync('light')`. The second line behind the numbers switch shows
  the phone's answer, to help find out.
- This repo's screen setup (one screen with a hidden title bar) has not
  been on a phone. The larger app showed a title bar.

**Device check: not yet run.**

## What a native host for Effect UI needed

`Renderer.Host` and how each part maps to the engine
(`src/effect-ui-native/NativeHost.ts`):

| `Renderer.Host` | In the native host |
|---|---|
| `createElement(tag)` | `engine.createElement`. A scroll view is two engine nodes: the host makes its content view. |
| `createText`, `setText` | `engine.createText`, `engine.setText`. Text must sit inside a `text` element, so the vocabulary's boxes refuse bare strings. |
| `setProp`, `setAttr` | Kept per node and marked dirty. Written with `engine.setProp` once per flush, in `commit`. A style object with equal contents counts as no change. |
| `insertBefore`, `remove` | `engine.appendChild`, `engine.insertBefore`, `engine.removeChild`. A removed node is destroyed at the commit, unless the same flush put it back. |
| `parentOf`, `nextOf` | `engine.parentNode`, `engine.nextSibling`. |
| `setEvents(node, handlers, dispatch)` | Native events through `engine.setEventListener`. Presses through `engine.setResponder` and the host's own recogniser. |
| `createContainer` | A plain JavaScript holder for the nodes of a kept child. The engine never sees it. |
| `commit` | Runs the pending prop writes, then one `engine.commit()`. |
| `elements`, `controlled`, `runsMounts` | `['native']`, `value` (for text fields), `true`. |

The element vocabulary (`h.view`, `h.text`, `h.pressable` and so on, with
typed styles and event payloads) is `src/effect-ui-native/Native.ts`, built
with `Component.define` and `View.ElementBuilder`. `@effect/ui` needed no
patch.

Three things were awkward:

- **Touch.** Fabric has no click event. It gives raw touches and a
  responder. The host has its own recogniser (`internal/touch.ts`, 251
  lines) that turns a whole touch into `press`, `longPress`, `pressIn` or
  `pressOut`. Snake's swipe is built from `pressIn` and `pressOut`.
- **Events.** A native event is the phone's own object under a name like
  `topLayout`. The host has a table (`internal/events.ts`) from vocabulary
  names to native names, and it builds plain payloads so a handler and a
  test see the same thing. Events do not travel up the tree as in the DOM,
  so each is dispatched on the element it happened on.
- **Scheduling without a browser.** The renderer's microtask flush worked
  as it is, and `mount` takes `head: false` because a phone has no document.
  Effect's default scheduler was the problem: it starts fibers with a timer
  (`setImmediate` or `setTimeout`). On a first launch of the larger app the
  phone's timers had not started, and the first screen stayed blank. `NativeHost.scheduler` runs the first rounds of fiber work as
  microtasks and then goes over to timers. `NativeHost.run` uses it.

The host files here were cut down from a larger host. They still carry
support that Snake does not use, such as scroll views and text fields.
Animation, lists, a crash screen and dev tools were removed.

## Layout

```
index.ts                 the entry file: starts the engine and the game
src/snake/               the game: Effect UI's rules files and the native screen
src/effect-ui-native/    the native host for Effect UI and its element vocabulary
src/host/                what the host sits on: node hooks, the surface, styles, haptics
test/                    the tests, the simulated-phone helper, ng-native's fake Fabric
vendor/                  the Effect UI build
```

## Credits and licences

- [Effect UI](https://github.com/Effect-TS/ui), copyright Effectful
  Technologies Inc, MIT. The rules files and the vendored build come from
  it, and `SnakeGame.ts` follows its two examples.
- [ng-native](https://github.com/ng-native/ng-native) by Ashley Hunter,
  MIT. Its Fabric engine does the native work. `test/vendor/ng-native-fake.ts`
  is copied from it, because the published `@ng-native/testing` package
  cannot be used without Angular.
- The handset design is original. It is not modelled on any real phone.

The MIT texts are in `THIRD_PARTY_NOTICES.md`. This repo's own code has no
licence yet. One is still to be chosen.
