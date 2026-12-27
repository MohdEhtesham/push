package com.ehtesham

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat

/**
 * The foreground service a screen live needs. Android lets an app copy the screen only while a
 * service of type mediaProjection runs, started after the user agreed in Android's own dialog;
 * the MediaProjection is made here, once the service is in front. Its notification says the
 * screen is going live; Android shows its own screen-sharing sign as well.
 *
 * LiveStreamModule starts it with the user's consent (begin) and stops it when the live ends
 * (end). Ending it ends the screen copy. Asked to, it keeps Do Not Disturb on while it runs
 * (QuietMode), so notifications and calls stay off the live; it is put back when it ends, also
 * when the app is swiped away.
 */
class ScreenLiveService : Service() {

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val title = intent?.getStringExtra(EXTRA_TITLE) ?: ""
    val text = intent?.getStringExtra(EXTRA_TEXT) ?: ""
    val code = intent?.getIntExtra(EXTRA_CODE, 0) ?: 0
    val quiet = intent?.getBooleanExtra(EXTRA_QUIET, false) ?: false
    val data: Intent? =
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        intent?.getParcelableExtra(EXTRA_DATA, Intent::class.java)
      } else {
        @Suppress("DEPRECATION")
        intent?.getParcelableExtra(EXTRA_DATA)
      }
    val manager = getSystemService(NotificationManager::class.java)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      manager.createNotificationChannel(
        NotificationChannel(CHANNEL, title, NotificationManager.IMPORTANCE_LOW).apply {
          setShowBadge(false)
        },
      )
    }
    val open = PendingIntent.getActivity(
      this,
      0,
      Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )
    val notification = NotificationCompat.Builder(this, CHANNEL)
      .setSmallIcon(R.drawable.ic_launcher_monochrome)
      .setContentTitle(title)
      .setContentText(text)
      .setContentIntent(open)
      .setOngoing(true)
      .setSilent(true)
      .setCategory(NotificationCompat.CATEGORY_SERVICE)
      .build()
    val projection = try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        // The phone's sound is copied with the audio permission, which a service in the
        // background may use only as a microphone-type service (it never records the mic).
        val sound = ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) ==
          PackageManager.PERMISSION_GRANTED
        val types = ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION or
          (if (sound) ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE else 0)
        startForeground(NOTIFICATION_ID, notification, types)
      } else {
        startForeground(NOTIFICATION_ID, notification)
      }
      data?.let { getSystemService(MediaProjectionManager::class.java).getMediaProjection(code, it) }
    } catch (_: Exception) {
      null
    }
    current = projection
    if (projection != null && quiet) QuietMode.on(this)
    val ready = onReady
    onReady = null
    ready?.invoke(projection)
    if (projection == null) stopSelf()
    // Not started again by itself: a new screen copy needs the user's consent again.
    return START_NOT_STICKY
  }

  override fun onDestroy() {
    QuietMode.off(this)
    current?.stop()
    current = null
    onReady?.invoke(null)
    onReady = null
    super.onDestroy()
  }

  companion object {
    private const val CHANNEL = "screen_live"
    private const val NOTIFICATION_ID = 7862
    private const val EXTRA_TITLE = "title"
    private const val EXTRA_TEXT = "text"
    private const val EXTRA_CODE = "code"
    private const val EXTRA_DATA = "data"
    private const val EXTRA_QUIET = "quiet"

    /** The screen copy, while the service runs (main thread). */
    var current: MediaProjection? = null
      private set
    private var onReady: ((MediaProjection?) -> Unit)? = null

    /**
     * Starts the service with Android's answer to the screen-capture dialog; [ready] gets the
     * screen copy, or null when it could not be made (on the main thread). [quiet]: Do Not
     * Disturb while it runs.
     */
    fun begin(
      context: Context,
      code: Int,
      data: Intent,
      title: String,
      text: String,
      quiet: Boolean,
      ready: (MediaProjection?) -> Unit,
    ) {
      onReady?.invoke(null)
      onReady = ready
      val intent = Intent(context, ScreenLiveService::class.java)
        .putExtra(EXTRA_TITLE, title)
        .putExtra(EXTRA_TEXT, text)
        .putExtra(EXTRA_CODE, code)
        .putExtra(EXTRA_DATA, data)
        .putExtra(EXTRA_QUIET, quiet)
      ContextCompat.startForegroundService(context, intent)
    }

    fun end(context: Context) {
      context.stopService(Intent(context, ScreenLiveService::class.java))
    }
  }
}
