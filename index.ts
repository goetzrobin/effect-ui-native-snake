// The app's start-up. React Native calls `main` with a screen to draw on,
// and the Effect UI program in ./src/snake draws it. React draws nothing.
//
// Expo's runtime setup. Nothing else imports it, so it is imported here.
import 'expo'
import * as ExpoHaptics from 'expo-haptics'
import { AppRegistry, Platform, processColor } from 'react-native'
import { getFabricUIManager, registerPlatformComponents } from '@ng-native/fabric'

import { Phone } from './src/effect-ui-native'
import { startSnake } from './src/snake/start'

registerPlatformComponents(Platform.OS)

AppRegistry.registerRunnable('main', ({ rootTag }) => {
  startSnake({
    fabric: getFabricUIManager(),
    rootTag: Number(rootTag),
    processColor: processColor as never,
    dev: false,
    device: Phone.live({ haptics: ExpoHaptics }),
  })
})
