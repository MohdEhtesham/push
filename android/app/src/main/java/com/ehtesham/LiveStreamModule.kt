package com.ehtesham

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.ActivityInfo
import android.graphics.Color
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.net.ConnectivityManager
import android.net.Uri
import android.net.NetworkCapabilities
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.OpenableColumns
import android.provider.Settings
import androidx.media3.common.util.UnstableApi
import com.facebook.react.animated.NativeAnimatedModule
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.LifecycleEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.WritableMap
import com.facebook.react.common.LifecycleState
import com.facebook.react.jstasks.HeadlessJsTaskConfig
import com.facebook.react.jstasks.HeadlessJsTaskContext
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.facebook.react.uimanager.UIManagerHelper
import com.facebook.react.uimanager.common.UIManagerType
import com.pedro.common.ConnectChecker
import com.pedro.encoder.input.sources.audio.BufferAudioSource
import com.pedro.encoder.input.sources.video.VideoSource
import com.pedro.library.generic.GenericStream

/**
 * Live to YouTube (or any RTMP/RTMPS server) from the app itself, with RootEncoder.
 *
 * The picture is the app's own window (AppWindowSource) and the sound is the recitation
 * player's own output (StreamAudioTap). No other streaming app, no screen-capture permission,
 * no microphone: nothing else on the phone can reach the stream.
 *
 * With the app out of sight, React Native stops its timers and stops updating its views, so the
 * window's live would stand still on its last picture while the recitation goes on. While a
 * live of the window runs, a JS task (LIVE_TASK, registered in index.js) keeps the timers going
 * and the views and animations are set going again after Android pauses them (keepMoving());
 * AppWindowSource then draws the views itself.
 *
 * Given a vertical key too, it sends two streams, as YouTube's dual format asks of an encoder:
 * the window, upright, to that key (the one shown in the Shorts feed) and a horizontal copy of
 * it to the main key, the window in the middle (AppWindowSource.mirror()).
 *
 * A video live instead streams video files from the phone, on repeat (VideoFileSource): their
 * own picture and their own sound, not the screen. Given a vertical key too it sends two
 * streams in the same way: the vertical picture to that key and a horizontal copy of the same
 * video to the main key.
 * (Tested: with only the vertical key fed, YouTube Studio waits for the horizontal stream and
 * the live never starts.)
 *
 * With facebookUrl too, the same picture goes to Facebook as one more stream at the same time
 * (in a dual-format live, upright, like the vertical one); each stream connects and retries on
 * its own.
 *
 * A screen live streams the phone's screen instead (whatever app is in front) with the sound
 * apps play: requestScreen() asks Android's consent and starts ScreenLiveService, then start()
 * with screen: true uses that screen copy through the same video pipeline. LiveStreamVideo
 * {state: "ended"} says the user stopped the screen copy from Android's controls; {state:
 * "nosound"} that Android would not let the phone's sound be copied.
 *
 * Events: "LiveStreamState" {state, reason, link}: connecting | live | retrying | failed |
 * stopped. With several streams the state is the worst of theirs, and link names the stream it
 * comes from ("vertical" | "horizontal" | "youtube" | "facebook"); with one, link is null.
 * A video live also sends "LiveStreamVideo" {state, index, message}: playing (the video at
 * index started) | error (it could not be played; the next one, or the same again, follows).
 * A lost connection is tried again by itself until the stream is stopped: a stream left running
 * all day comes back whenever the internet does. Only a refused login ends it ("failed").
 * While retrying, the reason is "refused" when the internet works but YouTube keeps closing the
 * stream (wrong key, or no stream ready in YouTube Studio); otherwise the library's own reason.
 */
@androidx.annotation.OptIn(markerClass = [UnstableApi::class])
class LiveStreamModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext), ActivityEventListener, LifecycleEventListener {

  private val main = Handler(Looper.getMainLooper())
  private var session: Session? = null
  private var pickPromise: Promise? = null
  private var screenPromise: Promise? = null
  private var screenTitle = ""
  private var screenText = ""
  private var screenQuiet = false
  // The JS task that keeps timers running while a live of the window runs (0: none), and
  // whether the views were set going again out of sight (keepMoving()). On the main thread.
  private var liveTask = 0
  private var viewsKept = false
  // Do Not Disturb is on for a live the YouTube app makes of the screen (setQuiet()).
  private var quiet = false

  init {
    reactContext.addActivityEventListener(this)
    reactContext.addLifecycleEventListener(this)
  }

  override fun getName() = "LiveStream"

  /** A video live: the files, how they fill the picture, and whether the phone plays the sound. */
  private class Videos(val uris: List<Uri>, val fit: VideoFileSource.Fit, val phoneSound: Boolean)

  /**
   * Starts streaming to [url]. Options: long and short (the size in pixels, both even), portrait,
   * bitrate (bits per second), fps, background (#rrggbb, around the window when proportions
   * differ). For a video live instead of the app's window: videos (content:// addresses), fit
   * (blur | fill | whole) and phoneSound. With verticalUrl (the app's window or videos), the
   * picture of long × short (portrait) goes there and a horizontal one of the same size, turned,
   * to [url]. With facebookUrl, a copy goes there too. Resolves once
   * the stream is set up; how the connection goes comes as events.
   */
  @ReactMethod
  fun start(url: String, options: ReadableMap, promise: Promise) {
    main.post {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
        promise.reject("unsupported", "Android 8 or newer is needed")
        return@post
      }
      stopSession()
      val screen = options.hasKey("screen") && options.getBoolean("screen")
      val projection = if (screen) ScreenLiveService.current else null
      if (screen && projection == null) {
        promise.reject("no_screen", "Screen sharing has not started")
        return@post
      }
      try {
        val s = Session(
          url,
          long = options.getInt("long"),
          short = options.getInt("short"),
          portrait = options.getBoolean("portrait"),
          bitrate = options.getInt("bitrate"),
          fps = options.getInt("fps"),
          background = Color.parseColor(options.getString("background") ?: "#0B3D2E"),
          videos = if (screen) Videos(emptyList(), fitOf(options), false) else videosOf(options),
          verticalUrl = if (options.hasKey("verticalUrl")) options.getString("verticalUrl") else null,
          facebookUrl = if (options.hasKey("facebookUrl")) options.getString("facebookUrl") else null,
          screen = projection,
        )
        session = s
        s.begin()
        promise.resolve(null)
      } catch (e: Exception) {
        stopSession()
        promise.reject("start", e.message ?: e.javaClass.simpleName, e)
      }
    }
  }

  private fun videosOf(options: ReadableMap): Videos? {
    if (!options.hasKey("videos")) return null
    val list = options.getArray("videos") ?: return null
    val uris = (0 until list.size()).mapNotNull { list.getString(it) }.map(Uri::parse)
    if (uris.isEmpty()) return null
    val phoneSound = options.hasKey("phoneSound") && options.getBoolean("phoneSound")
    return Videos(uris, fitOf(options), phoneSound)
  }

  private fun fitOf(options: ReadableMap) =
    when (if (options.hasKey("fit")) options.getString("fit") else null) {
      "fill" -> VideoFileSource.Fit.FILL
      "whole" -> VideoFileSource.Fit.WHOLE
      else -> VideoFileSource.Fit.BLUR
    }

  /**
   * Asks Android to let the app copy the screen (its own dialog: the whole screen, or one app),
   * and starts ScreenLiveService with the answer. Resolves true once the screen copy is ready,
   * false when the user said no. [title] and [text] are the service's notification; [quiet]:
   * Do Not Disturb while the screen is live (see quietAllowed).
   */
  @ReactMethod
  fun requestScreen(title: String, text: String, quiet: Boolean, promise: Promise) {
    val activity = reactContext.currentActivity
    if (activity == null) {
      promise.reject("no_activity", "The app is not in the foreground")
      return
    }
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
      promise.reject("unsupported", "Android 10 or newer is needed")
      return
    }
    screenPromise?.resolve(false)
    screenPromise = promise
    screenTitle = title
    screenText = text
    screenQuiet = quiet
    val manager = reactContext.getSystemService(MediaProjectionManager::class.java)
    try {
      activity.startActivityForResult(manager.createScreenCaptureIntent(), PICK_SCREEN)
    } catch (e: ActivityNotFoundException) {
      screenPromise = null
      promise.reject("no_capture", e)
    }
  }

  /**
   * Lets the user choose one or more videos on the phone. Resolves [{uri, name}], or null when
   * nothing was chosen. The app keeps the right to read them, so they play after a restart.
   */
  @ReactMethod
  fun pickVideos(promise: Promise) {
    val activity = reactContext.currentActivity
    if (activity == null) {
      promise.reject("no_activity", "The app is not in the foreground")
      return
    }
    pickPromise?.resolve(null)
    pickPromise = promise
    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
      addCategory(Intent.CATEGORY_OPENABLE)
      type = "video/*"
      putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
      addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
    }
    try {
      activity.startActivityForResult(intent, PICK_VIDEOS)
    } catch (e: ActivityNotFoundException) {
      pickPromise = null
      promise.reject("no_picker", e)
    }
  }

  /**
   * Holds the app upright ("portrait") or sideways ("landscape", either way round) so the window
   * a live copies has the stream's shape; "auto" lets it turn freely again.
   */
  @ReactMethod
  fun setOrientation(mode: String) {
    main.post {
      reactContext.currentActivity?.requestedOrientation = when (mode) {
        "portrait" -> ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT
        "landscape" -> ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
        else -> ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
      }
    }
  }

  /** Whether the user gave the app Do Not Disturb access (QuietMode). */
  @ReactMethod
  fun quietAllowed(promise: Promise) = promise.resolve(QuietMode.allowed(reactContext))

  /**
   * Do Not Disturb on or off for a live another app makes of the phone's screen (the YouTube
   * app's screen share), so no notification comes on the screen and into the live. Resolves
   * whether it is on (false without the user's permission). Off puts back what was set before.
   */
  @ReactMethod
  fun setQuiet(on: Boolean, promise: Promise) {
    main.post {
      if (on) {
        quiet = QuietMode.on(reactContext)
      } else if (quiet) {
        quiet = false
        QuietMode.off(reactContext)
      }
      promise.resolve(quiet)
    }
  }

  /**
   * How the phone's sound comes out, for a live the YouTube app makes: it takes only the
   * microphone, which hears nothing of a sound in earphones or one turned down. Resolves
   * {volume: 0..1, speaker: whether it comes from the phone's own speaker}.
   */
  @ReactMethod
  fun soundOut(promise: Promise) {
    val audio = reactContext.getSystemService(AudioManager::class.java)
    val max = audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC).coerceAtLeast(1)
    val away = audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS).any { it.type in AWAY }
    promise.resolve(
      Arguments.createMap().apply {
        putDouble("volume", audio.getStreamVolume(AudioManager.STREAM_MUSIC).toDouble() / max)
        putBoolean("speaker", !away)
      },
    )
  }

  /** Opens Android's list of apps with Do Not Disturb access, to give it to this one. */
  @ReactMethod
  fun openQuietSettings() {
    val intent = Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    try {
      reactContext.startActivity(intent)
    } catch (_: ActivityNotFoundException) {
    }
  }

  override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
    if (requestCode == PICK_SCREEN) {
      val promise = screenPromise ?: return
      screenPromise = null
      if (resultCode != Activity.RESULT_OK || data == null) {
        promise.resolve(false)
        return
      }
      ScreenLiveService.begin(reactContext, resultCode, data, screenTitle, screenText, screenQuiet) { projection ->
        promise.resolve(projection != null)
      }
      return
    }
    if (requestCode != PICK_VIDEOS) return
    val promise = pickPromise ?: return
    pickPromise = null
    if (resultCode != Activity.RESULT_OK || data == null) {
      promise.resolve(null)
      return
    }
    val uris = mutableListOf<Uri>()
    val clip = data.clipData
    if (clip != null) {
      for (i in 0 until clip.itemCount) clip.getItemAt(i).uri?.let(uris::add)
    } else {
      data.data?.let(uris::add)
    }
    if (uris.isEmpty()) {
      promise.resolve(null)
      return
    }
    val result = Arguments.createArray()
    for (uri in uris) {
      try {
        reactContext.contentResolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION)
      } catch (_: SecurityException) {
        // Some file providers give no lasting access: the video then plays until the app restarts.
      }
      result.pushMap(
        Arguments.createMap().apply {
          putString("uri", uri.toString())
          putString("name", displayName(uri))
        },
      )
    }
    promise.resolve(result)
  }

  override fun onNewIntent(intent: Intent) {}

  override fun onHostResume() {
    viewsKept = false
  }

  override fun onHostPause() {
    // After every other listener has paused (React Native's views and animations among them).
    main.post {
      if (liveTask != 0 && reactContext.lifecycleState != LifecycleState.RESUMED) setViewsGoing(true)
    }
  }

  override fun onHostDestroy() {}

  /**
   * On the main thread: while a live of the window runs ([on]), React Native goes on as on
   * screen when the app is out of sight: its timers (the screen-only mode's clock, the pages
   * that scroll by themselves) and the updates of its views and animations.
   */
  private fun keepMoving(on: Boolean) {
    val tasks = HeadlessJsTaskContext.getInstance(reactContext)
    if (on && liveTask == 0) {
      liveTask = try {
        tasks.startTask(HeadlessJsTaskConfig(LIVE_TASK, Arguments.createMap(), 0, true))
      } catch (_: Exception) {
        0
      }
      if (reactContext.lifecycleState != LifecycleState.RESUMED) setViewsGoing(true)
    } else if (!on && liveTask != 0) {
      tasks.finishTask(liveTask)
      liveTask = 0
      if (viewsKept && reactContext.lifecycleState != LifecycleState.RESUMED) setViewsGoing(false)
    }
  }

  /**
   * On the main thread: lets React Native's views and native animations update out of sight
   * ([going]), or stops them again, as Android's pause does.
   */
  private fun setViewsGoing(going: Boolean) {
    viewsKept = going
    val listeners = listOfNotNull(
      UIManagerHelper.getUIManager(reactContext, UIManagerType.FABRIC) as? LifecycleEventListener,
      try {
        reactContext.getNativeModule(NativeAnimatedModule::class.java)
      } catch (_: Exception) {
        null
      },
    )
    for (l in listeners) {
      try {
        if (going) l.onHostResume() else l.onHostPause()
      } catch (_: Exception) {
      }
    }
  }

  private fun displayName(uri: Uri): String =
    try {
      reactContext.contentResolver
        .query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)
        ?.use { if (it.moveToFirst()) it.getString(0) else null }
    } catch (_: Exception) {
      null
    } ?: uri.lastPathSegment ?: "video"

  @ReactMethod
  fun stop() {
    main.post {
      if (session == null) return@post
      stopSession()
      emit("stopped", null)
    }
  }

  // Required by NativeEventEmitter on the JS side.
  @ReactMethod
  fun addListener(eventName: String) {}

  @ReactMethod
  fun removeListeners(count: Double) {}

  private fun stopSession() {
    val s = session ?: return
    session = null
    s.end()
  }

  private fun emit(state: String, reason: String?, link: String? = null) =
    send(
      "LiveStreamState",
      Arguments.createMap().apply {
        putString("state", state)
        putString("reason", reason)
        putString("link", link)
      },
    )

  private fun send(event: String, data: WritableMap) {
    if (!reactContext.hasActiveReactInstance()) return
    reactContext
      .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      .emit(event, data)
  }

  override fun invalidate() {
    reactContext.removeActivityEventListener(this)
    reactContext.removeLifecycleEventListener(this)
    pickPromise?.resolve(null)
    pickPromise = null
    screenPromise?.resolve(false)
    screenPromise = null
    main.post {
      stopSession()
      if (quiet) {
        quiet = false
        QuietMode.off(reactContext)
      }
    }
    super.invalidate()
  }

  /**
   * One live, from start to stop: one stream, or two of the same video (see [start]). Its
   * callbacks are ignored once another live has begun.
   */
  @androidx.annotation.OptIn(markerClass = [UnstableApi::class])
  private inner class Session(
    url: String,
    long: Int,
    short: Int,
    portrait: Boolean,
    private val bitrate: Int,
    private val fps: Int,
    background: Int,
    videos: Videos?,
    verticalUrl: String?,
    /** One more stream of the same picture, to Facebook; null for none. */
    facebookUrl: String?,
    /** A screen live's screen copy (videos then has no files); null otherwise. */
    private val screen: MediaProjection?,
  ) {
    private val current get() = session === this
    private val links: List<Link>
    /** A live of the app's window (not of videos or of the phone's screen). */
    private val windowLive = videos == null
    private val screenAudio =
      if (screen != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) ScreenAudio(screen) else null

    init {
      val facebook = facebookUrl?.takeIf { it.isNotBlank() }
      val dual = !verticalUrl.isNullOrBlank()
      // Facebook gets the picture of the main stream; in dual format, the upright one.
      val facebookPortrait = dual || portrait
      if (videos == null) {
        val window = AppWindowSource({ reactContext.currentActivity?.window }, background, CAPTURE_FPS)
        val youtube = if (!dual) {
          listOf(Link(if (facebook != null) YOUTUBE else null, url, window, long, short, portrait))
        } else {
          // Dual format: the window, upright, to the vertical key and a horizontal copy of it to
          // the main one, both drawn from the same copies of the window.
          listOf(
            Link(VERTICAL, verticalUrl!!, window, long, short, portrait = true),
            Link(HORIZONTAL, url, window.mirror(), long, short, portrait = false),
          )
        }
        links = youtube + listOfNotNull(
          facebook?.let { Link(FACEBOOK, it, window.mirror(), long, short, facebookPortrait) },
        )
      } else {
        val video = VideoFileSource(reactContext, videos.uris, videos.fit, videos.phoneSound, screen) { state, index, message ->
          main.post {
            if (!current) return@post
            send(
              "LiveStreamVideo",
              Arguments.createMap().apply {
                putString("state", state)
                putInt("index", index)
                putString("message", message)
              },
            )
          }
        }
        val youtube = if (!dual) {
          listOf(Link(if (facebook != null) YOUTUBE else null, url, video, long, short, portrait))
        } else {
          // The vertical stream first: it owns the video source, which the copies draw through.
          listOf(
            Link(VERTICAL, verticalUrl!!, video, long, short, portrait = true),
            Link(HORIZONTAL, url, video.mirror(), long, short, portrait = false),
          )
        }
        links = youtube + listOfNotNull(
          facebook?.let { Link(FACEBOOK, it, video.mirror(), long, short, facebookPortrait) },
        )
      }
    }

    /** On the main thread. */
    fun begin() {
      for (link in links) link.prepare()
      val audio = links.map { it.audio }
      if (screen == null) {
        StreamAudioTap.attach(audio)
      } else if (screenAudio?.start(audio) != true) {
        // Without the phone's sound the screen still goes live, silent.
        send("LiveStreamVideo", Arguments.createMap().apply { putString("state", "nosound") })
      }
      emit("connecting", null)
      for (link in links) link.connect()
      if (windowLive) keepMoving(true)
    }

    /** On the main thread. */
    fun end() {
      if (windowLive) keepMoving(false)
      if (screen == null) StreamAudioTap.detach() else screenAudio?.stop()
      // The copies first: they draw through the first stream's video source.
      for (link in links.asReversed()) link.end()
      // A screen copy is made for one live: the next one asks the user again.
      if (screen != null) ScreenLiveService.end(reactContext)
    }

    /** The live's state: the worse of its streams'. */
    private fun report() {
      val trouble = links.firstOrNull { it.state == RETRYING }
      when {
        trouble != null -> emit("retrying", trouble.reason, trouble.name)
        links.any { it.state == CONNECTING } -> emit("connecting", null)
        else -> emit("live", null)
      }
    }

    /** One stream to one address: its own encoders, connection and retries. */
    private inner class Link(
      /** VERTICAL or HORIZONTAL in a live of two streams; null when it is the only one. */
      val name: String?,
      private val url: String,
      picture: VideoSource,
      private val long: Int,
      private val short: Int,
      private val portrait: Boolean,
    ) : ConnectChecker {
      val audio = BufferAudioSource(bufferCapacityMs = 3000, latencyMs = 200)
      private val stream = GenericStream(reactContext, this, picture, audio)
      var state = CONNECTING
        private set
      var reason: String? = null
        private set
      private var failures = 0

      /**
       * After a lost connection the stream starts over, as at first. (The library's own retry
       * keeps the encoders running, and the server then gets the sound with the old timestamps
       * and the picture with new ones: tested, the sound went missing.)
       */
      private val reconnect = Runnable {
        if (!current || stream.isStreaming) return@Runnable
        try {
          stream.startStream(url)
        } catch (e: Exception) {
          onConnectionFailed(e.message ?: "start")
        }
      }

      /** On the main thread. */
      fun prepare() {
        // No "force render": the window source sends steady frames itself (see AppWindowSource).
        // The library logs every packet it sends.
        stream.getStreamClient().setLogs(false)
        val ready = stream.prepareVideo(
          long, short, bitrate, fps = fps, iFrameInterval = 2, rotation = if (portrait) 90 else 0,
        ) && stream.prepareAudio(StreamAudioTap.RATE, true, AUDIO_BITRATE)
        if (!ready) throw IllegalStateException("This phone cannot encode the stream")
      }

      /** On the main thread. */
      fun connect() = stream.startStream(url)

      /** On the main thread. */
      fun end() {
        main.removeCallbacks(reconnect)
        try {
          if (stream.isStreaming) stream.stopStream()
        } catch (_: Exception) {
        }
        try {
          stream.release()
        } catch (_: Exception) {
        }
      }

      override fun onConnectionStarted(url: String) {}

      override fun onConnectionSuccess() {
        main.post {
          if (!current) return@post
          failures = 0
          state = LIVE
          reason = null
          report()
        }
      }

      override fun onConnectionFailed(reason: String) {
        main.post {
          if (!current) return@post
          main.removeCallbacks(reconnect)
          try {
            if (stream.isStreaming) stream.stopStream()
          } catch (_: Exception) {
          }
          // Quickly at first, then less often, for as long as it takes.
          val delay = if (++failures <= QUICK_RETRIES) QUICK_RETRY_MS else SLOW_RETRY_MS
          // With the internet working, a stream YouTube keeps closing is one it does not take:
          // its key is wrong, or YouTube has no stream ready for it (one that has ended is not
          // started again by itself). Tested with a made-up key: YouTube closes the connection
          // right after the app asks to publish, with no message. The reason
          // "refused" tells that from a lost connection, so the screen can say what to do.
          state = RETRYING
          this.reason = if (failures >= REFUSED_AFTER && online()) REFUSED else reason
          report()
          main.postDelayed(reconnect, delay)
        }
      }

      override fun onDisconnect() {}

      override fun onAuthError() {
        main.post {
          if (!current) return@post
          stopSession()
          emit("failed", "auth", name)
        }
      }

      override fun onAuthSuccess() {}
    }
  }

  /** The phone has a working internet connection (Android has checked it reaches the web). */
  private fun online(): Boolean {
    val cm = reactContext.getSystemService(ConnectivityManager::class.java) ?: return true
    val caps = cm.getNetworkCapabilities(cm.activeNetwork) ?: return false
    return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)
  }

  private companion object {
    // The JS task that keeps timers running out of sight during a live of the window (index.js).
    const val LIVE_TASK = "LiveKeepMoving"
    // Where sound goes instead of the phone's speaker when connected (soundOut()).
    val AWAY = setOf(
      AudioDeviceInfo.TYPE_WIRED_HEADSET,
      AudioDeviceInfo.TYPE_WIRED_HEADPHONES,
      AudioDeviceInfo.TYPE_USB_HEADSET,
      AudioDeviceInfo.TYPE_BLUETOOTH_A2DP,
      AudioDeviceInfo.TYPE_BLE_HEADSET,
      AudioDeviceInfo.TYPE_BLE_SPEAKER,
    )
    const val PICK_VIDEOS = 4712
    const val PICK_SCREEN = 4713
    // The streams of a live of several, as the "link" of an event.
    const val VERTICAL = "vertical"
    const val HORIZONTAL = "horizontal"
    // With Facebook: the YouTube stream of a single-shape live, and Facebook's.
    const val YOUTUBE = "youtube"
    const val FACEBOOK = "facebook"
    // A stream's state.
    const val CONNECTING = 0
    const val LIVE = 1
    const val RETRYING = 2
    const val CAPTURE_FPS = 20
    // After this many failed tries in a row with the internet working, YouTube is refusing.
    const val REFUSED_AFTER = 3
    const val REFUSED = "refused"
    const val AUDIO_BITRATE = 128_000
    // Every 5 seconds for the first minute, then every 15 seconds.
    const val QUICK_RETRIES = 12
    const val QUICK_RETRY_MS = 5_000L
    const val SLOW_RETRY_MS = 15_000L
  }
}
