package com.ehtesham

import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat

/**
 * Plays the azan at a prayer's time, with a notification that stops it (its button, or swiping it
 * away). It sounds as the phone's notifications do: at their volume, and not at all when the phone
 * is on silent or vibrate, during a call, or in Do Not Disturb. Other apps' music waits meanwhile.
 * The recordings are in assets/azan; AboutScreen credits them.
 */
class AzanService : Service() {
  private var player: MediaPlayer? = null
  private var focus: AudioFocusRequest? = null
  private var item: PrayerAlarms.Item? = null

  private val audio get() = getSystemService(AudioManager::class.java)

  private val attributes = AudioAttributes.Builder()
    .setUsage(AudioAttributes.USAGE_NOTIFICATION)
    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
    .build()

  private val onFocus = AudioManager.OnAudioFocusChangeListener { change ->
    // A call, or another app's sound: the azan does not come back in the middle.
    if (change == AudioManager.AUDIOFOCUS_LOSS || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) finish()
  }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent == null || intent.action == ACTION_STOP) {
      dismissed()
      return START_NOT_STICKY
    }
    val next = PrayerAlarms.Item(
      0,
      intent.getStringExtra(PrayerAlarms.EXTRA_SOUND) ?: "azan",
      intent.getStringExtra(PrayerAlarms.EXTRA_TITLE) ?: "",
      intent.getStringExtra(PrayerAlarms.EXTRA_TEXT) ?: "",
    )
    release()
    item = next
    val stop = PendingIntent.getService(
      this,
      0,
      Intent(this, AzanService::class.java).setAction(ACTION_STOP),
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )
    val notification = PrayerAlarms.builder(this, next, PrayerAlarms.CHANNEL_AZAN)
      .addAction(0, PrayerAlarms.labels(this).stop, stop)
      .setDeleteIntent(stop)
      .setAutoCancel(false)
      .build()
    try {
      ServiceCompat.startForeground(
        this,
        PrayerAlarms.NOTIFICATION_ID,
        notification,
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK else 0,
      )
    } catch (_: Exception) {
      // Android refused: the reminder still comes, with the phone's own sound.
      stopSelf()
      PrayerAlarms.notify(this, next, PrayerAlarms.CHANNEL_NOTIFY)
      return START_NOT_STICKY
    }
    play(next.sound)
    return START_NOT_STICKY
  }

  private fun play(sound: String) {
    // During a call no other sound is let in.
    if (!takeFocus()) {
      finish(PrayerAlarms.CHANNEL_NOTIFY)
      return
    }
    try {
      player = MediaPlayer().apply {
        setAudioAttributes(attributes)
        assets.openFd(if (sound == "fajr") "azan/fajr.m4a" else "azan/azan.m4a").use {
          setDataSource(it.fileDescriptor, it.startOffset, it.length)
        }
        setWakeMode(this@AzanService, PowerManager.PARTIAL_WAKE_LOCK)
        setOnCompletionListener { finish() }
        setOnErrorListener { _, _, _ ->
          finish()
          true
        }
        prepare()
        start()
      }
      playing = true
    } catch (_: Exception) {
      finish(PrayerAlarms.CHANNEL_NOTIFY)
    }
  }

  private fun takeFocus(): Boolean {
    val gain = AudioManager.AUDIOFOCUS_GAIN_TRANSIENT
    val answer = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val request = AudioFocusRequest.Builder(gain)
        .setAudioAttributes(attributes)
        .setOnAudioFocusChangeListener(onFocus)
        .build()
      focus = request
      audio.requestAudioFocus(request)
    } else {
      @Suppress("DEPRECATION")
      audio.requestAudioFocus(onFocus, AudioManager.STREAM_NOTIFICATION, gain)
    }
    return answer == AudioManager.AUDIOFOCUS_REQUEST_GRANTED
  }

  private fun release() {
    playing = false
    player?.release()
    player = null
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      focus?.let { audio.abandonAudioFocusRequest(it) }
      focus = null
    } else {
      @Suppress("DEPRECATION")
      audio.abandonAudioFocus(onFocus)
    }
  }

  /** The azan is over, or could not sound: its notification stays, without the Stop button. */
  private fun finish(channel: String = PrayerAlarms.CHANNEL_QUIET) {
    release()
    ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_DETACH)
    item?.let { PrayerAlarms.notify(this, it, channel) }
    item = null
    stopSelf()
  }

  /** The user stopped it: the notification goes too. */
  private fun dismissed() {
    item = null
    release()
    ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
    stopSelf()
  }

  override fun onDestroy() {
    release()
    super.onDestroy()
  }

  companion object {
    private const val ACTION_STOP = "com.ehtesham.AZAN_STOP"

    @Volatile var playing = false
      private set

    /** Starts the azan; false when Android does not let the app (it was not an exact alarm). */
    fun start(context: Context, item: PrayerAlarms.Item): Boolean =
      try {
        ContextCompat.startForegroundService(
          context,
          Intent(context, AzanService::class.java)
            .putExtra(PrayerAlarms.EXTRA_SOUND, item.sound)
            .putExtra(PrayerAlarms.EXTRA_TITLE, item.title)
            .putExtra(PrayerAlarms.EXTRA_TEXT, item.text),
        )
        true
      } catch (_: Exception) {
        false
      }

    fun stop(context: Context) {
      context.stopService(Intent(context, AzanService::class.java))
    }
  }
}
