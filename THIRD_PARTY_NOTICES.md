# Third-party notices

This repository carries code from two other projects. Both are under the MIT
licence. The repository's own code has no licence yet.

## Effect UI

Source: https://github.com/Effect-TS/ui at commit `c73e7ce`.

What is carried:

- `src/snake/constants.ts` and the four files in `src/snake/domain/`,
  copied from `examples/snake/src`. Each has a comment on top that says so.
  Under that comment the file is the original.
- `src/snake/SnakeGame.ts` is new code, but its Model, its three shared
  Messages and the clock part of `update` follow `examples/snake/src/SnakeGame.ts`
  and `examples/snake-tui/src/SnakeGame.ts`.
- `test/snakeStory.test.ts` follows `examples/snake/src/SnakeGame.story.test.ts`.
- `vendor/effect-ui-0.0.0.tgz`, a build of the `@effect/ui` package.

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

## ng-native

Source: https://github.com/ng-native/ng-native at commit `b048228`.

What is carried:

- `test/vendor/ng-native-fake.ts`, copied from
  `packages/testing/src/test-utils.ts`. It has a comment on top that says
  so. Under that comment the file is the original.

The engine itself, `@ng-native/fabric`, is not copied. npm installs it.

```
MIT License

Copyright (c) 2026 Ashley Hunter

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
