package com.ehtesham

import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/** Starts and stops StageService for the live recitation screen (src/islamic/keepAwake.ts). */
class StageServiceModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName() = "StageService"

  /** The notification's title and text, in the app's language. */
  @ReactMethod
  fun start(title: String, text: String) {
    try {
      StageService.start(reactContext, title, text)
    } catch (_: Exception) {
      // Android refused (the app was not in front): the screen still works, only less guarded.
    }
  }

  @ReactMethod
  fun stop() {
    StageService.stop(reactContext)
  }

  override fun invalidate() {
    StageService.stop(reactContext)
    super.invalidate()
  }
}
