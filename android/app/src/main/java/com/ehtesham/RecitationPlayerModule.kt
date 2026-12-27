package com.ehtesham

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.provider.OpenableColumns
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.common.util.UnstableApi
import androidx.media3.database.StandaloneDatabaseProvider
import androidx.media3.datasource.DefaultDataSource
import androidx.media3.datasource.DefaultHttpDataSource
import androidx.media3.datasource.cache.CacheDataSource
import androidx.media3.datasource.cache.LeastRecentlyUsedCacheEvictor
import androidx.media3.datasource.cache.SimpleCache
import androidx.media3.exoplayer.DefaultRenderersFactory
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.audio.AudioSink
import androidx.media3.exoplayer.audio.DefaultAudioSink
import androidx.media3.exoplayer.audio.TeeAudioProcessor
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory
import androidx.media3.exoplayer.source.MediaSource
import androidx.media3.exoplayer.source.ProgressiveMediaSource
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.io.File

/**
 * Plays the Quran recitation of the live-recitation screen: a queue of files, one per verse.
 *
 * ExoPlayer loads the next verse while the current one plays, so the verses follow each other
 * without a gap, and every file goes through a disk cache, so a verse heard once plays again
 * without the network. JS keeps the queue one surah ahead with append(); verses already played
 * are dropped. When a file cannot be loaded (no internet), the player tries again by itself,
 * until pause() or stop().
 *
 * The screen-only mode has no recitation: playLoop() plays one audio file the user chose
 * (pickAudio()) over and over, behind the verses, at the level setLoopVolume() gives.
 *
 * Events:
 *  - "RecitationItem" {id}: a verse started
 *  - "RecitationState" {state}: idle | buffering | playing | paused | ended
 *  - "RecitationProgress" {position, duration}: in ms, twice a second while playing
 *  - "RecitationError" {message}: a file failed; a retry follows
 */
@androidx.annotation.OptIn(markerClass = [UnstableApi::class])
class RecitationPlayerModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext), ActivityEventListener {

  // ExoPlayer must be used on the thread that made it: everything runs on the main thread.
  private val main = Handler(Looper.getMainLooper())
  private var player: ExoPlayer? = null
  /** JS wants sound: errors are retried. False after pause() and stop(). */
  private var wanted = false
  private var retryDelay = RETRY_MIN
  private var lastState = ""
  private var pickPromise: Promise? = null
  /** The level of the sound behind a live (playLoop), 0..1; a recitation always plays at 1. */
  private var loopVolume = 0.5f
  private var looping = false
  private val gain = LoopGain()

  init {
    reactContext.addActivityEventListener(this)
  }

  override fun getName() = "RecitationPlayer"

  private val listener = object : Player.Listener {
    override fun onMediaItemTransition(item: MediaItem?, reason: Int) {
      val id = item?.mediaId ?: return
      emit("RecitationItem", Arguments.createMap().apply { putString("id", id) })
      // Drop the verses already played, so the queue does not grow through a long stream.
      main.post {
        val p = player ?: return@post
        val current = p.currentMediaItemIndex
        if (current > 0) p.removeMediaItems(0, current)
      }
    }

    override fun onPlaybackStateChanged(playbackState: Int) {
      if (playbackState == Player.STATE_READY) retryDelay = RETRY_MIN
      sendState()
    }

    override fun onPlayWhenReadyChanged(playWhenReady: Boolean, reason: Int) = sendState()

    override fun onIsPlayingChanged(isPlaying: Boolean) {
      sendState()
      main.removeCallbacks(tick)
      if (isPlaying) main.post(tick)
    }

    override fun onPlayerError(error: PlaybackException) {
      emit("RecitationError", Arguments.createMap().apply { putString("message", error.errorCodeName) })
      if (!wanted) return
      main.removeCallbacks(retry)
      main.postDelayed(retry, retryDelay)
      retryDelay = (retryDelay * 2).coerceAtMost(RETRY_MAX)
    }
  }

  private val retry = Runnable {
    val p = player ?: return@Runnable
    if (!wanted) return@Runnable
    p.prepare()
    p.play()
  }

  private val tick: Runnable = object : Runnable {
    override fun run() {
      val p = player ?: return
      if (!p.isPlaying) return
      val duration = p.duration
      emit(
        "RecitationProgress",
        Arguments.createMap().apply {
          putDouble("position", p.currentPosition.toDouble())
          putDouble("duration", if (duration == C.TIME_UNSET) 0.0 else duration.toDouble())
        },
      )
      main.postDelayed(this, 500)
    }
  }

  private val webSource: CacheDataSource.Factory by lazy {
    val http = DefaultHttpDataSource.Factory()
      .setUserAgent("IslamicApp-Recitation")
      .setConnectTimeoutMs(15_000)
      .setReadTimeoutMs(20_000)
      .setAllowCrossProtocolRedirects(true)
    CacheDataSource.Factory()
      .setCache(cache(reactContext))
      .setUpstreamDataSourceFactory(http)
      .setFlags(CacheDataSource.FLAG_IGNORE_CACHE_ON_ERROR)
  }

  private fun ensurePlayer(): ExoPlayer {
    player?.let { return it }
    val attributes = AudioAttributes.Builder()
      .setUsage(C.USAGE_MEDIA)
      .setContentType(C.AUDIO_CONTENT_TYPE_SPEECH)
      .build()
    // Every buffer also goes to StreamAudioTap, which copies it into a live stream from the app.
    val renderers = object : DefaultRenderersFactory(reactContext) {
      override fun buildAudioSink(
        context: Context,
        enableFloatOutput: Boolean,
        enableAudioTrackPlaybackParams: Boolean,
      ): AudioSink =
        DefaultAudioSink.Builder(context)
          .setAudioProcessorChain(
            // The level first, so the stream hears the same as the speaker.
            DefaultAudioSink.DefaultAudioProcessorChain(gain, TeeAudioProcessor(StreamAudioTap)),
          )
          .build()
    }
    // No audio focus handling: a streaming app or a notification must not stop the recitation.
    return ExoPlayer.Builder(reactContext, renderers)
      .setMediaSourceFactory(DefaultMediaSourceFactory(webSource))
      .setAudioAttributes(attributes, false)
      .setWakeMode(C.WAKE_MODE_NETWORK)
      .build()
      .also {
        it.addListener(listener)
        player = it
      }
  }

  /** Web files go through the cache; files on the phone (a story read out) are read as they are. */
  private fun toSources(items: ReadableArray): List<MediaSource> {
    val local = ProgressiveMediaSource.Factory(DefaultDataSource.Factory(reactContext))
    val web = DefaultMediaSourceFactory(webSource)
    return (0 until items.size()).mapNotNull { i ->
      val map = items.getMap(i) ?: return@mapNotNull null
      val id = map.getString("id") ?: return@mapNotNull null
      val url = map.getString("url") ?: return@mapNotNull null
      val item = MediaItem.Builder().setMediaId(id).setUri(url).build()
      (if (url.startsWith("http")) web else local).createMediaSource(item)
    }
  }

  /** Replaces the queue and starts playing its first item. Items: [{id, url}]. */
  @ReactMethod
  fun play(items: ReadableArray) {
    main.post {
      val list = toSources(items)
      val p = ensurePlayer()
      wanted = true
      retryDelay = RETRY_MIN
      main.removeCallbacks(retry)
      looping = false
      gain.gain = 1f
      p.repeatMode = Player.REPEAT_MODE_OFF
      p.setMediaSources(list, true)
      p.prepare()
      p.play()
    }
  }

  /** Plays one file (a content:// or https:// address) over and over until pause() or stop(). */
  @ReactMethod
  fun playLoop(uri: String) {
    main.post {
      val p = ensurePlayer()
      wanted = true
      retryDelay = RETRY_MIN
      main.removeCallbacks(retry)
      looping = true
      gain.gain = loopVolume
      val item = MediaItem.Builder().setMediaId(LOOP_ID).setUri(uri).build()
      // Not through the cache: the file is usually on the phone already.
      p.setMediaSource(
        ProgressiveMediaSource.Factory(DefaultDataSource.Factory(reactContext)).createMediaSource(item),
      )
      p.repeatMode = Player.REPEAT_MODE_ONE
      p.prepare()
      p.play()
    }
  }

  /** The level of the sound behind a live, 0..1; a loop already playing follows at once. */
  @ReactMethod
  fun setLoopVolume(volume: Double) {
    main.post {
      loopVolume = volume.toFloat().coerceIn(0f, 1f)
      if (looping) gain.gain = loopVolume
    }
  }

  /**
   * Lets the user choose an audio file on the phone. Resolves {uri, name}, or null when nothing
   * was chosen. The app keeps the right to read the file, so it plays again after a restart.
   */
  @ReactMethod
  fun pickAudio(promise: Promise) {
    val activity = reactContext.currentActivity
    if (activity == null) {
      promise.reject("no_activity", "The app is not in the foreground")
      return
    }
    pickPromise?.resolve(null)
    pickPromise = promise
    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
      addCategory(Intent.CATEGORY_OPENABLE)
      type = "audio/*"
      addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
    }
    try {
      activity.startActivityForResult(intent, PICK_AUDIO)
    } catch (e: ActivityNotFoundException) {
      pickPromise = null
      promise.reject("no_picker", e)
    }
  }

  override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
    if (requestCode != PICK_AUDIO) return
    val promise = pickPromise ?: return
    pickPromise = null
    val uri = data?.data
    if (resultCode != Activity.RESULT_OK || uri == null) {
      promise.resolve(null)
      return
    }
    try {
      reactContext.contentResolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION)
    } catch (_: SecurityException) {
      // Some file providers give no lasting access: the file then plays until the app restarts.
    }
    promise.resolve(
      Arguments.createMap().apply {
        putString("uri", uri.toString())
        putString("name", displayName(uri))
      },
    )
  }

  override fun onNewIntent(intent: Intent) {}

  private fun displayName(uri: Uri): String =
    try {
      reactContext.contentResolver
        .query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)
        ?.use { if (it.moveToFirst()) it.getString(0) else null }
    } catch (_: Exception) {
      null
    } ?: uri.lastPathSegment ?: "audio"

  /** Adds items to the end of the queue. */
  @ReactMethod
  fun append(items: ReadableArray) {
    main.post {
      val p = player ?: return@post
      // The queue ran dry before these came: go on with the first of them.
      val dry = p.playbackState == Player.STATE_ENDED
      val at = p.mediaItemCount
      p.addMediaSources(toSources(items))
      if (dry && p.mediaItemCount > at) p.seekTo(at, 0)
    }
  }

  @ReactMethod
  fun pause() {
    main.post {
      wanted = false
      main.removeCallbacks(retry)
      player?.pause()
      sendState()
    }
  }

  @ReactMethod
  fun resume() {
    main.post {
      val p = player ?: return@post
      wanted = true
      if (p.playbackState == Player.STATE_IDLE) p.prepare()
      p.play()
      sendState()
    }
  }

  /** Skips to the next verse in the queue. */
  @ReactMethod
  fun next() {
    main.post { player?.takeIf { it.hasNextMediaItem() }?.seekToNextMediaItem() }
  }

  @ReactMethod
  fun stop() {
    main.post {
      wanted = false
      main.removeCallbacks(retry)
      main.removeCallbacks(tick)
      player?.let {
        it.stop()
        it.clearMediaItems()
      }
      sendState()
    }
  }

  // Required by NativeEventEmitter on the JS side.
  @ReactMethod
  fun addListener(eventName: String) {}

  @ReactMethod
  fun removeListeners(count: Double) {}

  private fun sendState() {
    val p = player ?: return
    val state = when {
      p.isPlaying -> "playing"
      p.playbackState == Player.STATE_ENDED -> "ended"
      !wanted -> if (p.mediaItemCount == 0) "idle" else "paused"
      else -> "buffering" // waiting for data, or for the retry after an error
    }
    if (state == lastState) return
    lastState = state
    emit("RecitationState", Arguments.createMap().apply { putString("state", state) })
  }

  private fun emit(name: String, data: WritableMap) {
    if (!reactContext.hasActiveReactInstance()) return
    reactContext
      .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      .emit(name, data)
  }

  override fun invalidate() {
    reactContext.removeActivityEventListener(this)
    pickPromise?.resolve(null)
    pickPromise = null
    main.post {
      main.removeCallbacks(retry)
      main.removeCallbacks(tick)
      player?.release()
      player = null
    }
    super.invalidate()
  }

  @androidx.annotation.OptIn(markerClass = [UnstableApi::class])
  companion object {
    private const val RETRY_MIN = 2_000L
    private const val RETRY_MAX = 15_000L
    private const val CACHE_BYTES = 400L * 1024 * 1024
    private const val PICK_AUDIO = 4711
    private const val LOOP_ID = "loop"

    @Volatile private var sharedCache: SimpleCache? = null

    // Only one SimpleCache may use a folder in a process; a JS reload makes a new module,
    // so the cache is kept here and shared.
    @Synchronized
    private fun cache(context: Context): SimpleCache =
      sharedCache ?: SimpleCache(
        File(context.cacheDir, "recitation"),
        LeastRecentlyUsedCacheEvictor(CACHE_BYTES),
        StandaloneDatabaseProvider(context),
      ).also { sharedCache = it }
  }
}
