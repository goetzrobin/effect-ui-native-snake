// The app's start-up. `NativeApp.register` takes the place of React Native's
// own app registry: the phone calls it with a screen to draw on, and the
// Effect UI program in ./src/snake draws it. React draws nothing.
import * as NativeApp from '@effect/ui-native/NativeApp'
import { Layer } from 'effect'
import * as ExpoHaptics from 'expo-haptics'
import processColor from 'react-native/Libraries/StyleSheet/processColor'
import Platform from 'react-native/Libraries/Utilities/Platform'

import { Phone, Screens } from './src/additions/index'
import { snakeOn } from './src/snake/start'

declare const nativeFabricUIManager: Parameters<typeof snakeOn>[0]['ui']

Screens.loadScreensModule()

NativeApp.register(
  Layer.unwrap(
    NativeApp.Surface.useSync(surface =>
      snakeOn(
        { ui: nativeFabricUIManager, rootTag: surface.rootTag, os: Platform.OS, processColor },
        { device: Phone.live({ haptics: ExpoHaptics }) },
      ),
    ),
  ),
)
