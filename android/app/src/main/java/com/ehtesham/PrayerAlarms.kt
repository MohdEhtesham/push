package com.ehtesham

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.media.AudioManager
import android.os.Build
import androidx.core.app.NotificationCompat
import java.io.File
import org.json.JSONObject

/**
 * Prayer reminders. JS works out the coming weeks' times (src/islamic/reminders.ts) and hands
 * over the list; it is kept in a file, and one alarm at a time is set, for the next of them. When
 * it rings, the reminder is shown and the next alarm is set, so they go on with the app closed and
 * without internet; after a restart, an update or a change of the clock PrayerAlarmReceiver sets
 * the alarm again.
 */
object PrayerAlarms {
  /** `sound`: azan, fajr (the Fajr azan), or notify (the phone's own notification sound). */
  data class Item(val at: Long, val sound: String, val title: String, val text: String)

  /** Words for the notifications in the app's language, which need not be the phone's. */
  class Labels(val reminder: String, val azan: String, val quiet: String, val stop: String)

  private class Saved(val items: List<Item>, val labels: Labels)

  const val ACTION_FIRE = "com.ehtesham.PRAYER_ALARM"
  const val ACTION_TEST = "com.ehtesham.PRAYER_ALARM_TEST"
  const val EXTRA_SOUND = "sound"
  const val EXTRA_TITLE = "title"
  const val EXTRA_TEXT = "text"

  const val NOTIFICATION_ID = 7870
  /** Shown with the phone's sound; with the azan (whose sound AzanService plays); and silently. */
  const val CHANNEL_NOTIFY = "prayer_reminder"
  const val CHANNEL_AZAN = "prayer_azan"
  const val CHANNEL_QUIET = "prayer_quiet"

  /** One this late (the phone was off, or Android held the alarm back) is not shown any more. */
  const val LATE_MS = 15 * 60_000L
  /** An alarm may ring a moment before its time. */
  private const val EARLY_MS = 2_000L
  /** A reminder goes away by itself when nobody has. */
  private const val SHOWN_FOR_MS = 60 * 60_000L

  private const val FILE = "prayer_reminders.json"
  private const val PREFS = "prayer_reminders"
  private const val LAST = "last"

  /** The user is live (JS says so, useQuietReminders). */
  @Volatile var quiet = false

  /** Live, by whatever way: nothing may pop up on the screen or sound over the live. */
  private val live get() = quiet || StageService.running || ScreenLiveService.current != null

  private fun file(context: Context) = File(context.filesDir, FILE)

  private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  /** Takes a new list from JS (with the labels) and sets the alarm for it. */
  @Synchronized
  fun save(context: Context, json: String) {
    parse(json) // Never keep one that cannot be read.
    val tmp = File(context.filesDir, "$FILE.tmp")
    tmp.writeText(json)
    if (!tmp.renameTo(file(context))) {
      file(context).delete()
      tmp.renameTo(file(context))
    }
    schedule(context)
  }

  private fun parse(json: String): Saved {
    val all = JSONObject(json)
    val list = all.getJSONArray("items")
    val items = (0 until list.length()).map {
      val o = list.getJSONObject(it)
      Item(o.getLong("at"), o.getString("sound"), o.getString("title"), o.getString("text"))
    }
    val l = all.getJSONObject("labels")
    return Saved(
      items,
      Labels(l.getString("reminder"), l.getString("azan"), l.getString("quiet"), l.getString("stop")),
    )
  }

  private fun load(context: Context): Saved =
    try {
      parse(file(context).readText())
    } catch (_: Exception) {
      Saved(emptyList(), Labels("Prayer reminders", "Azan", "Prayer reminders (silent)", "Stop"))
    }

  fun labels(context: Context): Labels = load(context).labels

  /** The reminder to show now: the newest that is due, not shown before, and not too late. */
  fun due(items: List<Item>, last: Long, now: Long): Item? =
    items.filter { it.at > last && it.at <= now + EARLY_MS && now - it.at <= LATE_MS }.maxByOrNull { it.at }

  /** The next to set the alarm for: also one just missed, which then rings at once. */
  fun next(items: List<Item>, last: Long, now: Long): Item? =
    items.filter { it.at > last && now - it.at <= LATE_MS }.minByOrNull { it.at }

  /** Sets the alarm for the next reminder, or none when there is none to come. */
  @Synchronized
  fun schedule(context: Context, now: Long = System.currentTimeMillis()) {
    // After the clock was put back, what was shown "later" must not hold the next ones up.
    val last = prefs(context).getLong(LAST, 0)
    if (last > now + EARLY_MS) prefs(context).edit().putLong(LAST, now).apply()
    val item = next(load(context).items, minOf(last, now + EARLY_MS), now)
    val alarms = context.getSystemService(AlarmManager::class.java)
    val intent = alarmIntent(context, ACTION_FIRE)
    if (item == null) alarms.cancel(intent) else ring(context, alarms, item.at, intent)
  }

  private fun alarmIntent(context: Context, action: String, item: Item? = null): PendingIntent =
    PendingIntent.getBroadcast(
      context,
      0,
      Intent(context, PrayerAlarmReceiver::class.java).setAction(action).apply {
        if (item != null) {
          putExtra(EXTRA_SOUND, item.sound)
          putExtra(EXTRA_TITLE, item.title)
          putExtra(EXTRA_TEXT, item.text)
        }
      },
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )

  /** Whether Android lets the app ring to the minute (its "Alarms & reminders" setting). */
  fun exactAllowed(context: Context): Boolean =
    Build.VERSION.SDK_INT < Build.VERSION_CODES.S ||
      context.getSystemService(AlarmManager::class.java).canScheduleExactAlarms()

  private fun ring(context: Context, alarms: AlarmManager, at: Long, intent: PendingIntent) {
    try {
      if (exactAllowed(context)) {
        alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, intent)
        return
      }
    } catch (_: SecurityException) {
      // Taken back just now: as without it.
    }
    alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, intent)
  }

  /** The alarm rang: shows what is due, and sets the next. */
  @Synchronized
  fun fire(context: Context, now: Long = System.currentTimeMillis()) {
    val item = due(load(context).items, prefs(context).getLong(LAST, 0), now)
    if (item != null) {
      prefs(context).edit().putLong(LAST, item.at).apply()
      show(context, item)
    }
    schedule(context, now)
  }

  /** A try-out after some seconds, by the same way as a real one. */
  fun test(context: Context, secs: Int, item: Item) {
    ring(
      context,
      context.getSystemService(AlarmManager::class.java),
      System.currentTimeMillis() + secs * 1000L,
      alarmIntent(context, ACTION_TEST, item),
    )
  }

  /** Shows a reminder, with the azan or the phone's sound, or silently during a live. */
  fun show(context: Context, item: Item) {
    if (live) {
      notify(context, item, CHANNEL_QUIET)
      return
    }
    if (item.sound != "notify" && soundsNow(context) && AzanService.start(context, item)) return
    notify(context, item, CHANNEL_NOTIFY)
  }

  /**
   * Whether an azan may sound now. On silent, on vibrate and in Do Not Disturb the reminder comes
   * as any notification does then; and without notifications there would be nothing to stop it with.
   */
  private fun soundsNow(context: Context): Boolean {
    val manager = context.getSystemService(NotificationManager::class.java)
    val filter = manager.currentInterruptionFilter
    return manager.areNotificationsEnabled() &&
      (filter == NotificationManager.INTERRUPTION_FILTER_ALL || filter == NotificationManager.INTERRUPTION_FILTER_UNKNOWN) &&
      context.getSystemService(AudioManager::class.java).ringerMode == AudioManager.RINGER_MODE_NORMAL
  }

  fun notify(context: Context, item: Item, channel: String) {
    try {
      context.getSystemService(NotificationManager::class.java)
        .notify(NOTIFICATION_ID, builder(context, item, channel).setTimeoutAfter(SHOWN_FOR_MS).build())
    } catch (_: SecurityException) {
      // Notifications are not allowed: the settings card says so.
    }
  }

  fun builder(context: Context, item: Item, channel: String): NotificationCompat.Builder {
    channels(context)
    val open = PendingIntent.getActivity(
      context,
      0,
      Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_NEW_TASK),
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )
    val low = channel == CHANNEL_QUIET
    return NotificationCompat.Builder(context, channel)
      .setSmallIcon(R.drawable.ic_launcher_monochrome)
      .setContentTitle(item.title)
      .setContentText(item.text)
      .setContentIntent(open)
      .setAutoCancel(true)
      .setCategory(NotificationCompat.CATEGORY_REMINDER)
      .setPriority(if (low) NotificationCompat.PRIORITY_LOW else NotificationCompat.PRIORITY_HIGH)
      .setSilent(low)
  }

  private fun channels(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val high = NotificationManager.IMPORTANCE_HIGH
    val names = labels(context)
    context.getSystemService(NotificationManager::class.java).createNotificationChannels(
      listOf(
        NotificationChannel(CHANNEL_NOTIFY, names.reminder, high),
        // AzanService plays the azan itself.
        NotificationChannel(CHANNEL_AZAN, names.azan, high).apply { setSound(null, null) },
        NotificationChannel(CHANNEL_QUIET, names.quiet, NotificationManager.IMPORTANCE_LOW),
      ),
    )
  }
}
