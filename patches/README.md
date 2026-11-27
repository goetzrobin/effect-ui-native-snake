# Patches to Effect UI

There are none. Snake runs on `@effect/ui-native` at commit `e0b7cec` as it
is. Everything Snake needed that the package lacks is in `src/additions/`.

If a patch is needed later, it goes here:

- One file per concern, `NN-short-name.patch`, made with `git diff` against
  the commit named in `vendor/README.md`.
- A note beside it, `NN-short-name.md`: what it changes, why Snake needs it,
  how it was tested, and whether it looks acceptable upstream.
- It is applied in Effect UI's checkout before the build, at the marked line
  in `vendor/README.md`: `git apply ../patches/NN-short-name.patch`.

`docs/OFFICIAL_UI_NATIVE.md` lists what could be offered upstream.
