package com.ehtesham

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * Gets the prayer alarms, and what they do not outlive or must follow: a restart of the phone, an
 * update of the app, a change of the clock, and the user allowing exact alarms.
 */
class PrayerAlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      PrayerAlarms.ACTION_FIRE -> PrayerAlarms.fire(context)
      PrayerAlarms.ACTION_TEST -> PrayerAlarms.show(
        context,
        PrayerAlarms.Item(
          0,
          intent.getStringExtra(PrayerAlarms.EXTRA_SOUND) ?: "notify",
          intent.getStringExtra(PrayerAlarms.EXTRA_TITLE) ?: "",
          intent.getStringExtra(PrayerAlarms.EXTRA_TEXT) ?: "",
        ),
      )
      else -> PrayerAlarms.schedule(context)
    }
  }
}
