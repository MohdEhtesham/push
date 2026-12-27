package com.ehtesham

import android.content.Context
import android.graphics.Bitmap
import android.graphics.RectF
import android.media.AudioFormat
import android.media.MediaCodec
import android.media.MediaCodecInfo
import android.media.MediaCodecList
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMuxer
import android.net.Uri
import android.opengl.EGL14
import android.opengl.EGLConfig
import android.opengl.EGLContext
import android.opengl.EGLDisplay
import android.opengl.EGLExt
import android.opengl.EGLSurface
import android.opengl.GLES20
import android.opengl.GLUtils
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.view.Surface
import androidx.annotation.RequiresApi
import java.io.FileDescriptor
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.FloatBuffer
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import kotlin.math.max
import kotlin.math.min

/** Thrown when the user stopped the work. */
class StoryStopped : Exception("stopped")

/**
 * Makes a story's video file (MP4: H.264 and AAC) from its picture (StoryScene) and its sound
 * (StorySound), with the phone's own encoders: as fast as the phone can, not in real time, and
 * nothing of it is shown or played meanwhile. The sound is made first and kept in memory (about
 * 1.2 MB a minute); the frames then follow, and both are written in turn.
 */
@RequiresApi(Build.VERSION_CODES.Q)
object StoryEncoder {
  const val FPS = 30
  private const val VIDEO = MediaFormat.MIMETYPE_VIDEO_AVC
  private const val AUDIO = MediaFormat.MIMETYPE_AUDIO_AAC
  private const val AUDIO_BITRATE = 160_000

  private fun videoFormat(width: Int, height: Int) =
    MediaFormat.createVideoFormat(VIDEO, width, height).apply {
      setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatSurface)
      // Slow pictures with sharp letters: 6 Mbit/s for full HD is plenty.
      setInteger(MediaFormat.KEY_BIT_RATE, width * height / 1000 * 2900)
      setInteger(MediaFormat.KEY_FRAME_RATE, FPS)
      setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, 2)
    }

  /** Full HD where the phone's encoder can, else HD: width and height. */
  fun size(portrait: Boolean): Pair<Int, Int> {
    val codecs = MediaCodecList(MediaCodecList.REGULAR_CODECS)
    val sizes = if (portrait) listOf(1080 to 1920, 720 to 1280) else listOf(1920 to 1080, 1280 to 720)
    return sizes.firstOrNull { (w, h) -> codecs.findEncoderForFormat(videoFormat(w, h)) != null } ?: sizes.last()
  }

  /** Writes the video into `out`. `progress` hears 0..1; StoryStopped once `stopped` says so. */
  fun make(
    scene: StoryScene,
    sound: StorySound,
    out: FileDescriptor,
    stopped: () -> Boolean,
    progress: (Float) -> Unit,
  ) {
    val audio = encode(sound, stopped) { progress(it * 0.1f) }
    val muxer = MediaMuxer(out, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
    try {
      val writer = Writer(muxer, audio)
      frames(scene, sound.seconds, writer, stopped) { progress(0.1f + it * 0.9f) }
      writer.finish()
    } finally {
      try {
        muxer.release()
      } catch (_: Exception) {
        // Stopped before anything was written.
      }
    }
  }

  // ---- The sound

  private class Sample(val data: ByteArray, val at: Long, val flags: Int)
  private class Audio(val format: MediaFormat, val samples: List<Sample>)

  private fun encode(sound: StorySound, stopped: () -> Boolean, progress: (Float) -> Unit): Audio {
    val format = MediaFormat.createAudioFormat(AUDIO, StorySound.RATE, 2).apply {
      setInteger(MediaFormat.KEY_AAC_PROFILE, MediaCodecInfo.CodecProfileLevel.AACObjectLC)
      setInteger(MediaFormat.KEY_BIT_RATE, AUDIO_BITRATE)
      setInteger(MediaFormat.KEY_MAX_INPUT_SIZE, BLOCK * 4)
    }
    val codec = MediaCodec.createEncoderByType(AUDIO)
    try {
      codec.configure(format, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE)
      codec.start()
      val samples = ArrayList<Sample>()
      var made: MediaFormat? = null
      val info = MediaCodec.BufferInfo()
      val block = ShortArray(BLOCK * 2)
      var given = 0L
      var allGiven = false
      while (true) {
        if (stopped()) throw StoryStopped()
        if (!allGiven) {
          val i = codec.dequeueInputBuffer(5_000)
          if (i >= 0) {
            val b = codec.getInputBuffer(i)!!.order(ByteOrder.nativeOrder())
            b.clear()
            val room = min(block.size, b.remaining() / 2) and 1.inv()
            val chunk = if (room == block.size) block else ShortArray(room)
            val n = sound.read(chunk)
            b.asShortBuffer().put(chunk, 0, n * 2)
            allGiven = n == 0
            codec.queueInputBuffer(
              i, 0, n * 4, given * 1_000_000 / StorySound.RATE,
              if (allGiven) MediaCodec.BUFFER_FLAG_END_OF_STREAM else 0,
            )
            given += n
            progress(given.toFloat() / sound.frames)
          }
        }
        var end = false
        while (true) {
          val o = codec.dequeueOutputBuffer(info, if (allGiven) 10_000 else 0)
          if (o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
            made = codec.outputFormat
          } else if (o >= 0) {
            if (info.size > 0 && info.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG == 0) {
              val b = codec.getOutputBuffer(o)!!
              b.position(info.offset).limit(info.offset + info.size)
              samples.add(Sample(ByteArray(info.size).also { b.get(it) }, max(0, info.presentationTimeUs), info.flags))
            }
            codec.releaseOutputBuffer(o, false)
            if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) {
              end = true
              break
            }
          } else {
            break
          }
        }
        if (end) return Audio(made ?: throw IllegalStateException("No sound format"), samples)
      }
    } finally {
      codec.release()
    }
  }

  /** Writes the frames as they come, and before each the sound up to it. */
  private class Writer(private val muxer: MediaMuxer, private val audio: Audio) {
    private var video = -1
    private var sound = -1
    private var next = 0
    private var started = false
    private val info = MediaCodec.BufferInfo()

    fun start(format: MediaFormat) {
      video = muxer.addTrack(format)
      sound = muxer.addTrack(audio.format)
      muxer.start()
      started = true
    }

    fun frame(b: ByteBuffer, i: MediaCodec.BufferInfo) {
      soundUpTo(i.presentationTimeUs)
      muxer.writeSampleData(video, b, i)
    }

    private fun soundUpTo(at: Long) {
      while (next < audio.samples.size && audio.samples[next].at <= at) {
        val s = audio.samples[next++]
        info.set(0, s.data.size, s.at, s.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM.inv())
        muxer.writeSampleData(sound, ByteBuffer.wrap(s.data), info)
      }
    }

    fun finish() {
      check(started) { "No picture was made" }
      soundUpTo(Long.MAX_VALUE)
      muxer.stop()
    }
  }

  // ---- The picture

  private fun frames(
    scene: StoryScene,
    seconds: Double,
    writer: Writer,
    stopped: () -> Boolean,
    progress: (Float) -> Unit,
  ) {
    val codec = MediaCodec.createEncoderByType(VIDEO)
    // The encoder's output is taken on a thread of its own: this one waits in eglSwapBuffers()
    // whenever the encoder has enough frames to do.
    val thread = HandlerThread("StoryEncoder").also { it.start() }
    val ended = CountDownLatch(1)
    var failure: Throwable? = null
    val lock = Any()
    fun failed() = synchronized(lock) { failure }
    fun fail(e: Throwable) {
      synchronized(lock) { if (failure == null) failure = e }
      ended.countDown()
    }
    var surface: Surface? = null
    var gl: Gl? = null
    try {
      codec.setCallback(
        object : MediaCodec.Callback() {
          override fun onInputBufferAvailable(c: MediaCodec, index: Int) {}

          override fun onOutputBufferAvailable(c: MediaCodec, index: Int, info: MediaCodec.BufferInfo) {
            try {
              val config = info.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG != 0
              if (info.size > 0 && !config && failed() == null) writer.frame(c.getOutputBuffer(index)!!, info)
              c.releaseOutputBuffer(index, false)
              if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) ended.countDown()
            } catch (e: Exception) {
              // A full phone, or the encoder already let go after a stop.
              fail(e)
            }
          }

          override fun onOutputFormatChanged(c: MediaCodec, format: MediaFormat) {
            try {
              writer.start(format)
            } catch (e: Exception) {
              fail(e)
            }
          }

          override fun onError(c: MediaCodec, e: MediaCodec.CodecException) = fail(e)
        },
        Handler(thread.looper),
      )
      codec.configure(videoFormat(scene.width, scene.height), null, null, MediaCodec.CONFIGURE_FLAG_ENCODE)
      val input = codec.createInputSurface().also { surface = it }
      codec.start()
      val painter = Gl(input, scene.width, scene.height).also { gl = it }
      val count = (seconds * FPS).toInt()
      for (n in 0 until count) {
        if (stopped()) throw StoryStopped()
        failed()?.let { throw it }
        painter.begin()
        scene.paint(n.toDouble() / FPS, painter)
        painter.end(n * 1_000_000_000L / FPS)
        if (n % FPS == 0) progress(n.toFloat() / count)
      }
      codec.signalEndOfInputStream()
      if (!ended.await(30, TimeUnit.SECONDS)) throw IllegalStateException("The encoder did not finish")
      failed()?.let { throw it }
      progress(1f)
    } finally {
      // No more output after this, so nothing is written once the file is closed.
      try {
        codec.stop()
      } catch (_: Exception) {
      }
      thread.quitSafely()
      thread.join(2_000)
      gl?.release()
      codec.release()
      surface?.release()
    }
  }

  /** Draws bitmaps onto the encoder's surface with OpenGL ES 2; all on one thread. */
  private class Gl(surface: Surface, private val width: Int, private val height: Int) : StoryScene.Painter {
    private var display: EGLDisplay = EGL14.EGL_NO_DISPLAY
    private var context: EGLContext = EGL14.EGL_NO_CONTEXT
    private var target: EGLSurface = EGL14.EGL_NO_SURFACE
    private val textures = HashMap<Bitmap, Int>()
    private var program = 0
    private var aPlace = 0
    private var aPart = 0
    private var uAlpha = 0
    private val place = floats(8)
    private val part = floats(8)

    init {
      try {
        open(surface)
      } catch (e: Exception) {
        release()
        throw e
      }
    }

    private fun floats(n: Int): FloatBuffer =
      ByteBuffer.allocateDirect(n * 4).order(ByteOrder.nativeOrder()).asFloatBuffer()

    private fun open(surface: Surface) {
      display = EGL14.eglGetDisplay(EGL14.EGL_DEFAULT_DISPLAY)
      val version = IntArray(2)
      if (!EGL14.eglInitialize(display, version, 0, version, 1)) throw broken("eglInitialize")
      val wanted = intArrayOf(
        EGL14.EGL_RED_SIZE, 8, EGL14.EGL_GREEN_SIZE, 8, EGL14.EGL_BLUE_SIZE, 8, EGL14.EGL_ALPHA_SIZE, 8,
        EGL14.EGL_RENDERABLE_TYPE, EGL14.EGL_OPENGL_ES2_BIT, EGLExt.EGL_RECORDABLE_ANDROID, 1, EGL14.EGL_NONE,
      )
      val configs = arrayOfNulls<EGLConfig>(1)
      val found = IntArray(1)
      if (!EGL14.eglChooseConfig(display, wanted, 0, configs, 0, 1, found, 0) || found[0] == 0) {
        throw broken("eglChooseConfig")
      }
      context = EGL14.eglCreateContext(
        display, configs[0], EGL14.EGL_NO_CONTEXT,
        intArrayOf(EGL14.EGL_CONTEXT_CLIENT_VERSION, 2, EGL14.EGL_NONE), 0,
      )
      if (context == EGL14.EGL_NO_CONTEXT) throw broken("eglCreateContext")
      target = EGL14.eglCreateWindowSurface(display, configs[0], surface, intArrayOf(EGL14.EGL_NONE), 0)
      if (target == EGL14.EGL_NO_SURFACE) throw broken("eglCreateWindowSurface")
      if (!EGL14.eglMakeCurrent(display, target, target, context)) throw broken("eglMakeCurrent")
      // Wait for the encoder: every frame is wanted, none is to be replaced by a newer one.
      EGL14.eglSwapInterval(display, 1)

      program = GLES20.glCreateProgram()
      for ((type, source) in listOf(GLES20.GL_VERTEX_SHADER to VERTEX, GLES20.GL_FRAGMENT_SHADER to FRAGMENT)) {
        val s = GLES20.glCreateShader(type)
        GLES20.glShaderSource(s, source)
        GLES20.glCompileShader(s)
        GLES20.glAttachShader(program, s)
        GLES20.glDeleteShader(s)
      }
      GLES20.glLinkProgram(program)
      val linked = IntArray(1)
      GLES20.glGetProgramiv(program, GLES20.GL_LINK_STATUS, linked, 0)
      if (linked[0] == 0) throw IllegalStateException("shader: " + GLES20.glGetProgramInfoLog(program))
      GLES20.glUseProgram(program)
      aPlace = GLES20.glGetAttribLocation(program, "place")
      aPart = GLES20.glGetAttribLocation(program, "part")
      uAlpha = GLES20.glGetUniformLocation(program, "alpha")
      GLES20.glEnableVertexAttribArray(aPlace)
      GLES20.glEnableVertexAttribArray(aPart)
      GLES20.glViewport(0, 0, width, height)
      // Android's bitmaps hold colours already multiplied by their alpha.
      GLES20.glEnable(GLES20.GL_BLEND)
      GLES20.glBlendFunc(GLES20.GL_ONE, GLES20.GL_ONE_MINUS_SRC_ALPHA)
      GLES20.glPixelStorei(GLES20.GL_UNPACK_ALIGNMENT, 1)
    }

    private fun broken(what: String) =
      IllegalStateException("$what: 0x" + Integer.toHexString(EGL14.eglGetError()))

    fun begin() {
      GLES20.glClearColor(0f, 0f, 0f, 1f)
      GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT)
    }

    /** Hands the frame to the encoder, as the one at `at` nanoseconds. */
    fun end(at: Long) {
      EGLExt.eglPresentationTimeANDROID(display, target, at)
      if (!EGL14.eglSwapBuffers(display, target)) throw broken("eglSwapBuffers")
    }

    override fun draw(b: Bitmap, part: RectF?, to: RectF, alpha: Float) {
      GLES20.glBindTexture(GLES20.GL_TEXTURE_2D, textures.getOrPut(b) { upload(b) })
      val l = to.left / width * 2 - 1
      val r = to.right / width * 2 - 1
      val t = 1 - to.top / height * 2
      val o = 1 - to.bottom / height * 2
      place.clear()
      place.put(l).put(t).put(r).put(t).put(l).put(o).put(r).put(o).position(0)
      val p = part ?: WHOLE
      this.part.clear()
      this.part.put(p.left).put(p.top).put(p.right).put(p.top)
        .put(p.left).put(p.bottom).put(p.right).put(p.bottom).position(0)
      GLES20.glVertexAttribPointer(aPlace, 2, GLES20.GL_FLOAT, false, 0, place)
      GLES20.glVertexAttribPointer(aPart, 2, GLES20.GL_FLOAT, false, 0, this.part)
      GLES20.glUniform1f(uAlpha, alpha)
      GLES20.glDrawArrays(GLES20.GL_TRIANGLE_STRIP, 0, 4)
    }

    private fun upload(b: Bitmap): Int {
      val id = IntArray(1)
      GLES20.glGenTextures(1, id, 0)
      GLES20.glBindTexture(GLES20.GL_TEXTURE_2D, id[0])
      GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D, GLES20.GL_TEXTURE_MIN_FILTER, GLES20.GL_LINEAR)
      GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D, GLES20.GL_TEXTURE_MAG_FILTER, GLES20.GL_LINEAR)
      GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D, GLES20.GL_TEXTURE_WRAP_S, GLES20.GL_CLAMP_TO_EDGE)
      GLES20.glTexParameteri(GLES20.GL_TEXTURE_2D, GLES20.GL_TEXTURE_WRAP_T, GLES20.GL_CLAMP_TO_EDGE)
      GLUtils.texImage2D(GLES20.GL_TEXTURE_2D, 0, b, 0)
      val error = GLES20.glGetError()
      if (error != GLES20.GL_NO_ERROR) throw IllegalStateException("texture: 0x" + Integer.toHexString(error))
      return id[0]
    }

    override fun drop(b: Bitmap) {
      textures.remove(b)?.let { GLES20.glDeleteTextures(1, intArrayOf(it), 0) }
    }

    fun release() {
      if (display == EGL14.EGL_NO_DISPLAY) return
      // Its textures and program go with the context.
      EGL14.eglMakeCurrent(display, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_CONTEXT)
      if (target != EGL14.EGL_NO_SURFACE) EGL14.eglDestroySurface(display, target)
      if (context != EGL14.EGL_NO_CONTEXT) EGL14.eglDestroyContext(display, context)
      EGL14.eglReleaseThread()
      // Android counts the eglInitialize() calls on a display: this does not end anyone else's.
      EGL14.eglTerminate(display)
      display = EGL14.EGL_NO_DISPLAY
    }
  }

  private const val BLOCK = 2048
  private val WHOLE = RectF(0f, 0f, 1f, 1f)
  private const val VERTEX = """
    attribute vec4 place;
    attribute vec2 part;
    varying vec2 at;
    void main() {
      gl_Position = place;
      at = part;
    }
  """
  private const val FRAGMENT = """
    precision mediump float;
    varying highp vec2 at;
    uniform sampler2D picture;
    uniform float alpha;
    void main() {
      gl_FragColor = texture2D(picture, at) * alpha;
    }
  """

  // ---- The sound behind

  /** An audio file, decoded as it is needed, on repeat, as 44.1 kHz stereo. */
  class Loop(context: Context, uri: Uri) : StorySound.Back, AutoCloseable {
    private val extractor = MediaExtractor()
    private var codec: MediaCodec? = null
    private val info = MediaCodec.BufferInfo()
    private var rate = StorySound.RATE
    private var channels = 2
    private var float = false
    private var allGiven = false
    // Decoded frames not used yet (left and right in turn), and the place in them.
    private var ready = FloatArray(0)
    private var frames = 0
    private var pos = 0.0

    init {
      try {
        val asset = uri.toString().removePrefix(ASSET)
        if (asset != uri.toString()) {
          context.assets.openFd(asset).use {
            extractor.setDataSource(it.fileDescriptor, it.startOffset, it.length)
          }
        } else {
          extractor.setDataSource(context, uri, null)
        }
        val track = (0 until extractor.trackCount).first {
          extractor.getTrackFormat(it).getString(MediaFormat.KEY_MIME)?.startsWith("audio/") == true
        }
        extractor.selectTrack(track)
        val format = extractor.getTrackFormat(track)
        rate = format.getInteger(MediaFormat.KEY_SAMPLE_RATE)
        channels = format.getInteger(MediaFormat.KEY_CHANNEL_COUNT)
        codec = MediaCodec.createDecoderByType(format.getString(MediaFormat.KEY_MIME)!!).also {
          it.configure(format, null, null, 0)
          it.start()
        }
      } catch (e: Exception) {
        close()
        throw e
      }
    }

    override fun read(left: FloatArray, right: FloatArray, n: Int) {
      for (i in 0 until n) {
        // The next frame too, to draw the line between the two.
        while (pos + 1 >= frames) more()
        val at = pos.toInt()
        val x = (pos - at).toFloat()
        left[i] = ready[at * 2] + (ready[at * 2 + 2] - ready[at * 2]) * x
        right[i] = ready[at * 2 + 1] + (ready[at * 2 + 3] - ready[at * 2 + 1]) * x
        pos += rate.toDouble() / StorySound.RATE
      }
    }

    /** Decodes some more, and drops what has been used. */
    private fun more() {
      val used = min(pos.toInt(), frames)
      ready.copyInto(ready, 0, used * 2, frames * 2)
      frames -= used
      pos -= used
      val c = codec!!
      val before = frames
      val giveUp = System.nanoTime() + 10_000_000_000
      while (frames == before) {
        if (System.nanoTime() > giveUp) throw IllegalStateException("The sound could not be decoded")
        if (!allGiven) {
          val i = c.dequeueInputBuffer(5_000)
          if (i >= 0) {
            val size = extractor.readSampleData(c.getInputBuffer(i)!!, 0)
            allGiven = size < 0
            c.queueInputBuffer(
              i, 0, max(0, size), max(0, extractor.sampleTime),
              if (allGiven) MediaCodec.BUFFER_FLAG_END_OF_STREAM else 0,
            )
            extractor.advance()
          }
        }
        val o = c.dequeueOutputBuffer(info, 5_000)
        if (o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
          val f = c.outputFormat
          rate = f.getInteger(MediaFormat.KEY_SAMPLE_RATE)
          channels = f.getInteger(MediaFormat.KEY_CHANNEL_COUNT)
          float = f.containsKey(MediaFormat.KEY_PCM_ENCODING) &&
            f.getInteger(MediaFormat.KEY_PCM_ENCODING) == AudioFormat.ENCODING_PCM_FLOAT
        } else if (o >= 0) {
          val b = c.getOutputBuffer(o)!!.order(ByteOrder.nativeOrder())
          b.position(info.offset).limit(info.offset + info.size)
          take(b)
          c.releaseOutputBuffer(o, false)
          if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) {
            // Again from its beginning.
            extractor.seekTo(0, MediaExtractor.SEEK_TO_CLOSEST_SYNC)
            c.flush()
            allGiven = false
          }
        }
      }
    }

    private fun take(b: ByteBuffer) {
      val n = b.remaining() / ((if (float) 4 else 2) * channels)
      if (ready.size < (frames + n) * 2) ready = ready.copyOf((frames + n) * 2 + 8192)
      for (f in 0 until n) {
        var l = 0f
        var r = 0f
        for (c in 0 until channels) {
          val v = if (float) b.float else b.short / 32768f
          if (c == 0) l = v
          if (c == 1) r = v
        }
        ready[frames * 2] = l
        ready[frames * 2 + 1] = if (channels == 1) l else r
        frames++
      }
    }

    override fun close() {
      codec?.release()
      codec = null
      extractor.release()
    }

    private companion object {
      const val ASSET = "asset:///"
    }
  }
}
