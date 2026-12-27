package com.ehtesham

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class VoicePackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext) =
    listOf(VoiceModule(reactContext), StoryVideoModule(reactContext))

  override fun createViewManagers(reactContext: ReactApplicationContext) =
    emptyList<ViewManager<*, *>>()
}
