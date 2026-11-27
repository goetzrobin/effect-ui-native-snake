# Snake on Effect UI's own native package

This branch moves Snake from our own native host, which sat on ng-native's
Fabric engine, to `@effect/ui-native`, the package Effect UI merged on
27 November 2026. This document lists what the move needed and what was
missing.

Everything here was run on a Linux machine with no phone. "Their host" and
"theirs" mean `@effect/ui-native` at commit `e0b7cec`. File and line numbers
for it are in `packages/ui-native/` at that commit. "Ours" means the host on
`main` (`src/effect-ui-native/` and `src/host/` at `b35ef36`). ng-native
numbers are for `packages/fabric/src/` at its commit `b048228`.

## Verdict

Snake runs on the official package in tests: 36 tests pass, on Effect UI's
own fake Fabric, with the app started through `NativeApp.register` as a
phone would start it. The package needed no patch. Of the 2,169 lines of
host and vocabulary on `main`, none are left. In their place are 366 lines
of additions in `src/additions/` that sit on top of their package: a touch
recogniser (`pressIn`, `pressOut`, a pressed look), a `pressable` view, four
react-native-screens views for the safe area, and a mount function that puts
the recogniser in front of their host. Haptics (196 lines) did not change.
`@ng-native/fabric` is gone. `react-native-screens` stays, because their
package has no safe area view. The Hermes bundle went from 6.4 MB to 2.0 MB.
Nothing has run on a phone.

## What Snake needs, one row per capability

| Capability | In ours (`main`) | In theirs | What we did | Evidence |
|---|---|---|---|---|
| Start-up: the phone starts the app on a surface | `index.ts` with `AppRegistry.registerRunnable`, `NativeHost.run` | `NativeApp.register`, `src/NativeApp.ts:203-237` | Used theirs | `start.test.ts`: "registers with the phone, and when the phone starts a surface the first screen is drawn before any timer has run" |
| Stop: the phone stops the surface | The function `NativeHost.run` returns. Never called by the phone. | `RN$stopSurface`, `src/NativeApp.ts:206-210, 236` | Used theirs | `start.test.ts`: "the phone stops the surface: the screen is cleared" |
| Mounting a component on a surface | `NativeHost.mount` | `NativeApp.mount`, `src/NativeApp.ts:99-161`. It reads `nativeFabricUIManager` itself (line 122) and takes no other. | Addition: `src/additions/Mount.ts`, a copy of their 14 lines that wraps the `UIManager` first | All tests mount through it |
| Element vocabulary: `view`, `text`, typed styles | `src/effect-ui-native/Native.ts` | `src/Native.ts`: `Native.component` (731), `h.view`, `h.text` (702-708), style types (44-214) | Used theirs | `snake.test.ts`: "opens straight into the game..." |
| Styles as flat native props | `.style({...})` kept as one `style` object | `.style()` spreads into props, `src/Native.ts:502-511` | Used theirs | Same test reads `backgroundColor`, `width`, `opacity` off the committed views |
| Style objects compared by value | The host compared the contents of `style` | Each style prop is a prop of its own, and a prop that is equal is skipped: `src/NativeHost.ts:177` | Used theirs. No work needed. | `snake.test.ts`: "a tick changes two cells on the phone and nothing else". The game's view builds new style objects every tick and two views get new props. |
| Other native props (`testID`, `accessibilityLabel`, `accessibilityRole`, `accessible`, `hitSlop`) | `.testId()`, typed `.set({...})` | No typed names. `.prop(name, value)` passes any prop to Fabric: `src/NativeHost.ts:360-364` | Used theirs, with `.prop()` | "opens straight into the game..." reads `accessibilityLabel`; `byTestId` in every test |
| `numberOfLines`, `pointerEvents` | Props | Style properties: `src/Native.ts:200, 149` | Used theirs. Moved into `look.ts` styles. | Typecheck. Not asserted in a test. |
| Colours | The engine's own conversion | `processColor` on every prop named `*color`, cached: `src/NativeHost.ts:142, 165-177` | Used theirs | Tests pass colours through unchanged and compare them |
| `press` | Our recogniser on ng-native's responder | `src/NativeHost.ts:382-424`: the nearest view with a `press` handler, if the finger lifts on it or within 20 points | Used theirs | "steers to the apple with the keypad, eats it and pauses" |
| Does a drift cancel a press | Yes, after 10 points | No. Only where the finger lifts counts: `src/NativeHost.ts:410-422` | Left as theirs. A key now presses if the finger wanders and comes back. | `additions.test.ts`: "their press, for comparison: a drift does not call it off, a lift more than 20 points outside the view does" |
| Does a scroll cancel a press | Yes, through ng-native's engine | Not in their code. Only a `topTouchCancel` from the phone does: `src/NativeHost.ts:406-409` | Nothing. Snake has no scroll view. | `additions.test.ts`: "their press, for comparison: scroll events under the finger do not call it off, only a cancel from the phone does" |
| `pressIn` and `pressOut` (the swipe) | `internal/touch.ts` | Missing. Their handler takes `topTouchStart`, `topTouchEnd` and `topTouchCancel` for itself and returns (`src/NativeHost.ts:397-423`), so no handler and no view kind hook sees them. | Addition: `src/additions/Touch.ts` wraps `registerEventHandler` and looks at each touch before theirs | `snake.test.ts`: "a swipe on the green screen steers..."; five tests in `additions.test.ts` |
| A touch on a child reaches the pressable above it | ng-native's engine sends events up the tree | Only for `press` (`src/NativeHost.ts:399-402`) | Addition: `Touch.ts` walks up from the view touched | "a finger down on the label inside a pressable..." |
| A pressed look (`pressedStyle`) | `internal/touch.ts` | Missing | Addition: `Touch.ts` sets the prop with their `ViewHost.set` and commits. Only `opacity` (see "Additions on top"). | "a key dims while a finger is on it and goes back when the finger drifts away, with no view function run and no tap" |
| `longPress` | `internal/touch.ts` | Missing | Left out. Snake does not use it. It could be added to `Touch.ts` with a timer. | None |
| Layout events | `layout` with `{ x, y, width, height }` | `layout` with `{ layout: { x, y, width, height } }`: `src/Native.ts:262-264, 275-278`; delivered by `src/NativeHost.ts:425-429` | Used theirs. The handler in `SnakeGame.ts` reads `layout.width`. | "the board is sized from the room the phone reports, in whole points" |
| Measuring a view | `Native.Host.measure`, an Effect | `Native.Host.measure`, a plain call: `src/NativeHost.ts:340-347` | Snake does not measure. Not used. | Their test "runs the Host operations on committed nodes" |
| Safe-area insets | react-native-screens' `RNSSafeAreaView` | Missing. No view and no call for the insets. | Addition: `src/additions/Screens.ts` adds the view with their `Native.defineView` | "opens straight into the game..." checks the handset is inside it |
| Stack and screen views | `registerViewName` of ng-native | Missing, but `Native.defineView` adds any native view: `src/Native.ts:442-448` | Addition: `Screens.ts`, four `defineView` calls | Same test |
| Haptics | `Phone.Impact`, a Command over `expo-haptics` | Missing. `@effect/ui-native/kit` is empty (`src/kit/index.ts`). | Kept ours as it was: `src/additions/Phone.ts`. A plain call to the `expo-haptics` module. | "every key gives one light tap, also a key with no job"; `start.test.ts`: "a key pressed on that screen reaches the game and asks the phone for a light tap" |
| Running code when a view is mounted | `onMount`, typed for our node | `onMount` of Effect UI, and the host says it runs mounts: `src/NativeHost.ts:246` | Snake does not use it. Not tried. | None |
| Keyed children | Effect UI's `.key()` over the engine | Effect UI's `.key()` over their mirror tree: `src/NativeHost.ts:275-299` | Used theirs | "a tick changes two cells..." checks an unchanged row is the very same view; the banner comes and goes between rows in "steers to the apple..." |
| Timers that have not started on first launch | `NativeHost.scheduler` runs the first rounds of fiber work as microtasks | No such thing. `Effect.runFork` with the default scheduler: `src/NativeApp.ts:222`. | Nothing. In the test the first screen is drawn with every timer held back. One timer is waiting after it, for the first Command (the apple). | `start.test.ts`, first test. Not checked on a phone. |
| One commit per flush | Prop writes kept and sent once in `commit` | The same idea: a mirror tree, and one `completeRoot` in `commit`: `src/NativeHost.ts:321-332` | Used theirs | "a tick changes two cells...": 1 `completeRoot` |
| Events dispatched on the element they happened on | Yes | Yes, for every event but `press`: `src/NativeHost.ts:366-369, 425-429` | Used theirs | "the board is sized..." sends `topLayout` to one view |
| Text inside `text` only | The vocabulary's boxes refuse bare strings | The same: `src/Native.ts:539-545`. The host also skips raw text outside text: `src/NativeHost.ts:233-235`. | Used theirs | Typecheck; every test that reads text |
| Metro configuration | Expo's default | `NativeMetro.withEffectUi`, `src/node/NativeMetro.ts:142-200` | Used theirs: `metro.config.js` | `expo export` ran, see "Checks" |
| A fake Fabric for tests | ng-native's, copied | `test/utils/FakeFabric.ts`. Not part of the package. | Copied into `test/vendor/` with their MIT notice | All host tests run on it |

## Patches we carry

None. `patches/` holds only a note on how one would be added.

Snake runs on the package as that commit builds it. Each gap was closed in
our own code. The price is that `src/additions/Touch.ts` and `Mount.ts` lean
on parts of their package that are public but marked experimental:
`NativeHost.make`, the `UIManager` interface, and three fields of
`NativeNode` (`parent`, `events`, `host`).

### What could be offered upstream

These are not patches we carry. They are changes that would let us delete
additions, smallest and least arguable first. None is written or tested as
a diff.

1. **Read every Fabric method once.** `src/NativeHost.ts:158` says each read
   of a binding method makes a new host function, and reads five methods
   once. `createChildSet`, `appendChildToSet` and `completeRoot` are still
   read on every commit (lines 325-329), and `dispatchCommand` and
   `getBoundingClientRect` on every call (191, 343, 389). A few lines.
2. **Say in the README when the Babel override is needed.** It is needed
   as soon as an app's own TypeScript has a `declare` class field, which a
   class that extends one of their builders must have (`"~With"`). See
   "A plain app outside their monorepo" below.
3. **Let `NativeApp.mount` take the `UIManager`**, or a function that wraps
   it. `mountEffect` reads `global.nativeFabricUIManager` on line 122. One
   option and one line. It would remove `src/additions/Mount.ts`.
4. **Pass the children when cloning a node**, in place of one `appendChild`
   call per child. See the measurement under "What ng-native's engine does".
5. **Cancel a press when a scroll view above it starts to scroll under a
   finger.** About ten lines in `listen`. See the same section.
6. **`pressIn`, `pressOut` and a pressed state**, or a way for a view kind
   to see touch events. This is a design question for them, so it comes
   last. It would remove `Touch.ts` and most of `Pressable.ts`.

## Additions on top

All in `src/additions/`. None changes their package.

| File | Lines | What it is | Does it belong upstream |
|---|---|---|---|
| `Touch.ts` | 190 | `pressIn`, `pressOut`, the pressed look. It wraps `UIManager.registerEventHandler`, looks at each touch, and passes every event on to their handler unchanged. | The behaviour could, as item 6 above. The wrapping is a workaround and should go when they have their own. |
| `Pressable.ts` | 42 | A `pressable` view kind made with `Native.defineView`, with `.pressedStyle()` and the two events typed. | Could be a `kit` component later. |
| `Screens.ts` | 65 | react-native-screens' stack, screen, title bar and safe area view, each a `Native.defineView` call. | No. It belongs to an app or to a package for react-native-screens. A safe area view of their own would be a `kit` module. |
| `Mount.ts` | 54 | Their `NativeApp.mountEffect` with the wrapped `UIManager`. It takes the phone's parts as arguments, so the tests run the same code as the phone. | It goes away with item 3. |
| `Phone.ts`, `device/` | 196 | Haptics as a Command over `expo-haptics`. Not changed from `main`. | Their `kit` is the place for it. It is empty today. |

Three limits of the additions:

- The pressed look takes `opacity` only. Their host turns a colour into a
  number when it is set (`src/NativeHost.ts:176`). `Touch.ts` puts the old
  value back through the same call, and a number put back would be read as
  a colour again. So colours are left out by type.
- One finger at a time. A second finger is ignored while one is down.
- A builder made with `Native.defineView` is not on `h`. It is written
  `pressable(h)` and `Screens.stack(h)`, where a built-in is `h.view`. The
  function exists only to give the builder the Message type of the view it
  is used in.

## What ng-native's engine does that their host does not

"Needed" means Snake needed it. "Noticed" means it was seen while reading
and Snake does not depend on it.

| What | In ng-native | In their host | What it would take | Snake |
|---|---|---|---|---|
| A responder system: one view holds the touch, others can ask for it, and the phone is told | `engine.ts:16769-17131`: `setResponder`, a pass down and a pass up to choose the holder, `grant`, `release`, and `setIsJSResponder` to the phone (17094-17100) | One module variable, `pressed` (`src/NativeHost.ts:385`). `setIsJSResponder` is not in their `UIManager` interface (32-59). | A choice of holder per touch, and the call to the phone. Without the call a view cannot keep a scroll view from taking a drag. | Needed in part: `pressIn` and `pressOut` came from grant and release. Built in `Touch.ts` without a responder. |
| Touch events reach listeners | `setEventListener(node, 'topTouchMove', ...)` and the like | `topTouchStart`, `topTouchEnd` and `topTouchCancel` stop in the host (`src/NativeHost.ts:397-423`). `topTouchMove` goes to the view touched only. | Let them fall through to handlers or to a view kind's `events` hook after the press logic | Needed. This is why `Touch.ts` wraps the handler. |
| Events travel up the tree | `engine.ts:442-500`: a list of events that stay on their view, and everything else goes up to the parents | Only `press` goes up (`src/NativeHost.ts:399-402`). Every other event goes to the view it happened on (425-429). | A walk up the mirror tree for touch events | Needed for one case: a finger on the digit inside a key. Built in `Touch.ts`. |
| A scroll under the finger cancels the press | `engine.ts:430-440, 17440-17471`. A scroll the program made itself (`responderIgnoreScroll`) does not cancel. | Nothing. A press ends only on `topTouchCancel` (406-409). ng-native does not wait for one: it cancels from the scroll events. Whether a phone sends `topTouchCancel` when a list starts to scroll was not checked. | In `listen`: on `topScrollBeginDrag`, or `topScroll` not marked `responderIgnoreScroll`, from a view above `pressed`, clear `pressed` | Noticed. Shown on the fake in `additions.test.ts`. |
| A pressed state on the view that holds the touch | `engine.ts:772, 7769`: `:active` on the responder and the views above it | Nothing | A prop or style applied while pressed, with a commit | Needed for the key dim. Built in `Touch.ts`. |
| Children passed in one call when a view is copied | `engine.ts:17533-17536`: `cloneNodeWithNewChildren(node, children)`. React Native takes the list: `UIManagerBinding.cpp:326-348`. | `src/NativeHost.ts:221-237`: the copy starts empty, then one `appendChild` call for each child | Build the child list and pass it as the second argument | Noticed and measured: 54 `appendChild` calls for one tick in the app, against 0. See the table below. On a phone each is a call from JavaScript into native code. What that costs was not measured. |
| An error in an event handler cannot reach native code | `engine.ts:17196-17246`: every step is caught, with a note that an uncaught error there crashed the app | The handler given to `registerEventHandler` (`src/NativeHost.ts:395-439`) has no `try`. We did not trace whether Effect UI's dispatch can throw into it. | A `try` around the handler body | Noticed |
| Every Fabric method read once | `fabric.ts`: a list of every method, each read and bound once | Five of eleven read once (`src/NativeHost.ts:159-163`) | See item 1 under "What could be offered upstream" | Noticed |
| Text | `engine.ts:1362-1376, 5954-5968`: paragraph, nested text, raw text | The same three, under React Native's older names: `src/internal/kinds.ts:40-44`, `src/NativeHost.ts:135` | Nothing | Snake needed nothing more than both give |
| Several surfaces share one event handler | `event-dispatcher.ts` | Also handled: one handler per `UIManager`, and each node carries its own host (`src/NativeHost.ts:376-396`). The one `pressed` variable is shared by all surfaces. | Nothing for one finger | Noticed. No gap for Snake. |

### One tick, measured on both hosts

Each host on its own fake Fabric, in Node 22 on the same machine in the same
hour. Five runs of 300 ticks each. The counts are exact. The times are not a
phone's.

| Per tick | Our host on ng-native (`main`) | Their host (this branch) |
|---|---|---|
| Native views given new props | 2 | 2 |
| Native views made | 0 | 0 |
| Commits to the phone | 1 | 1 |
| Ancestor views copied | 11 in the app, 8 with the game alone | 10 in the app, 7 with the game alone |
| `appendChild` calls | 0 | 54 in the app, 50 with the game alone |
| Runs of a view function | game 1, one row 1, digits 0, keypad 0 | the same |
| JavaScript time, mean | 0.62 to 0.82 ms | 0.29 to 0.43 ms |
| JavaScript time, 95 in 100 under | 1.1 to 2.3 ms | 0.44 to 0.69 ms |

Two notes on reading it:

- Our host had one more view of its own at the top of the screen. That is
  the one ancestor fewer on theirs.
- The two branches also use different builds of `@effect/ui` (`c73e7ce` and
  `e0b7cec`, 80 commits apart). So the time difference is not the host
  alone. And a fake `appendChild` costs almost nothing, where a real one
  crosses into native code.

Where: `test/snake.test.ts` ("a tick changes two cells on the phone and
nothing else") and `test/snakeNumbers.test.ts` on this branch. The numbers
for `main` came from the same two tests there, with a counter for
`appendChild` added to its fake in a copy outside the repo.

## What their package does that ours never did

- **It replaces React Native's app registry.** `NativeApp.register`
  installs `RN$AppRegistry` and the few modules the phone calls into, and
  mounts the app once per surface. When the phone stops a surface, the app's
  Scope closes and the screen is cleared. Ours registered one runnable and
  was never stopped. Tested here in `start.test.ts`.
- **It keeps most of React Native out of the bundle.** It imports the few
  React Native files it needs by path and never `react-native` itself. Our `index.ts`
  on `main` imported `react-native`.
- **A Vite pre-bundle for release builds.** `withEffectUi` bundles the entry
  with Vite first, which drops the unused parts of `effect` and
  `@effect/ui`. It ran here: it wrote `main.ios.js` and `main.android.js`
  (778,842 bytes each) under `node_modules/.cache/@effect/ui-native/`, and
  Metro bundled those.

  | Hermes bytecode from `expo export` | iOS | Android |
  |---|---|---|
  | `main` (our host, Metro alone) | 6,409,203 bytes | 6,414,791 bytes |
  | This branch, Metro alone (`prebundle: false`) | 5,711,228 bytes | 5,715,256 bytes |
  | This branch, with the Vite pre-bundle | 2,012,227 bytes | 2,016,412 bytes |

  `expo-haptics` imports the `expo` package, so `expo` is in all three.
  Their README says an app that does not import `expo` saves about 1 MB
  more. We did not try that.
- **Hot reload that keeps state.** In development an edit to a module whose
  exports are all components swaps them in place and keeps the Model. Their
  own `Refresh.test.ts` covers it. Here we checked only that a development
  bundle builds and carries their refresh code (`expo export --dev`: 1,063
  modules). By their rule `src/snake/App.ts` would swap in place, and
  `SnakeGame.ts`, which also exports constants and functions, would reload
  the app. Not run.
- **`Native.defineView`.** One call adds a native view with its name,
  default props, prop setters and event hooks. Five views here use it. It
  took 4 to 12 lines each. ng-native's `registerViewName` took a name and
  default styles only, and our host needed hooks beside it for the screen.
- **Shadow nodes are made at the first commit that holds them**, so props
  set before it cost no call (`src/NativeHost.ts:5-10`).
- **A typed check that the root draws native elements** (`NativeRoot`), and
  typed host operations for Commands: `focus`, `blur`, `scrollTo`,
  `measure`, `command`.
- **Android's Back button** closes the app when nothing handles it.

## A plain app outside their monorepo

Can an app use the package as their README says? Yes, with five things the
README does not say or says for their own example only.

1. **The package is not on npm, and its source `exports` point at
   TypeScript files.** It has to be built and packed (`vendor/README.md`).
   A packed build worked with no change.
2. **`metro.config.ts` with `import.meta.dirname`** is for an app that is an
   ES module. This app is not. A CommonJS `metro.config.js` that calls
   `require('@effect/ui-native/node')` worked on Node 22, as the comment in
   `src/node/NativeMetro.ts:12-16` shows. The package is an ES module, so
   this needs a Node that can `require` one.
3. **The Babel override.** Their README says the example needs it because
   Metro compiles the workspace's TypeScript sources. With the packed build
   and no `declare` class field in our own code, development bundling
   worked without it. With `src/additions/Pressable.ts`, which has one, it
   failed: "The 'declare' modifier is only allowed when the
   'allowDeclareFields' option ... is enabled". With `babel.config.js`
   copied from their example it worked. A release with the Vite pre-bundle
   never shows the problem, because Vite takes the types out itself. So the
   first sign would be a development build that does not start.
4. **`vite` has to be installed** for a release build. It is an optional
   peer dependency, and the pre-bundle imports it
   (`src/node/internal/prebundle.ts:42`). We installed it. We did not try a
   release without it.
5. **The example's config plugin** (`plugins/withWorkspaceSources.cjs`) is
   for their monorepo. We did not use it, and `expo prebuild` ran.

Two smaller things: the entry file needs its own type declarations for the
React Native files it imports by path (`src/react-native-internals.d.ts`),
because theirs are not in the built package. And their test helper
`FakeFabric` is not exported, so we copied it.

## Dependencies

| | `main` | This branch |
|---|---|---|
| `@effect/ui` | vendored build of `c73e7ce` | vendored build of `e0b7cec` |
| `@effect/ui-native` | none | vendored build of `e0b7cec` |
| `@ng-native/fabric` | 0.25.0 | removed |
| `effect` | 4.1.6 | 4.1.6 |
| `expo` | ~58.0.16 | ~58.0.16 |
| `expo-haptics` | ~58.0.8 | ~58.0.8 |
| `react` | 19.3.0 | 19.3.0 |
| `react-native` | 0.88.1 | 0.88.1 |
| `react-native-screens` | ~4.30.0 | ~4.30.0 |
| Development | `@babel/core`, `@types/node`, `@types/react`, `typescript`, `vitest` | the same, and `vite` ^8.3.6 |

`react-native-screens` could not be dropped. Their package has no safe area
view. React Native's own works on iOS only. `react` stays because React
Native asks for it.

## Checks

On this branch, on Linux with Node 22:

- `npm install` from a clean folder: works.
- `npm test`: 36 tests in 5 files pass.
- `npx tsc --noEmit`: passes.
- `CI=1 EXPO_NO_TELEMETRY=1 npx expo export --platform ios --platform android`:
  builds both bundles. The Vite pre-bundle ran. Sizes are in the table
  above.
- `CI=1 npx expo prebuild --clean --no-install`: generates both native
  projects. It prints the same `userInterfaceStyle` note as on `main`.

Each test was seen to fail once. The ported tests passed on the first run on
their host, so we broke the code on purpose instead: 20 small defects, one
at a time, each caught by the tests named for it. Examples: `pressIn` not
sent fails the swipe test; the safe area made a plain view fails the opening
test; a mount that waits for a timer fails the first start-up test. The
13 story tests that the defects did not touch test `update` alone. Neither
they nor `update` changed from `main`.

## Risks

Their host was merged the day this was written. From reading it:

- **Touch is one event.** `press` only, one finger, one module variable for
  the whole app. No long press, no pressed state, no responder, no
  `setIsJSResponder`. Anything with a gesture needs work like our `Touch.ts`.
- **A press may fire after a scroll.** The code does not cancel one itself.
  Whether a phone always sends the cancel was not checked.
- **Their example's README covers Android only.** Its commands build and
  start an Android app. Nothing in the package says it was run on iOS.
- **`kit` is empty.** The file says so. No switch, image, safe area,
  keyboard or haptics yet.
- **Only four elements are typed**: `view`, `text`, `scroll`, `input`.
  There is no image. Accessibility props, `testID`, `hitSlop`, transforms
  and shadows have no types, and go through `.prop()` unchecked.
- **A colour is converted by the prop's name.** A prop whose name ends in
  `color` goes through `processColor`. A colour inside another prop is not
  converted unless a view kind does it.
- **`setSurfaceProps` does nothing** (`src/NativeApp.ts:234`). New props
  from the phone for a running surface are dropped.
- **A handler that is not `press` sets a prop named for it on the native
  view**, such as `onPressIn: true` for our `pressIn`
  (`src/NativeHost.ts:313-319`). React Native ignores props it does not
  know. We rely on that.
- **A rejected text edit is put back with `setTimeout`**
  (`src/NativeHost.ts:432-438`), so it waits for timers.
- **The tests are four files** on a fake Fabric. Touch is tested for
  `press` only. Nothing in the repository runs on a device or a simulator.
- **The API is marked experimental** on every export, and the package
  version is `0.0.0`. Our additions use `NativeNode` fields and
  `NativeHost.make`. A change to either breaks them, and the tests here
  would show it.

## Not verified

- Any run on a phone or a simulator, on either platform, on either host.
- Any build with Xcode or Gradle.
- That `expo-haptics` works when React Native's own start-up is replaced by
  `NativeApp.register`.
- That react-native-screens' views behave under their host as they did
  under ours. The fake records the same view names and props.
- Fast Refresh.
- What 54 `appendChild` calls a tick cost on a phone.
- Whether the first screen on a real first launch needs timers. In Node it
  does not.

## Carrying patches

Today there is nothing to apply. The build is the six commands in
`vendor/README.md`: check out the commit, install two packages' worth of
the monorepo, build them, pack each, rename the tarballs. A patch would be
applied with `git apply` between the checkout and the install, and the
patch files would live in `patches/`.

What a tool for this would have to handle here:

- **The package is not on npm.** There is no published version to diff
  against. The base is a git commit of a monorepo.
- **The patch is to source, not to the installed files.** The installed
  package is built JavaScript in `dist/`. A patch to `src/NativeHost.ts`
  means nothing to `node_modules` until the package is built again. So the
  tool has to run their build (pnpm, TypeScript, Babel), or the patch has to
  be made against `dist/` and remade on every new commit.
- **Two packages come from one commit.** `@effect/ui` and
  `@effect/ui-native` must be built together and must match.
- **Every build is version `0.0.0`.** npm kept the old tarball from its
  cache when the file name did not change, and said nothing. The tool needs
  a name or a version that changes with the commit and with the set of
  patches.
- **Moving to a new commit.** The tool should say which patches no longer
  apply, and which are no longer needed because upstream took them.
- **The copied test helper** (`test/vendor/effect-ui-FakeFabric.ts`) comes
  from the same commit and has to move with it.
- **It should be one command, and repeatable**: the same commit and patches
  give the same tarball. `pnpm pack` already writes fixed dates into the
  tarball, which helps.
