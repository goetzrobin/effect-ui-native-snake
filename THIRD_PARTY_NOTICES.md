# Third-party notices

This repository carries code from one other project, Effect UI, under the MIT
licence. The repository's own code has no licence yet.

## Effect UI

Source: https://github.com/Effect-TS/ui at commit `e0b7cec`.

What is carried:

- `src/snake/constants.ts` and the four files in `src/snake/domain/`,
  copied from `examples/snake/src`. Each has a comment on top that says so.
  Under that comment the file is the original. They were copied at commit
  `c73e7ce`, which the comments name, and are the same at `e0b7cec`.
- `src/snake/SnakeGame.ts` is new code, but its Model, its three shared
  Messages and the clock part of `update` follow `examples/snake/src/SnakeGame.ts`
  and `examples/snake-tui/src/SnakeGame.ts`.
- `test/snakeStory.test.ts` follows `examples/snake/src/SnakeGame.story.test.ts`.
- `test/vendor/effect-ui-FakeFabric.ts`, copied from
  `packages/ui-native/test/utils/FakeFabric.ts`. It has a comment on top
  that says so. Under that comment the file is the original.
- `babel.config.js` follows `examples/native/babel.config.cjs`.
- `vendor/effect-ui-0.0.0-e0b7cec.tgz` and
  `vendor/effect-ui-native-0.0.0-e0b7cec.tgz`, builds of the `@effect/ui` and
  `@effect/ui-native` packages.

```
MIT License

Copyright (c) 2023 Effectful Technologies Inc

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
