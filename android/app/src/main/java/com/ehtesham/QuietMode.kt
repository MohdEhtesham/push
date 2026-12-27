package com.ehtesham

import android.app.NotificationManager
import android.content.Context
import android.os.Build

/**
 * Do Not Disturb while the screen is live, so that no notification, call or pop-up comes on the
 * screen and so into the live; media keeps playing (its sound is the live's). What was set
 * before is put back afterwards. Needs the user's one-time "Do Not Disturb access" for the app.
 *
 * What was set before is also written down on the phone: should the app be closed by force or
 * crash in the middle of a live, it is put back when the app next starts (restore()).
 *
 * On Android 15 and newer the change is the app's own mode, which Android keeps apart from the
 * user's own Do Not Disturb; before, it is the phone's setting, put back by off().
 */
object QuietMode {
  private var saved: Pair<Int, NotificationManager.Policy?>? = null

  fun allowed(context: Context): Boolean =
    context.getSystemService(NotificationManager::class.java).isNotificationPolicyAccessGranted

  /** Turns it on; false without the user's permission. */
  fun on(context: Context): Boolean {
    val nm = context.getSystemService(NotificationManager::class.java)
    if (!nm.isNotificationPolicyAccessGranted) return false
    return try {
      if (saved == null) {
        val before = nm.currentInterruptionFilter to nm.notificationPolicy
        saved = before
        write(context, before)
      }
      val effects =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
          NotificationManager.Policy.SUPPRESSED_EFFECT_PEEK or
            NotificationManager.Policy.SUPPRESSED_EFFECT_STATUS_BAR or
            NotificationManager.Policy.SUPPRESSED_EFFECT_BADGE or
            NotificationManager.Policy.SUPPRESSED_EFFECT_AMBIENT or
            NotificationManager.Policy.SUPPRESSED_EFFECT_FULL_SCREEN_INTENT or
            NotificationManager.Policy.SUPPRESSED_EFFECT_LIGHTS or
            NotificationManager.Policy.SUPPRESSED_EFFECT_NOTIFICATION_LIST
        } else {
          @Suppress("DEPRECATION")
          NotificationManager.Policy.SUPPRESSED_EFFECT_SCREEN_ON or
            NotificationManager.Policy.SUPPRESSED_EFFECT_SCREEN_OFF
        }
      // Only media (and alarms) get through: no notifications, messages or calls.
      val allowed =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
          NotificationManager.Policy.PRIORITY_CATEGORY_MEDIA or
            NotificationManager.Policy.PRIORITY_CATEGORY_ALARMS
        } else {
          NotificationManager.Policy.PRIORITY_CATEGORY_ALARMS
        }
      nm.notificationPolicy = NotificationManager.Policy(allowed, 0, 0, effects)
      nm.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_PRIORITY)
      true
    } catch (_: Exception) {
      false
    }
  }

  /** Puts back what was set before on(). */
  fun off(context: Context) {
    val (filter, policy) = saved ?: return
    saved = null
    prefs(context).edit().clear().apply()
    val nm = context.getSystemService(NotificationManager::class.java)
    try {
      if (policy != null) nm.notificationPolicy = policy
      nm.setInterruptionFilter(
        if (filter == NotificationManager.INTERRUPTION_FILTER_UNKNOWN) NotificationManager.INTERRUPTION_FILTER_ALL else filter,
      )
    } catch (_: Exception) {
    }
  }

  /** When the app starts: ends a Do Not Disturb left on by a live that was cut short. */
  fun restore(context: Context) {
    if (saved != null) return
    saved = read(context) ?: return
    off(context)
  }

  private fun prefs(context: Context) = context.getSharedPreferences("quiet_mode", Context.MODE_PRIVATE)

  private fun write(context: Context, before: Pair<Int, NotificationManager.Policy?>) {
    val (filter, policy) = before
    val edit = prefs(context).edit().clear().putInt("filter", filter)
    if (policy != null) {
      edit.putInt("categories", policy.priorityCategories)
        .putInt("calls", policy.priorityCallSenders)
        .putInt("messages", policy.priorityMessageSenders)
        .putInt("effects", policy.suppressedVisualEffects)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        edit.putInt("conversations", policy.priorityConversationSenders)
      }
    }
    // At once, not later: it is for the case that the app does not get to a "later".
    edit.commit()
  }

  private fun read(context: Context): Pair<Int, NotificationManager.Policy?>? {
    val p = prefs(context)
    if (!p.contains("filter")) return null
    val policy = when {
      !p.contains("categories") -> null
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.R && p.contains("conversations") ->
        NotificationManager.Policy(
          p.getInt("categories", 0),
          p.getInt("calls", 0),
          p.getInt("messages", 0),
          p.getInt("effects", 0),
          p.getInt("conversations", 0),
        )
      else ->
        NotificationManager.Policy(
          p.getInt("categories", 0),
          p.getInt("calls", 0),
          p.getInt("messages", 0),
          p.getInt("effects", 0),
        )
    }
    return p.getInt("filter", NotificationManager.INTERRUPTION_FILTER_ALL) to policy
  }
}
