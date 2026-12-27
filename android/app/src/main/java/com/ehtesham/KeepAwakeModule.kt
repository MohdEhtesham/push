package com.ehtesham

import android.view.WindowManager
import com.facebook.react.bridge.LifecycleEventListener
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.UiThreadUtil

/**
 * Keeps the screen on while the Quran is open, or everywhere while the app is in stream
 * mode, so that a reading or a live stream does not go dark when the phone's screen timeout
 * runs out. JS says when (src/islamic/keepAwake.ts); the flag is set again whenever the app
 * comes back to the front, as a new window would not have it.
 *
 * It also dims the phone's own screen while the app streams itself: the stream copies the
 * app's window, which the screen's brightness does not touch, so the phone saves battery and
 * heat, and a page left on screen for hours does not mark it.
 */
class KeepAwakeModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext), LifecycleEventListener {

  private var active = false
  private var dim = false

  init {
    reactContext.addLifecycleEventListener(this)
  }

  override fun getName() = "KeepAwake"

  @ReactMethod
  fun setActive(on: Boolean) {
    active = on
    apply()
  }

  /** Dims this app's screen (true), or gives it back the phone's own brightness (false). */
  @ReactMethod
  fun setDim(on: Boolean) {
    dim = on
    apply()
  }

  private fun apply() {
    val activity = reactContext.currentActivity ?: return
    val on = active
    val dark = dim
    UiThreadUtil.runOnUiThread {
      val window = activity.window
      if (on) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
      else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
      val brightness =
        if (dark) DIM_BRIGHTNESS else WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE
      if (window.attributes.screenBrightness != brightness) {
        window.attributes = window.attributes.apply { screenBrightness = brightness }
      }
    }
  }

  override fun onHostResume() = apply()

  override fun onHostPause() {}

  override fun onHostDestroy() {}

  override fun invalidate() {
    reactContext.removeLifecycleEventListener(this)
    super.invalidate()
  }

  private companion object {
    // Low, but still enough to see the screen is on.
    const val DIM_BRIGHTNESS = 0.03f
  }
}
