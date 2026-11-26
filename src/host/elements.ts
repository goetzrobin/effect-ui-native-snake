/**
 * Props the two views of a scroll view always carry. ng-native's engine
 * knows the basic tags already (`view`, `text`, `scroll-view`, `image`,
 * `text-input`): `registerPlatformComponents` names their native views.
 * Other features name their own tags with `registerViewName` (see
 * `navigation/views.ts`).
 */

/**
 * A vertical scroll view bounces when its content is shorter than itself, as
 * it does in other apps.
 */
export const SCROLL_VIEW_PROPS: Readonly<Record<string, unknown>> = { alwaysBounceVertical: true }

/**
 * The native scroll view scrolls one content view, so children go inside one,
 * as React Native's own ScrollView does. `collapsable: false` keeps that view
 * from being optimised away.
 */
export const SCROLL_CONTENT_PROPS: Readonly<Record<string, unknown>> = { collapsable: false }
