package com.ehtesham

import android.content.Context
import android.graphics.SurfaceTexture
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.media.projection.MediaProjection
import android.net.Uri
import android.opengl.EGL14
import android.opengl.EGLConfig
import android.opengl.EGLSurface
import android.opengl.GLES11Ext
import android.opengl.GLES20
import android.opengl.Matrix
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.os.Looper
import android.os.SystemClock
import android.util.DisplayMetrics
import android.view.Surface
import android.view.WindowManager
import androidx.annotation.RequiresApi
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.common.VideoSize
import androidx.media3.common.util.UnstableApi
import androidx.media3.exoplayer.DefaultRenderersFactory
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.audio.AudioSink
import androidx.media3.exoplayer.audio.DefaultAudioSink
import androidx.media3.exoplayer.audio.TeeAudioProcessor
import com.pedro.encoder.input.sources.OrientationConfig
import com.pedro.encoder.input.sources.OrientationForced
import com.pedro.encoder.input.sources.video.VideoSource
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.FloatBuffer
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import kotlin.math.log2
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * The picture of a video live: video files from the phone, played one after the other and on
 * repeat, drawn into the stream's picture (vertical 9:16 for a Shorts-style live).
 *
 * ExoPlayer decodes the video into a texture of our own; a clock at the stream's frame rate
 * draws the newest frame into the stream, so the stream gets steady frames whatever the video's
 * own rate, and keeps the last picture through the short gap when a video starts again. The
 * video's sound goes to StreamAudioTap, as the recitation's does. The picture never comes from
 * the screen: the stream goes on behind a call, another app, or a dimmed screen.
 *
 * A video of other proportions than the stream is fitted as [Fit] says. The player lives from
 * the first start() to release(): when the library stops and starts the source again (after a
 * lost connection) the video goes on where it is, as on a real live.
 *
 * The live screen's preview (VideoLivePreviewManager) gets the same picture through showOn().
 *
 * For YouTube's dual format, mirror() gives a second source for a second stream: the same video
 * at the same moment, fitted into that stream's own proportions (a horizontal copy of a vertical
 * live). Both are drawn by this one player and clock, so the two streams never drift apart.
 *
 * Given [screen] instead of videos, the picture is the phone's screen (a screen live): Android
 * mirrors it into the same texture, so it is fitted, blurred and doubled just like a video.
 * "ended" comes as an event when the screen copy stops (the user ended it from Android's own
 * screen-sharing controls).
 */
@RequiresApi(Build.VERSION_CODES.O)
@androidx.annotation.OptIn(markerClass = [UnstableApi::class])
class VideoFileSource(
  private val context: Context,
  private val uris: List<Uri>,
  private val fit: Fit,
  private val phoneSound: Boolean,
  /** The screen copy of a screen live; null for videos. */
  private val screen: MediaProjection?,
  /**
   * "playing" with the index of the video that started, "error" with its error's name, or
   * "ended" when the screen copy stopped.
   */
  private val onEvent: (state: String, index: Int, message: String?) -> Unit,
) : VideoSource() {

  enum class Fit {
    /** The whole video in the middle, over a blurred, darker copy of itself that fills the rest. */
    BLUR,
    /** The video fills the whole picture; what does not fit is cut off. */
    FILL,
    /** The whole video, with black where it does not fill the picture. */
    WHOLE,
  }

  private var thread: HandlerThread? = null
  private var gl: Handler? = null
  @Volatile private var running = false
  private var outW = 0
  private var outH = 0

  // Everything below is used on the GL thread only, which is also the player's thread.
  private var display = EGL14.EGL_NO_DISPLAY
  private var eglContext = EGL14.EGL_NO_CONTEXT
  private var eglConfig: EGLConfig? = null
  // A 1×1 surface to keep the context current when there is nowhere to draw.
  private var idle = EGL14.EGL_NO_SURFACE
  private var output = EGL14.EGL_NO_SURFACE
  private var outputSurface: Surface? = null
  // The mirrors' streams (see mirror()), each in its own size: the horizontal copy of a dual
  // live, a copy for Facebook.
  private class Extra(val surface: Surface, val egl: EGLSurface, val w: Int, val h: Int)
  private val extras = LinkedHashMap<Any, Extra>()
  private var preview = EGL14.EGL_NO_SURFACE
  private var previewSurface: Surface? = null
  private var previewOf: SurfaceTexture? = null
  private var previewW = 0
  private var previewH = 0
  private var oes: Program? = null
  private var blur: Program? = null
  private var videoTex = 0
  private var videoTexture: SurfaceTexture? = null
  private var videoSurface: Surface? = null
  private val texMatrix = FloatArray(16)
  private val identity = FloatArray(16).also { Matrix.setIdentityM(it, 0) }
  private var hasFrame = false
  // The video's shape as shown (turned upright, square pixels); 0 until known.
  private var videoW = 0f
  private var videoH = 0f
  // The blurred background's textures, one for upright pictures and one for wide ones.
  private var tallBlur: Blur? = null
  private var wideBlur: Blur? = null
  @Volatile private var released = false
  private var player: ExoPlayer? = null
  private var virtualDisplay: VirtualDisplay? = null
  private val screenEnded = object : MediaProjection.Callback() {
    override fun onStop() = onEvent("ended", 0, null)
  }
  private var failures = 0
  private var nextFrameAt = 0L
  private val tick = Runnable { frame() }
  private val retry = Runnable { playAgain() }
  private val position = floats(8)
  private val corners = floats(8).apply {
    put(floatArrayOf(0f, 0f, 1f, 0f, 0f, 1f, 1f, 1f))
    position(0)
  }

  override fun create(width: Int, height: Int, fps: Int, rotation: Int): Boolean {
    require(width % 2 == 0 && height % 2 == 0) { "width and height must be even" }
    return true
  }

  override fun start(surfaceTexture: SurfaceTexture) {
    this.surfaceTexture = surfaceTexture
    if (running) return
    // As AppWindowSource: a portrait stream is set up turned by 90 degrees.
    val turned = rotation == 90 || rotation == 270
    outW = if (turned) height else width
    outH = if (turned) width else height
    surfaceTexture.setDefaultBufferSize(outW, outH)
    begin()
    var failure: Throwable? = null
    onGl(wait = true) {
      try {
        attachOutput(surfaceTexture)
      } catch (e: Throwable) {
        failure = e
      }
    }
    failure?.let { throw IllegalStateException(it.message ?: "video output", it) }
    running = true
  }

  /** The library stops the source with the stream; the video plays on for the next start(). */
  override fun stop() {
    running = false
    onGl(wait = true) { detachOutput() }
  }

  override fun release() {
    released = true
    shutDown()
  }

  /** The player, the clock and the GL thread go; begin() could set them up again. */
  private fun shutDown() {
    running = false
    val t = thread ?: return
    synchronized(lock) { if (active === this) active = null }
    onGl(wait = true) { tearDown() }
    t.quitSafely()
    thread = null
    gl = null
  }

  override fun isRunning(): Boolean = running

  override fun getOrientationConfig(): OrientationConfig {
    val isPortrait = (rotation == 90 || rotation == 270) != (height > width)
    return OrientationConfig(cameraOrientation = 0, isPortrait = isPortrait, forced = OrientationForced.NONE)
  }

  /** Once: the GL thread, the player, and the clock. */
  private fun begin() {
    if (thread != null) return
    check(!released) { "video source released" }
    val t = HandlerThread("VideoFileSource").also { it.start() }
    thread = t
    gl = Handler(t.looper)
    var failure: Throwable? = null
    onGl(wait = true) {
      try {
        setUpGl()
        if (screen != null) setUpScreen(screen) else setUpPlayer(t.looper)
        nextFrameAt = SystemClock.uptimeMillis()
        gl?.post(tick)
      } catch (e: Throwable) {
        failure = e
      }
    }
    failure?.let {
      shutDown()
      throw IllegalStateException(it.message ?: "video", it)
    }
    val shown = synchronized(lock) {
      active = this
      shownOn?.let { Triple(it, shownW, shownH) }
    }
    if (shown != null) setPreview(shown.first, shown.second, shown.third, wait = false)
  }

  /** Runs [block] on the GL thread; with [wait], returns once it has run (or after 3 s). */
  private fun onGl(wait: Boolean, block: () -> Unit) {
    val h = gl ?: return
    if (Looper.myLooper() == h.looper) {
      block()
      return
    }
    if (!wait) {
      h.post(block)
      return
    }
    val done = CountDownLatch(1)
    val posted = h.post {
      try {
        block()
      } finally {
        done.countDown()
      }
    }
    if (posted) done.await(WAIT_MS, TimeUnit.MILLISECONDS)
  }

  /* ------------------------------- Screen ------------------------------- */

  /**
   * The phone's screen, mirrored by Android into the video texture: its short side 720 pixels,
   * in the screen's own proportions at the start (turning the phone later is fitted by Android).
   * The screen sends a frame only when something on it changes; the clock repeats the last one.
   */
  private fun setUpScreen(projection: MediaProjection) {
    val wm = context.getSystemService(WindowManager::class.java)
    val (realW, realH) =
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        wm.maximumWindowMetrics.bounds.let { it.width() to it.height() }
      } else {
        DisplayMetrics().also {
          @Suppress("DEPRECATION")
          wm.defaultDisplay.getRealMetrics(it)
        }.let { it.widthPixels to it.heightPixels }
      }
    val scale = SCREEN_SHORT.toFloat() / max(1, min(realW, realH))
    val w = even(realW * scale)
    val h = even(realH * scale)
    val dpi = max(1, (context.resources.displayMetrics.densityDpi * scale).roundToInt())
    videoTexture?.setDefaultBufferSize(w, h)
    videoW = w.toFloat()
    videoH = h.toFloat()
    // Android 14 wants the callback before the display.
    projection.registerCallback(screenEnded, gl)
    virtualDisplay = projection.createVirtualDisplay(
      "ScreenLive", w, h, dpi, DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR, videoSurface, null, gl,
    )
  }

  private fun even(x: Float) = max(2, (x / 2).roundToInt() * 2)

  /* ------------------------------- Player ------------------------------- */

  private fun setUpPlayer(looper: Looper) {
    // Every sound buffer also goes to StreamAudioTap, into the stream. The copy is taken before
    // the volume, so the stream has the sound even with the phone itself silent.
    val renderers = object : DefaultRenderersFactory(context) {
      override fun buildAudioSink(
        context: Context,
        enableFloatOutput: Boolean,
        enableAudioTrackPlaybackParams: Boolean,
      ): AudioSink =
        DefaultAudioSink.Builder(context)
          .setAudioProcessorChain(
            DefaultAudioSink.DefaultAudioProcessorChain(TeeAudioProcessor(StreamAudioTap)),
          )
          .build()
    }
    val attributes = AudioAttributes.Builder()
      .setUsage(C.USAGE_MEDIA)
      .setContentType(C.AUDIO_CONTENT_TYPE_MOVIE)
      .build()
    // No audio focus: a call or another app's sound must not pause the live.
    val p = ExoPlayer.Builder(context, renderers)
      .setLooper(looper)
      .setAudioAttributes(attributes, false)
      // Keeps the CPU and the Wi-Fi awake while it plays, also with the screen off.
      .setWakeMode(C.WAKE_MODE_NETWORK)
      .build()
    player = p
    p.addListener(listener)
    p.setVideoSurface(videoSurface)
    p.setMediaItems(uris.map { MediaItem.fromUri(it) })
    p.repeatMode = if (uris.size > 1) Player.REPEAT_MODE_ALL else Player.REPEAT_MODE_ONE
    p.volume = if (phoneSound) 1f else 0f
    p.prepare()
    p.play()
  }

  private val listener = object : Player.Listener {
    override fun onVideoSizeChanged(videoSize: VideoSize) {
      if (videoSize.width <= 0 || videoSize.height <= 0) return
      // Turned upright already: the decoder turns the picture, and the size with it.
      videoW = videoSize.width * videoSize.pixelWidthHeightRatio
      videoH = videoSize.height.toFloat()
    }

    override fun onRenderedFirstFrame() {
      failures = 0
      onEvent("playing", player?.currentMediaItemIndex ?: 0, null)
    }

    override fun onMediaItemTransition(mediaItem: MediaItem?, reason: Int) {
      onEvent("playing", player?.currentMediaItemIndex ?: 0, null)
    }

    override fun onPlayerError(error: PlaybackException) {
      val p = player ?: return
      onEvent("error", p.currentMediaItemIndex, error.errorCodeName)
      failures++
      // Quickly while there are other videos to try, then every 10 seconds, for as long as
      // the live is on.
      gl?.removeCallbacks(retry)
      gl?.postDelayed(retry, if (failures <= uris.size) 1_000L else 10_000L)
    }
  }

  /** After an error: the next video (one that cannot play is skipped), or the same one again. */
  private fun playAgain() {
    val p = player ?: return
    if (uris.size > 1) p.seekToNextMediaItem()
    p.prepare()
    p.play()
  }

  /* ------------------------------- Drawing ------------------------------- */

  private fun setUpGl() {
    val d = EGL14.eglGetDisplay(EGL14.EGL_DEFAULT_DISPLAY)
    val version = IntArray(2)
    if (!EGL14.eglInitialize(d, version, 0, version, 1)) throw eglError("eglInitialize")
    display = d
    val attributes = intArrayOf(
      EGL14.EGL_RED_SIZE, 8,
      EGL14.EGL_GREEN_SIZE, 8,
      EGL14.EGL_BLUE_SIZE, 8,
      EGL14.EGL_ALPHA_SIZE, 8,
      EGL14.EGL_RENDERABLE_TYPE, EGL14.EGL_OPENGL_ES2_BIT,
      EGL14.EGL_SURFACE_TYPE, EGL14.EGL_WINDOW_BIT or EGL14.EGL_PBUFFER_BIT,
      EGL14.EGL_NONE,
    )
    val configs = arrayOfNulls<EGLConfig>(1)
    val count = IntArray(1)
    if (!EGL14.eglChooseConfig(d, attributes, 0, configs, 0, 1, count, 0) || count[0] == 0) {
      throw eglError("eglChooseConfig")
    }
    eglConfig = configs[0]
    eglContext = EGL14.eglCreateContext(
      d, eglConfig, EGL14.EGL_NO_CONTEXT, intArrayOf(EGL14.EGL_CONTEXT_CLIENT_VERSION, 2, EGL14.EGL_NONE), 0,
    )
    if (eglContext == null || eglContext == EGL14.EGL_NO_CONTEXT) throw eglError("eglCreateContext")
    idle = EGL14.eglCreatePbufferSurface(
      d, eglConfig, intArrayOf(EGL14.EGL_WIDTH, 1, EGL14.EGL_HEIGHT, 1, EGL14.EGL_NONE), 0,
    )
    if (idle == null || idle == EGL14.EGL_NO_SURFACE) throw eglError("eglCreatePbufferSurface")
    if (!makeCurrent(idle)) throw eglError("eglMakeCurrent")

    oes = Program(VERTEX, FRAGMENT_VIDEO)
    blur = Program(VERTEX, FRAGMENT_BLUR)
    if (fit == Fit.BLUR) {
      tallBlur = makeBlurTarget(BLUR_SHORT, BLUR_LONG)
      wideBlur = makeBlurTarget(BLUR_LONG, BLUR_SHORT)
    }

    val ids = IntArray(1)
    GLES20.glGenTextures(1, ids, 0)
    videoTex = ids[0]
    GLES20.glBindTexture(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, videoTex)
    textureParameters(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES20.GL_LINEAR)
    val texture = SurfaceTexture(videoTex)
    // The player's frames come in on this thread, and are taken at once, so the decoder never
    // waits on the clock.
    texture.setOnFrameAvailableListener({ onVideoFrame() }, gl)
    videoTexture = texture
    videoSurface = Surface(texture)
  }

  /** A blur texture of w × h and the framebuffer that draws into it. */
  private class Blur(val w: Int, val h: Int, val fbo: Int, val tex: Int)

  /**
   * The blurred background: the video, filling the picture, drawn small into a texture whose
   * mipmaps then give a soft, cheap blur. Its size is a power of two, as mipmaps need in GLES 2.
   */
  private fun makeBlurTarget(w: Int, h: Int): Blur {
    val ids = IntArray(1)
    GLES20.glGenTextures(1, ids, 0)
    val tex = ids[0]
    GLES20.glBindTexture(GLES20.GL_TEXTURE_2D, tex)
    GLES20.glTexImage2D(
      GLES20.GL_TEXTURE_2D, 0, GLES20.GL_RGBA, w, h, 0, GLES20.GL_RGBA, GLES20.GL_UNSIGNED_BYTE, null,
    )
    textureParameters(GLES20.GL_TEXTURE_2D, GLES20.GL_LINEAR_MIPMAP_LINEAR)
    GLES20.glGenerateMipmap(GLES20.GL_TEXTURE_2D)
    GLES20.glGenFramebuffers(1, ids, 0)
    val fbo = ids[0]
    GLES20.glBindFramebuffer(GLES20.GL_FRAMEBUFFER, fbo)
    GLES20.glFramebufferTexture2D(
      GLES20.GL_FRAMEBUFFER, GLES20.GL_COLOR_ATTACHMENT0, GLES20.GL_TEXTURE_2D, tex, 0,
    )
    val status = GLES20.glCheckFramebufferStatus(GLES20.GL_FRAMEBUFFER)
    GLES20.glBindFramebuffer(GLES20.GL_FRAMEBUFFER, 0)
    if (status != GLES20.GL_FRAMEBUFFER_COMPLETE) {
      throw IllegalStateException("framebuffer 0x" + Integer.toHexString(status))
    }
    return Blur(w, h, fbo, tex)
  }

  /** The blur texture shaped like a picture of w × h; null without a blurred background. */
  private fun blurFor(w: Int, h: Int): Blur? = if (w > h) wideBlur else tallBlur

  private fun textureParameters(target: Int, minFilter: Int) {
    GLES20.glTexParameteri(target, GLES20.GL_TEXTURE_MIN_FILTER, minFilter)
    GLES20.glTexParameteri(target, GLES20.GL_TEXTURE_MAG_FILTER, GLES20.GL_LINEAR)
    GLES20.glTexParameteri(target, GLES20.GL_TEXTURE_WRAP_S, GLES20.GL_CLAMP_TO_EDGE)
    GLES20.glTexParameteri(target, GLES20.GL_TEXTURE_WRAP_T, GLES20.GL_CLAMP_TO_EDGE)
  }

  private fun onVideoFrame() {
    val texture = videoTexture ?: return
    try {
      texture.updateTexImage()
      texture.getTransformMatrix(texMatrix)
      hasFrame = true
    } catch (_: Exception) {
      // Released meanwhile.
    }
  }

  /** On the clock: the newest video frame into the stream and the preview. */
  private fun frame() {
    val h = gl ?: return
    try {
      draw()
    } catch (_: Exception) {
      // One bad frame must not stop the clock.
    }
    val now = SystemClock.uptimeMillis()
    // A late frame is not made up for: the one after it comes a whole frame later.
    nextFrameAt = max(nextFrameAt + 1000L / max(1, fps), now + 1)
    h.postAtTime(tick, nextFrameAt)
  }

  private fun draw() {
    val hasOutput = output != EGL14.EGL_NO_SURFACE
    val hasPreview = preview != EGL14.EGL_NO_SURFACE && previewW > 0 && previewH > 0
    val hasSecond = extras.isNotEmpty()
    if (!hasOutput && !hasPreview && !hasSecond) return
    val shown = hasFrame && videoW > 0f && videoH > 0f
    if (hasOutput || hasPreview) {
      val ready = shown && outW > 0 && outH > 0
      val background = if (ready && fit == Fit.BLUR) blurFor(outW, outH) else null
      if (background != null) {
        makeCurrent(if (hasOutput) output else preview)
        drawBlurSource(background, outW, outH)
      }
      if (hasOutput) drawTo(output, outW, outH, ready, background)
      if (hasPreview && !drawTo(preview, previewW, previewH, ready, background)) dropPreview()
    }
    for (e in extras.values) {
      // Its own background, laid out in its own proportions.
      val background = if (shown && fit == Fit.BLUR) blurFor(e.w, e.h) else null
      if (background != null) {
        makeCurrent(e.egl)
        drawBlurSource(background, e.w, e.h)
      }
      drawTo(e.egl, e.w, e.h, shown, background)
    }
  }

  /** Draws the picture on [target]; false when the surface is gone. */
  private fun drawTo(target: EGLSurface, w: Int, h: Int, ready: Boolean, background: Blur?): Boolean {
    if (!makeCurrent(target)) return false
    GLES20.glBindFramebuffer(GLES20.GL_FRAMEBUFFER, 0)
    GLES20.glViewport(0, 0, w, h)
    GLES20.glClearColor(0f, 0f, 0f, 1f)
    GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT)
    if (ready) {
      when (fit) {
        Fit.BLUR -> {
          if (background != null) drawBlurBackground(background, w, h)
          drawVideo(w, h, cover = false)
        }
        Fit.FILL -> drawVideo(w, h, cover = true)
        Fit.WHOLE -> drawVideo(w, h, cover = false)
      }
    }
    return EGL14.eglSwapBuffers(display, target)
  }

  /**
   * The video, centred, as large as fits ([cover] false) or as small as covers ([cover] true)
   * a picture of w × h; what falls outside is cut off by the viewport.
   */
  private fun drawVideo(w: Int, h: Int, cover: Boolean) {
    val p = oes ?: return
    val scale = if (cover) max(w / videoW, h / videoH) else min(w / videoW, h / videoH)
    GLES20.glUseProgram(p.id)
    GLES20.glActiveTexture(GLES20.GL_TEXTURE0)
    GLES20.glBindTexture(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, videoTex)
    GLES20.glUniform1i(p.sTex, 0)
    quad(p, videoW * scale / w, videoH * scale / h, texMatrix)
  }

  /**
   * The video covering a picture of w × h, small, into [target]'s texture and its mipmaps. It is
   * drawn back over the whole picture later, so it is laid out in the picture's proportions.
   */
  private fun drawBlurSource(target: Blur, w: Int, h: Int) {
    GLES20.glBindFramebuffer(GLES20.GL_FRAMEBUFFER, target.fbo)
    GLES20.glViewport(0, 0, target.w, target.h)
    drawVideo(w, h, cover = true)
    GLES20.glBindFramebuffer(GLES20.GL_FRAMEBUFFER, 0)
    GLES20.glBindTexture(GLES20.GL_TEXTURE_2D, target.tex)
    GLES20.glGenerateMipmap(GLES20.GL_TEXTURE_2D)
  }

  private fun drawBlurBackground(source: Blur, w: Int, h: Int) {
    val p = blur ?: return
    GLES20.glUseProgram(p.id)
    GLES20.glActiveTexture(GLES20.GL_TEXTURE0)
    GLES20.glBindTexture(GLES20.GL_TEXTURE_2D, source.tex)
    GLES20.glUniform1i(p.sTex, 0)
    // Mipmap level 3 (32 × 64 texels), whatever size it is drawn at, and taps 1.5 texels apart.
    val scale = max(w.toDouble() / source.w, h.toDouble() / source.h)
    GLES20.glUniform1f(p.uBias, (BLUR_LEVEL + log2(scale)).toFloat())
    GLES20.glUniform2f(p.uStep, 1.5f * 8f / source.w, 1.5f * 8f / source.h)
    GLES20.glUniform1f(p.uDim, BLUR_DIM)
    quad(p, 1f, 1f, identity)
  }

  private fun quad(p: Program, sx: Float, sy: Float, matrix: FloatArray) {
    position.clear()
    position.put(floatArrayOf(-sx, -sy, sx, -sy, -sx, sy, sx, sy))
    position.position(0)
    GLES20.glUniformMatrix4fv(p.uTexMatrix, 1, false, matrix, 0)
    GLES20.glEnableVertexAttribArray(p.aPos)
    GLES20.glVertexAttribPointer(p.aPos, 2, GLES20.GL_FLOAT, false, 0, position)
    GLES20.glEnableVertexAttribArray(p.aTex)
    GLES20.glVertexAttribPointer(p.aTex, 2, GLES20.GL_FLOAT, false, 0, corners)
    GLES20.glDrawArrays(GLES20.GL_TRIANGLE_STRIP, 0, 4)
  }

  /* ------------------------------- Surfaces ------------------------------- */

  private fun makeCurrent(surface: EGLSurface): Boolean =
    EGL14.eglMakeCurrent(display, surface, surface, eglContext)

  private fun windowSurface(surface: Surface): EGLSurface {
    val s = EGL14.eglCreateWindowSurface(display, eglConfig, surface, intArrayOf(EGL14.EGL_NONE), 0)
    if (s == null || s == EGL14.EGL_NO_SURFACE) throw eglError("eglCreateWindowSurface")
    // Never wait for the consumer: a frame it has not taken yet is replaced by the newer one.
    if (makeCurrent(s)) EGL14.eglSwapInterval(display, 0)
    makeCurrent(idle)
    return s
  }

  private fun attachOutput(texture: SurfaceTexture) {
    detachOutput()
    val s = Surface(texture)
    outputSurface = s
    output = windowSurface(s)
  }

  private fun detachOutput() {
    if (output != EGL14.EGL_NO_SURFACE) {
      makeCurrent(idle)
      EGL14.eglDestroySurface(display, output)
      output = EGL14.EGL_NO_SURFACE
    }
    outputSurface?.release()
    outputSurface = null
  }

  /** A mirror's stream starts: its picture of w × h is drawn on [texture] from now on. */
  private fun attachSecond(mirror: Any, texture: SurfaceTexture, w: Int, h: Int) {
    // The mirror's stream may connect first: the player then starts with it.
    begin()
    var failure: Throwable? = null
    onGl(wait = true) {
      detachSecondNow(mirror)
      val s = Surface(texture)
      try {
        extras[mirror] = Extra(s, windowSurface(s), w, h)
      } catch (e: Throwable) {
        s.release()
        failure = e
      }
    }
    failure?.let { throw IllegalStateException(it.message ?: "second video output", it) }
  }

  /** A mirror's stream stops; returns once nothing draws on its surface. */
  private fun detachSecond(mirror: Any) = onGl(wait = true) { detachSecondNow(mirror) }

  private fun detachSecondNow(mirror: Any) {
    val e = extras.remove(mirror) ?: return
    makeCurrent(idle)
    EGL14.eglDestroySurface(display, e.egl)
    e.surface.release()
  }

  private fun setPreview(texture: SurfaceTexture?, w: Int, h: Int, wait: Boolean) {
    onGl(wait) {
      if (texture != null && texture === previewOf) {
        previewW = w
        previewH = h
        return@onGl
      }
      dropPreview()
      if (texture == null || display == EGL14.EGL_NO_DISPLAY) return@onGl
      try {
        val s = Surface(texture)
        previewSurface = s
        previewOf = texture
        previewW = w
        previewH = h
        preview = windowSurface(s)
      } catch (_: Exception) {
        dropPreview()
      }
    }
  }

  private fun dropPreview() {
    if (preview != EGL14.EGL_NO_SURFACE) {
      makeCurrent(idle)
      EGL14.eglDestroySurface(display, preview)
      preview = EGL14.EGL_NO_SURFACE
    }
    previewSurface?.release()
    previewSurface = null
    previewOf = null
  }

  private fun tearDown() {
    gl?.removeCallbacksAndMessages(null)
    player?.let {
      it.removeListener(listener)
      it.release()
    }
    player = null
    virtualDisplay?.release()
    virtualDisplay = null
    screen?.unregisterCallback(screenEnded)
    if (display == EGL14.EGL_NO_DISPLAY) return
    detachOutput()
    for (mirror in extras.keys.toList()) detachSecondNow(mirror)
    dropPreview()
    videoSurface?.release()
    videoSurface = null
    videoTexture?.release()
    videoTexture = null
    if (makeCurrent(idle)) {
      GLES20.glDeleteTextures(1, intArrayOf(videoTex), 0)
      for (b in listOfNotNull(tallBlur, wideBlur)) {
        GLES20.glDeleteTextures(1, intArrayOf(b.tex), 0)
        GLES20.glDeleteFramebuffers(1, intArrayOf(b.fbo), 0)
      }
      tallBlur = null
      wideBlur = null
      oes?.let { GLES20.glDeleteProgram(it.id) }
      blur?.let { GLES20.glDeleteProgram(it.id) }
    }
    EGL14.eglMakeCurrent(display, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_CONTEXT)
    if (idle != EGL14.EGL_NO_SURFACE) EGL14.eglDestroySurface(display, idle)
    if (eglContext != EGL14.EGL_NO_CONTEXT) EGL14.eglDestroyContext(display, eglContext)
    EGL14.eglReleaseThread()
    // Android counts the eglInitialize() calls on a display: this does not end the library's.
    EGL14.eglTerminate(display)
    idle = EGL14.EGL_NO_SURFACE
    eglContext = EGL14.EGL_NO_CONTEXT
    display = EGL14.EGL_NO_DISPLAY
  }

  /**
   * Another stream's source: this same video, fitted into that stream's size. There may be
   * several (a dual live's horizontal copy, a copy for Facebook). The video plays while any
   * stream needs it, and ends with this source's own release().
   */
  fun mirror(): VideoSource = Mirror(this)

  private class Mirror(private val owner: VideoFileSource) : VideoSource() {
    @Volatile private var on = false

    override fun create(width: Int, height: Int, fps: Int, rotation: Int): Boolean {
      require(width % 2 == 0 && height % 2 == 0) { "width and height must be even" }
      return true
    }

    override fun start(surfaceTexture: SurfaceTexture) {
      this.surfaceTexture = surfaceTexture
      if (on) return
      val turned = rotation == 90 || rotation == 270
      val w = if (turned) height else width
      val h = if (turned) width else height
      surfaceTexture.setDefaultBufferSize(w, h)
      owner.attachSecond(this, surfaceTexture, w, h)
      on = true
    }

    override fun stop() {
      on = false
      owner.detachSecond(this)
    }

    override fun release() = stop()

    override fun isRunning(): Boolean = on

    override fun getOrientationConfig(): OrientationConfig {
      val isPortrait = (rotation == 90 || rotation == 270) != (height > width)
      return OrientationConfig(cameraOrientation = 0, isPortrait = isPortrait, forced = OrientationForced.NONE)
    }
  }

  private fun eglError(what: String) =
    IllegalStateException("$what failed: 0x" + Integer.toHexString(EGL14.eglGetError()))

  private class Program(vertex: String, fragment: String) {
    val id: Int = GLES20.glCreateProgram()
    val aPos: Int
    val aTex: Int
    val uTexMatrix: Int
    val sTex: Int
    val uStep: Int
    val uBias: Int
    val uDim: Int

    init {
      GLES20.glAttachShader(id, shader(GLES20.GL_VERTEX_SHADER, vertex))
      GLES20.glAttachShader(id, shader(GLES20.GL_FRAGMENT_SHADER, fragment))
      GLES20.glLinkProgram(id)
      val ok = IntArray(1)
      GLES20.glGetProgramiv(id, GLES20.GL_LINK_STATUS, ok, 0)
      if (ok[0] == 0) throw IllegalStateException("link: " + GLES20.glGetProgramInfoLog(id))
      aPos = GLES20.glGetAttribLocation(id, "aPos")
      aTex = GLES20.glGetAttribLocation(id, "aTex")
      uTexMatrix = GLES20.glGetUniformLocation(id, "uTexMatrix")
      sTex = GLES20.glGetUniformLocation(id, "sTex")
      uStep = GLES20.glGetUniformLocation(id, "uStep")
      uBias = GLES20.glGetUniformLocation(id, "uBias")
      uDim = GLES20.glGetUniformLocation(id, "uDim")
    }

    private fun shader(type: Int, source: String): Int {
      val s = GLES20.glCreateShader(type)
      GLES20.glShaderSource(s, source)
      GLES20.glCompileShader(s)
      val ok = IntArray(1)
      GLES20.glGetShaderiv(s, GLES20.GL_COMPILE_STATUS, ok, 0)
      if (ok[0] == 0) throw IllegalStateException("shader: " + GLES20.glGetShaderInfoLog(s))
      return s
    }
  }

  companion object {
    private const val WAIT_MS = 3_000L
    // A screen live copies the screen with its short side this many pixels.
    private const val SCREEN_SHORT = 720
    // The blur textures' sides: 256 × 512 for an upright picture, 512 × 256 for a wide one.
    private const val BLUR_SHORT = 256
    private const val BLUR_LONG = 512
    private const val BLUR_LEVEL = 3.0
    // The blurred background is darker, so the video in front stands out.
    private const val BLUR_DIM = 0.55f

    private const val VERTEX = """
      uniform mat4 uTexMatrix;
      attribute vec4 aPos;
      attribute vec4 aTex;
      varying vec2 vTex;
      void main() {
        gl_Position = aPos;
        vTex = (uTexMatrix * aTex).xy;
      }
    """

    private const val FRAGMENT_VIDEO = """
      #extension GL_OES_EGL_image_external : require
      precision mediump float;
      uniform samplerExternalOES sTex;
      varying vec2 vTex;
      void main() {
        gl_FragColor = texture2D(sTex, vTex);
      }
    """

    // Nine taps of a small Gaussian over a high mipmap level.
    private const val FRAGMENT_BLUR = """
      precision mediump float;
      uniform sampler2D sTex;
      uniform vec2 uStep;
      uniform float uBias;
      uniform float uDim;
      varying vec2 vTex;
      vec3 at(vec2 d) {
        return texture2D(sTex, vTex + d * uStep, uBias).rgb;
      }
      void main() {
        vec3 c = at(vec2(0.0)) * 0.25
          + (at(vec2(1.0, 0.0)) + at(vec2(-1.0, 0.0)) + at(vec2(0.0, 1.0)) + at(vec2(0.0, -1.0))) * 0.125
          + (at(vec2(1.0, 1.0)) + at(vec2(-1.0, 1.0)) + at(vec2(1.0, -1.0)) + at(vec2(-1.0, -1.0))) * 0.0625;
        gl_FragColor = vec4(c * uDim, 1.0);
      }
    """

    private fun floats(n: Int): FloatBuffer =
      ByteBuffer.allocateDirect(n * 4).order(ByteOrder.nativeOrder()).asFloatBuffer()

    // The live screen's preview: one at a time, and the source that draws on it.
    private val lock = Any()
    private var active: VideoFileSource? = null
    private var shownOn: SurfaceTexture? = null
    private var shownW = 0
    private var shownH = 0

    /** The preview view's surface is ready, or has a new size (main thread). */
    fun showOn(texture: SurfaceTexture, width: Int, height: Int) {
      val source = synchronized(lock) {
        shownOn = texture
        shownW = width
        shownH = height
        active
      }
      source?.setPreview(texture, width, height, wait = false)
    }

    /** The preview view's surface goes: returns once nothing draws on it any more. */
    fun hideFrom(texture: SurfaceTexture) {
      val source = synchronized(lock) {
        if (shownOn !== texture) return
        shownOn = null
        active
      }
      source?.setPreview(null, 0, 0, wait = true)
    }
  }
}
