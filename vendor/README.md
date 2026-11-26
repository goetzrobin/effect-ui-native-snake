# Vendored Effect UI

`effect-ui-0.0.0.tgz` is the `@effect/ui` package, built from source.

It is vendored because Effect UI is in public preview and is not on npm.
`package.json` installs it from this file.

- Source: https://github.com/Effect-TS/ui
- Commit: `c73e7ced5db633031bbdadbd7b71c8b903e9043b` (26 November 2026)
- Licence: MIT, copyright Effectful Technologies Inc. The licence file is
  inside the tarball, and the text is in `THIRD_PARTY_NOTICES.md`.
- Needs `effect` 4.1.4 or newer. This repo uses 4.1.6.
- SHA-256: `db04e11234c8d1f9c1282d8a6e99f623903c780e78d3cf68bd06b2a4ca3ad994`

## How it was made

```
git clone https://github.com/Effect-TS/ui && cd ui && git checkout c73e7ce
pnpm install --frozen-lockfile
pnpm build
cd packages/ui && pnpm pack --pack-destination <this folder>
```

`pnpm pack` applies the package's `publishConfig`, so the tarball's `exports`
point at `dist/*.js`, as a published package would.

## Changes

None. The code in the tarball is what that commit builds. The native host
needed no patch to Effect UI.
