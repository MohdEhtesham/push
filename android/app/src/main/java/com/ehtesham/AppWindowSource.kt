package com.ehtesham

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.SurfaceTexture
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.os.Looper
import android.os.SystemClock
import android.view.PixelCopy
import android.view.Surface
import android.view.View
import android.view.Window
import androidx.annotation.RequiresApi
import com.pedro.encoder.input.sources.OrientationConfig
import com.pedro.encoder.input.sources.OrientationForced
import com.pedro.encoder.input.sources.video.VideoSource
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * The picture of the live stream: this app's own window, copied a number of times a second.
 *
 * Only the app's window is copied, never the phone's screen: notifications, the status bar,
 * dialogs and other apps never reach the stream, and Android asks no screen-capture permission.
 * The window is scaled to fit the stream with its own proportions; the rest is filled with the
 * background colour.
 *
 * While the app is not on screen (another app or a call in front, or the screen off), Android
 * draws nothing, so there is nothing to copy: the app then draws its views itself, fewer times
 * a second, and the live goes on moving (LiveStreamModule keeps React Native updating them).
 *
 * Two clocks run on one thread: the copies of the window, [captureFps] a second, and the frames
 * for the encoder, at the stream's own frame rate, each drawing the last whole copy. The frames
 * go through a queue that keeps only the newest one, so a slow phone sends fewer frames, each on
 * time, and the picture never falls behind the sound. (The library's own "force render" queues
 * extra frames with no limit instead: tested, the picture ended up minutes behind.)
 *
 * For YouTube's dual format, mirror() gives a second source for a second stream: the same copies
 * of the window, fitted into that stream's own size (the horizontal copy of a vertical live).
 * One thread makes one copy for both and draws both streams' frames from it, so they show the
 * same moment; it runs while either stream does, so one stream starting over after a lost
 * connection does not stop the other's picture.
 */
@RequiresApi(Build.VERSION_CODES.O)
class AppWindowSource(
  private val window: () -> Window?,
  private val background: Int,
  private val captureFps: Int,
) : VideoSource() {

  private val main = Handler(Looper.getMainLooper())
  private val lock = Any()
  // The thread that copies the window and draws the frames, while a stream draws (guarded by
  // lock, as are the ones below).
  private var worker: Worker? = null
  private var users = 0
  // The last copy of a worker that has ended: the next one starts with it, so a stream that
  // starts over (after a lost connection) does not begin with an empty picture.
  private var lastShown: Bitmap? = null
  // This source's own stream's picture, while that stream runs.
  @Volatile private var own: Output? = null

  /** One stream's picture: its surface, its size, and when its next frame is due. */
  private class Output(val surface: Surface, val width: Int, val height: Int, val fps: Int) {
    var nextFrameAt = SystemClock.uptimeMillis()
    // On the worker's thread only.
    var on = true
    val dst = Rect()
  }

  /** One thread and its copies of the window, from the first stream that draws to the last. */
  private class Worker(first: Bitmap?) {
    val thread = HandlerThread("AppWindowSource").also { it.start() }
    val handler = Handler(thread.looper)
    // False once it ends: a copy that comes back late is then dropped.
    @Volatile var alive = true
    // On this thread only.
    val outputs = mutableListOf<Output>()
    var capturing = false
    val paint = Paint(Paint.FILTER_BITMAP_FLAG)
    // The last whole copy, drawn on every frame, and the one the next copy is written into.
    // Only this thread swaps them; the main thread only makes a new spare of a new size.
    @Volatile var shown: Bitmap? = first
    @Volatile var spare: Bitmap? = null
  }

  override fun create(width: Int, height: Int, fps: Int, rotation: Int): Boolean {
    require(width % 2 == 0 && height % 2 == 0) { "width and height must be even" }
    return true
  }

  override fun start(surfaceTexture: SurfaceTexture) {
    this.surfaceTexture = surfaceTexture
    if (own != null) return
    own = attach(surfaceTexture, width, height, rotation, fps)
  }

  override fun stop() {
    val o = own ?: return
    own = null
    detach(o)
  }

  override fun release() {
    synchronized(lock) { lastShown = null }
  }

  override fun isRunning(): Boolean = own != null

  override fun getOrientationConfig(): OrientationConfig = orientationOf(width, height, rotation)

  /**
   * A second stream's source: these same copies of the window, fitted into that stream's size.
   * It draws while its own stream runs, whether or not this source's stream does.
   */
  fun mirror(): VideoSource = Mirror()

  private inner class Mirror : VideoSource() {
    @Volatile private var out: Output? = null

    override fun create(width: Int, height: Int, fps: Int, rotation: Int): Boolean {
      require(width % 2 == 0 && height % 2 == 0) { "width and height must be even" }
      return true
    }

    override fun start(surfaceTexture: SurfaceTexture) {
      this.surfaceTexture = surfaceTexture
      if (out != null) return
      out = attach(surfaceTexture, width, height, rotation, fps)
    }

    override fun stop() {
      val o = out ?: return
      out = null
      detach(o)
    }

    override fun release() = stop()

    override fun isRunning(): Boolean = out != null

    override fun getOrientationConfig(): OrientationConfig = orientationOf(width, height, rotation)
  }

  /** Starts drawing frames on [texture], in the size its stream was set up with. */
  private fun attach(texture: SurfaceTexture, width: Int, height: Int, rotation: Int, fps: Int): Output {
    // As the library's screen source: a portrait stream is set up turned by 90 degrees.
    val turned = rotation == 90 || rotation == 270
    val w = if (turned) height else width
    val h = if (turned) width else height
    texture.setDefaultBufferSize(w, h)
    val o = Output(Surface(texture), w, h, max(1, fps))
    val k = synchronized(lock) {
      users++
      worker ?: Worker(lastShown).also {
        worker = it
        lastShown = null
      }
    }
    k.handler.post {
      k.outputs.add(o)
      if (!k.capturing) {
        k.capturing = true
        capture(k)
      }
      frame(k, o)
    }
    return o
  }

  /** Stops drawing on [o]; returns once nothing draws there. The thread ends with the last one. */
  private fun detach(o: Output) {
    var last = false
    val k = synchronized(lock) {
      val k = worker
      users = max(0, users - 1)
      if (users == 0 && k != null) {
        last = true
        k.alive = false
        worker = null
        lastShown = k.shown
      }
      k
    }
    if (k == null) {
      o.surface.release()
      return
    }
    val done = CountDownLatch(1)
    val posted = k.handler.post {
      o.on = false
      k.outputs.remove(o)
      // On the worker's thread: no frame is being drawn on it now.
      o.surface.release()
      if (last) k.thread.quitSafely()
      done.countDown()
    }
    if (posted) done.await(500, TimeUnit.MILLISECONDS) else o.surface.release()
  }

  /** On the worker's thread: one frame for [o], then the next one a frame later. */
  private fun frame(k: Worker, o: Output) {
    if (!o.on) return
    draw(k, o)
    val now = SystemClock.uptimeMillis()
    // A late frame is not made up for: the one after it comes a whole frame later.
    o.nextFrameAt = max(o.nextFrameAt + 1000L / o.fps, now + 1)
    k.handler.postAtTime({ frame(k, o) }, o.nextFrameAt)
  }

  /** On the worker's thread: asks for the next copy, from the main thread, where the window lives. */
  private fun capture(k: Worker) {
    if (!k.alive) return
    val started = SystemClock.uptimeMillis()
    val sizes = k.outputs.map { it.width to it.height }
    main.post { request(k, started, sizes) }
  }

  private fun next(k: Worker, started: Long, fps: Int = captureFps) {
    if (!k.alive) return
    val wait = 1000L / fps - (SystemClock.uptimeMillis() - started)
    k.handler.postDelayed({ capture(k) }, max(5L, wait))
  }

  /**
   * On the main thread: a copy of the window, large enough for the largest of the streams'
   * pictures ([sizes]). The copy comes back on the worker's thread.
   */
  private fun request(k: Worker, started: Long, sizes: List<Pair<Int, Int>>) {
    if (!k.alive) return
    val w = window()
    val view = w?.peekDecorView()
    if (sizes.isEmpty() || w == null || view == null || !view.isAttachedToWindow ||
      view.width == 0 || view.height == 0
    ) {
      k.handler.post { next(k, started) }
      return
    }
    val scale = sizes.maxOf { (ow, oh) -> min(ow.toFloat() / view.width, oh.toFloat() / view.height) }
    val bw = max(2, (view.width * scale).roundToInt())
    val bh = max(2, (view.height * scale).roundToInt())
    var b = k.spare
    if (b == null || b.width != bw || b.height != bh) {
      b = Bitmap.createBitmap(bw, bh, Bitmap.Config.ARGB_8888)
      k.spare = b
    }
    val copy = b
    if (view.windowVisibility != View.VISIBLE) {
      val drawn = drawViews(view, copy)
      k.handler.post {
        if (k.alive && drawn) {
          k.spare = k.shown
          k.shown = copy
        }
        next(k, started, OFFSCREEN_FPS)
      }
      return
    }
    try {
      PixelCopy.request(w, copy, { result ->
        if (k.alive && result == PixelCopy.SUCCESS) {
          k.spare = k.shown
          k.shown = copy
        }
        next(k, started)
      }, k.handler)
    } catch (_: IllegalArgumentException) {
      // The window has no surface yet, or no longer.
      k.handler.post { next(k, started) }
    }
  }

  /**
   * On the main thread, while the window is not on screen: its views drawn by the app itself
   * into [into], scaled to it. False if they could not be drawn (the live then keeps the last
   * picture).
   */
  private fun drawViews(view: View, into: Bitmap): Boolean =
    try {
      // Android no longer lays out a window that is out of sight: what asked for it is laid out
      // here, as Android would, at the window's own size.
      if (view.isLayoutRequested) {
        view.measure(
          View.MeasureSpec.makeMeasureSpec(view.width, View.MeasureSpec.EXACTLY),
          View.MeasureSpec.makeMeasureSpec(view.height, View.MeasureSpec.EXACTLY),
        )
        view.layout(view.left, view.top, view.right, view.bottom)
      }
      val canvas = Canvas(into)
      canvas.drawColor(background)
      canvas.scale(into.width.toFloat() / view.width, into.height.toFloat() / view.height)
      view.draw(canvas)
      true
    } catch (_: Exception) {
      // A view that cannot be drawn this way (a picture held in graphics memory, for one).
      false
    }

  /**
   * On the worker's thread: the last copy, fitted into [o]'s picture and centred. Without a copy
   * yet, the frame is only the background colour.
   */
  private fun draw(k: Worker, o: Output) {
    val canvas = try {
      o.surface.lockHardwareCanvas()
    } catch (_: Exception) {
      return
    }
    try {
      canvas.drawColor(background)
      val b = k.shown
      if (b != null) {
        // The copy is made for the largest picture: it fits that one exactly (scale 1).
        val s = min(o.width.toFloat() / b.width, o.height.toFloat() / b.height)
        val dw = (b.width * s).roundToInt()
        val dh = (b.height * s).roundToInt()
        val left = (o.width - dw) / 2
        val top = (o.height - dh) / 2
        o.dst.set(left, top, left + dw, top + dh)
        canvas.drawBitmap(b, null, o.dst, k.paint)
      }
    } finally {
      try {
        o.surface.unlockCanvasAndPost(canvas)
      } catch (_: Exception) {
        // The stream is stopping and its surface is gone.
      }
    }
  }

  private fun orientationOf(width: Int, height: Int, rotation: Int): OrientationConfig {
    val isPortrait = (rotation == 90 || rotation == 270) != (height > width)
    return OrientationConfig(cameraOrientation = 0, isPortrait = isPortrait, forced = OrientationForced.NONE)
  }

  private companion object {
    /**
     * Copies a second while the app draws its views itself (out of sight): on the main thread,
     * so fewer; a recitation's verses and pages change far more slowly than that.
     */
    const val OFFSCREEN_FPS = 8
  }
}
