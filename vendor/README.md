# Vendored Effect UI

Two packages of Effect UI, built from source:

| File | Package | SHA-256 |
|---|---|---|
| `effect-ui-0.0.0-e0b7cec.tgz` | `@effect/ui` | `5104828440f65eb0434e987d46f68d32adaa1db2af550deee34178b6aff1a216` |
| `effect-ui-native-0.0.0-e0b7cec.tgz` | `@effect/ui-native` | `403775d706e3de748d04afa6d58f690c0203cd0d46d45323262071ea6c2baca0` |

They are vendored because Effect UI is in public preview and is not on npm.
`package.json` installs both from these files.

- Source: https://github.com/Effect-TS/ui
- Commit: `e0b7cec0361778602e4b9f30cf7dd57f892f0105` (27 November 2026),
  "Let modules define native views with Native.defineView (#494)".
- Licence: MIT, copyright Effectful Technologies Inc. The licence file is
  inside each tarball, and the text is in `THIRD_PARTY_NOTICES.md`.
- Both need `effect` 4.1.4 or newer (`"effect": "^4.1.4"` as a peer
  dependency). Effect UI itself is developed against 4.1.6, and this repo
  uses 4.1.6.
- `@effect/ui-native` also asks for `react-native` 0.88.0 or newer and, for
  release builds, `vite` 8 (an optional peer dependency).

## How they were made

With Node 22 and pnpm 11.20.0 (the version Effect UI's `package.json` names):

```
git clone https://github.com/Effect-TS/ui && cd ui && git checkout e0b7cec
# Patches from ../patches would be applied here. There are none.
pnpm install --frozen-lockfile --filter @effect/ui --filter "@effect/ui-native..."
pnpm --filter @effect/ui --filter @effect/ui-native build
(cd packages/ui && pnpm pack --pack-destination <this folder>)
(cd packages/ui-native && pnpm pack --pack-destination <this folder>)
```

Then each tarball was renamed to carry the commit: `effect-ui-0.0.0.tgz` to
`effect-ui-0.0.0-e0b7cec.tgz`, and the same for the native one.

`pnpm pack` applies each package's `publishConfig`, so the tarballs'
`exports` and `imports` point at `dist/*.js`, as a published package would.
It also turns `@effect/ui-native`'s peer dependency on `@effect/ui` from
`workspace:^` into `^0.0.0`.

The install with the two filters is enough to build both packages. It does
not install the rest of Effect UI's monorepo.

## Why the commit is in the file name

Every build of Effect UI has version `0.0.0`. With the same file name as the
last build, `npm install` kept the old package: `package-lock.json` still
held the old file's checksum, and npm took the old file from its cache. It
printed nothing about it. A file name that changes with the commit makes npm
install the new file.

## Changes

None. The code in the tarballs is what that commit builds. See
`docs/OFFICIAL_UI_NATIVE.md` for what Snake adds on top in its own code.
