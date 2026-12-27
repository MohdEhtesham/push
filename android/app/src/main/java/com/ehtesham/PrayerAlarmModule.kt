package com.ehtesham

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.app.NotificationManagerCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/** Prayer reminders for JS (src/islamic/reminders.ts); PrayerAlarms does the work. */
class PrayerAlarmModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName() = "PrayerAlarms"

  @ReactMethod
  fun set(json: String) {
    try {
      PrayerAlarms.save(reactContext, json)
    } catch (_: Exception) {
      // A list that cannot be read or kept: the one before stays.
    }
  }

  @ReactMethod
  fun status(promise: Promise) {
    promise.resolve(
      Arguments.createMap().apply {
        putBoolean("exact", PrayerAlarms.exactAllowed(reactContext))
        putBoolean("notifications", NotificationManagerCompat.from(reactContext).areNotificationsEnabled())
        putBoolean("playing", AzanService.playing)
      },
    )
  }

  @ReactMethod
  fun setQuiet(on: Boolean) {
    PrayerAlarms.quiet = on
  }

  @ReactMethod
  fun play(sound: String, title: String, text: String) =
    PrayerAlarms.show(reactContext, PrayerAlarms.Item(0, sound, title, text))

  @ReactMethod
  fun test(secs: Int, sound: String, title: String, text: String) =
    PrayerAlarms.test(reactContext, secs, PrayerAlarms.Item(0, sound, title, text))

  @ReactMethod
  fun stop() = AzanService.stop(reactContext)

  /** "Alarms & reminders" for this app. */
  @ReactMethod
  fun openExactSettings() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      open(Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, appUri()))
    }
  }

  @ReactMethod
  fun openNotificationSettings() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      open(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, reactContext.packageName))
    } else {
      openAppSettings()
    }
  }

  /** The app's own page in the phone's settings (battery, auto launch). */
  @ReactMethod
  fun openAppSettings() = open(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, appUri()))

  private fun appUri() = Uri.fromParts("package", reactContext.packageName, null)

  private fun open(intent: Intent) {
    try {
      reactContext.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    } catch (_: Exception) {
      if (intent.action != Settings.ACTION_APPLICATION_DETAILS_SETTINGS) openAppSettings()
    }
  }
}
