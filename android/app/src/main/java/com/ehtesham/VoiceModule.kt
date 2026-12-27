package com.ehtesham

import android.annotation.SuppressLint
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaCodec
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaRecorder
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.provider.MediaStore
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.nio.ByteOrder
import java.security.MessageDigest
import java.util.concurrent.Executors
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min

/**
 * The Hindi voice (PocketTts): fetches its model once, keeps the voices the user adds (their own
 * recording, or an audio file), and speaks lines of text into WAV files, which JS plays with the
 * recitation player, so that they also go out on a live. Everything is made on the phone: neither
 * the text nor a voice ever leaves it.
 */
class VoiceModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  private class Part(val name: String, val size: Long, val sha256: String)

  private val main = Handler(Looper.getMainLooper())
  /** The model's thread: one job at a time, in the order asked. */
  private val worker = Executors.newSingleThreadExecutor()
  private val files = Executors.newSingleThreadExecutor()

  private val modelDir = File(reactContext.filesDir, "voice-model")
  private val voicesDir = File(reactContext.filesDir, "voices")
  private val spokenDir = spokenDir(reactContext)

  // Only on the worker's thread.
  private var engine: PocketTts? = null
  private var voiceState: PocketTts.State? = null
  private var voiceOf = ""

  /** The job being spoken; another number (or 0) stops it. */
  @Volatile private var job = 0
  @Volatile private var downloading = false
  @Volatile private var stopDownload = false
  @Volatile private var recorder: Recorder? = null

  override fun getName() = "VoiceStudio"

  // ---- The model

  private fun ready() = PARTS.all { File(modelDir, it.name).length() == it.size }

  @ReactMethod
  fun status(promise: Promise) {
    promise.resolve(
      Arguments.createMap().apply {
        putBoolean("ready", ready())
        putBoolean("downloading", downloading)
        putDouble("total", TOTAL.toDouble())
      },
    )
  }

  /**
   * Fetches the model's files, going on where an earlier try stopped; each is checked against its
   * known hash before it is used. Resolves true when all are there, false when stopped.
   */
  @ReactMethod
  fun download(promise: Promise) {
    if (downloading) {
      promise.reject("busy", "Already downloading")
      return
    }
    downloading = true
    stopDownload = false
    files.execute {
      try {
        modelDir.mkdirs()
        val left = PARTS.filter { File(modelDir, it.name).length() != it.size }
        val need = left.sumOf { it.size - File(modelDir, it.name + PARTIAL).length() }
        if (modelDir.usableSpace < need + SPARE_BYTES) throw VoiceError("space")
        var done = TOTAL - left.sumOf { it.size }
        for (p in left) {
          fetch(p, done)
          if (stopDownload) break
          done += p.size
        }
        downloading = false
        promise.resolve(!stopDownload)
      } catch (e: Exception) {
        downloading = false
        fail(promise, e, if (e is IOException) "network" else "download")
      }
    }
  }

  private fun fetch(p: Part, before: Long) {
    val partial = File(modelDir, p.name + PARTIAL)
    if (partial.length() > p.size) partial.delete()
    if (partial.length() < p.size) {
      val from = partial.length()
      val c = URL(SOURCE + p.name).openConnection() as HttpURLConnection
      try {
        c.connectTimeout = 15_000
        c.readTimeout = 30_000
        c.setRequestProperty("User-Agent", "IslamicApp-Voice")
        if (from > 0) c.setRequestProperty("Range", "bytes=$from-")
        val code = c.responseCode
        if (code != 200 && code != 206) throw IOException("HTTP $code")
        var got = if (code == 206) from else 0L
        var told = 0L
        FileOutputStream(partial, code == 206).use { out ->
          c.inputStream.use { input ->
            val buffer = ByteArray(64 * 1024)
            while (!stopDownload) {
              val n = input.read(buffer)
              if (n < 0) break
              out.write(buffer, 0, n)
              got += n
              val now = System.currentTimeMillis()
              if (now - told > 300) {
                told = now
                emit("VoiceDownload") { putDouble("got", (before + got).toDouble()) }
              }
            }
          }
        }
      } finally {
        c.disconnect()
      }
      if (stopDownload) return
      if (partial.length() != p.size) throw IOException("Cut off")
    }
    if (sha256(partial) != p.sha256) {
      partial.delete()
      throw IOException("Damaged file")
    }
    if (!partial.renameTo(File(modelDir, p.name))) throw VoiceError("space")
  }

  @ReactMethod
  fun cancelDownload() {
    stopDownload = true
  }

  /** Frees the model's 240 MB; the voices stay. */
  @ReactMethod
  fun deleteModel(promise: Promise) {
    job = 0
    worker.execute {
      release()
      promise.resolve(modelDir.deleteRecursively())
    }
  }

  // ---- Voices

  private fun voiceFile(id: String): File {
    require(ID.matches(id)) { "Bad voice id" }
    return File(voicesDir, "$id.wav")
  }

  private fun voiceSamples(id: String): FloatArray =
    PocketTts.readWav(
      if (id in BUILT_IN) reactContext.assets.open("voices/$id.wav").use { it.readBytes() }
      else voiceFile(id).readBytes(),
    )

  /** The address of a voice's own sample, to listen to. */
  @ReactMethod
  fun sampleUri(id: String, promise: Promise) {
    if (id in BUILT_IN) promise.resolve("asset:///voices/$id.wav")
    else promise.resolve(Uri.fromFile(voiceFile(id)).toString())
  }

  @ReactMethod
  fun deleteVoice(id: String, promise: Promise) {
    worker.execute {
      if (voiceOf == id) dropVoice()
      promise.resolve(voiceFile(id).delete())
    }
  }

  /** Records from the microphone until stopRecording(), 20 s at most. JS has asked for the permission. */
  @ReactMethod
  fun startRecording(promise: Promise) {
    recorder?.cancel()
    try {
      recorder = Recorder().also { it.start() }
      promise.resolve(null)
    } catch (e: Exception) {
      recorder = null
      fail(promise, e, "mic")
    }
  }

  /** Ends the recording and keeps it as the voice `id`. */
  @ReactMethod
  fun stopRecording(id: String, promise: Promise) {
    val r = recorder
    recorder = null
    if (r == null) {
      promise.reject("mic", "Not recording")
      return
    }
    files.execute {
      try {
        keep(id, r.finish())
        promise.resolve(null)
      } catch (e: Exception) {
        fail(promise, e, "mic")
      }
    }
  }

  @ReactMethod
  fun cancelRecording() {
    recorder?.cancel()
    recorder = null
  }

  /** Makes the voice `id` from the first 20 s of speech in an audio file. */
  @ReactMethod
  fun importVoice(uri: String, id: String, promise: Promise) {
    files.execute {
      try {
        keep(id, decode(Uri.parse(uri)))
        promise.resolve(null)
      } catch (e: Exception) {
        fail(promise, e, "file")
      }
    }
  }

  private fun keep(id: String, samples: FloatArray) {
    val voice = trim(samples)
    if (voice.size < MIN_VOICE_SECONDS * PocketTts.SAMPLE_RATE) throw VoiceError("short")
    voicesDir.mkdirs()
    voiceFile(id).writeBytes(PocketTts.wav(PocketTts.level(voice)))
  }

  /** Without the silence at both ends; empty when there is nothing but silence. */
  private fun trim(a: FloatArray): FloatArray {
    val block = PocketTts.SAMPLE_RATE / 50
    var top = 0f
    val loud = FloatArray(a.size / block) { b ->
      var m = 0f
      for (i in b * block until (b + 1) * block) m = max(m, abs(a[i]))
      top = max(top, m)
      m
    }
    if (top < 0.02f) return FloatArray(0)
    val first = loud.indexOfFirst { it > top * 0.08f }
    val last = loud.indexOfLast { it > top * 0.08f }
    val from = max(0, first - 5) * block
    val to = min(min(a.size, (last + 10) * block), from + PocketTts.MAX_VOICE_SECONDS * PocketTts.SAMPLE_RATE)
    return a.copyOfRange(from, to)
  }

  @SuppressLint("MissingPermission")
  private class Recorder {
    private val samples = FloatArray(PocketTts.MAX_VOICE_SECONDS * PocketTts.SAMPLE_RATE)
    @Volatile private var n = 0
    @Volatile private var on = true
    private val source: AudioRecord
    private val thread: Thread

    init {
      val min = AudioRecord.getMinBufferSize(
        PocketTts.SAMPLE_RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT,
      )
      source = AudioRecord(
        MediaRecorder.AudioSource.VOICE_RECOGNITION, PocketTts.SAMPLE_RATE,
        AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, max(min, PocketTts.SAMPLE_RATE),
      )
      if (source.state != AudioRecord.STATE_INITIALIZED) {
        source.release()
        throw VoiceError("mic")
      }
      thread = Thread {
        val b = ShortArray(2400)
        while (on && n < samples.size) {
          val got = source.read(b, 0, min(b.size, samples.size - n))
          if (got <= 0) break
          for (i in 0 until got) samples[n + i] = b[i] / 32768f
          n += got
        }
        source.stop()
        source.release()
      }
    }

    fun start() {
      source.startRecording()
      thread.start()
    }

    fun cancel() {
      on = false
    }

    fun finish(): FloatArray {
      on = false
      thread.join(2000)
      return samples.copyOf(n)
    }
  }

  /** The first half minute of an audio file as mono samples at the model's rate. */
  private fun decode(uri: Uri): FloatArray {
    val ex = MediaExtractor()
    var codec: MediaCodec? = null
    try {
      ex.setDataSource(reactContext, uri, null)
      val track = (0 until ex.trackCount).firstOrNull {
        ex.getTrackFormat(it).getString(MediaFormat.KEY_MIME)?.startsWith("audio/") == true
      } ?: throw VoiceError("file")
      ex.selectTrack(track)
      val format = ex.getTrackFormat(track)
      codec = MediaCodec.createDecoderByType(format.getString(MediaFormat.KEY_MIME)!!)
      codec.configure(format, null, null, 0)
      codec.start()
      var rate = format.getInteger(MediaFormat.KEY_SAMPLE_RATE)
      var channels = format.getInteger(MediaFormat.KEY_CHANNEL_COUNT)
      var isFloat = false
      var mono = FloatArray(rate * READ_SECONDS)
      var n = 0
      val info = MediaCodec.BufferInfo()
      var sentAll = false
      val giveUp = System.currentTimeMillis() + 30_000
      while (n < mono.size && System.currentTimeMillis() < giveUp) {
        if (!sentAll) {
          val i = codec.dequeueInputBuffer(5_000)
          if (i >= 0) {
            val size = ex.readSampleData(codec.getInputBuffer(i)!!, 0)
            sentAll = size < 0
            codec.queueInputBuffer(
              i, 0, max(0, size), max(0L, ex.sampleTime),
              if (sentAll) MediaCodec.BUFFER_FLAG_END_OF_STREAM else 0,
            )
            ex.advance()
          }
        }
        val o = codec.dequeueOutputBuffer(info, 5_000)
        if (o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
          val f = codec.outputFormat
          rate = f.getInteger(MediaFormat.KEY_SAMPLE_RATE)
          channels = f.getInteger(MediaFormat.KEY_CHANNEL_COUNT)
          isFloat = f.containsKey(MediaFormat.KEY_PCM_ENCODING) &&
            f.getInteger(MediaFormat.KEY_PCM_ENCODING) == AudioFormat.ENCODING_PCM_FLOAT
          if (n == 0) mono = FloatArray(rate * READ_SECONDS)
        } else if (o >= 0) {
          val b = codec.getOutputBuffer(o)!!.order(ByteOrder.nativeOrder())
          b.position(info.offset).limit(info.offset + info.size)
          val width = if (isFloat) 4 else 2
          val frames = min(b.remaining() / (width * channels), mono.size - n)
          for (f in 0 until frames) {
            var sum = 0f
            for (c in 0 until channels) sum += if (isFloat) b.float else b.short / 32768f
            mono[n++] = sum / channels
          }
          codec.releaseOutputBuffer(o, false)
          if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) break
        }
      }
      return resample(mono.copyOf(n), rate)
    } finally {
      try {
        codec?.release()
      } catch (_: Exception) {
      }
      ex.release()
    }
  }

  /** To the model's rate; going down, each sample is the mean of those it stands for. */
  private fun resample(a: FloatArray, rate: Int): FloatArray {
    if (rate == PocketTts.SAMPLE_RATE || a.isEmpty()) return a
    val step = rate.toDouble() / PocketTts.SAMPLE_RATE
    val half = max(1.0, step) / 2
    return FloatArray((a.size / step).toInt()) { k ->
      val at = k * step
      if (step <= 1) {
        val i = at.toInt()
        val next = a[min(i + 1, a.size - 1)]
        a[i] + (next - a[i]) * (at - i).toFloat()
      } else {
        // Weighted by how near they are (a triangle), against false high notes.
        var sum = 0.0
        var weight = 0.0
        var i = max(0, (at - 2 * half).toInt())
        while (i < a.size && i <= at + 2 * half) {
          val w = 1 - abs(i - at) / (2 * half)
          if (w > 0) {
            sum += a[i] * w
            weight += w
          }
          i++
        }
        if (weight > 0) (sum / weight).toFloat() else 0f
      }
    }
  }

  // ---- Speaking

  /**
   * Speaks lines [{text, pause (ms), para}] in a voice, each into a file of its own, told by
   * "VoiceLine" {job, index, uri} as soon as it is there; then "VoiceDone" or "VoiceError".
   * A new job, or cancel(), ends the one before.
   */
  @ReactMethod
  fun speak(id: Double, voice: String, lines: ReadableArray) {
    val mine = id.toInt()
    job = mine
    val list = (0 until lines.size()).mapNotNull { i ->
      lines.getMap(i)?.let { (it.getString("text") ?: "") to it.getInt("pause") }
    }
    main.removeCallbacks(rest)
    worker.execute {
      if (job != mine) return@execute
      try {
        if (!ready()) throw VoiceError("model")
        val e = engine ?: PocketTts(modelDir, threads()).also { engine = it }
        if (voiceOf != voice || voiceState == null) {
          dropVoice()
          voiceState = e.voice(PocketTts.level(voiceSamples(voice), 0.7f))
          voiceOf = voice
        }
        spokenDir.mkdirs()
        // The last job's files may still be playing for a moment; older ones go.
        spokenDir.listFiles()?.forEach { f ->
          val of = f.name.substringBefore('-').toIntOrNull()
          if (of == null || of < mine - 1 || of > mine) f.delete()
        }
        for ((i, line) in list.withIndex()) {
          val sound = ArrayList<FloatArray>()
          for (part in fit(e, line.first)) {
            sound.add(e.speak(part, voiceState!!) { job != mine } ?: return@execute)
          }
          val samples = PocketTts.level(join(sound))
          val file = File(spokenDir, "$mine-$i.wav")
          file.writeBytes(PocketTts.wav(samples, line.second * PocketTts.SAMPLE_RATE / 1000))
          if (job != mine) return@execute
          emit("VoiceLine") {
            putInt("job", mine)
            putInt("index", i)
            putString("uri", Uri.fromFile(file).toString())
          }
        }
        emit("VoiceDone") { putInt("job", mine) }
      } catch (t: Throwable) {
        // Also OutOfMemoryError: the model needs a good part of a small phone's memory.
        release()
        if (job == mine) emit("VoiceError") {
          putInt("job", mine)
          putString("code", (t as? VoiceError)?.code ?: if (t is OutOfMemoryError) "memory" else "voice")
          putString("message", t.message ?: t.javaClass.simpleName)
        }
      } finally {
        main.removeCallbacks(rest)
        main.postDelayed(rest, REST_MS)
      }
    }
  }

  @ReactMethod
  fun cancel() {
    job = 0
  }

  /** A line in parts the model can take at once, cut between words. */
  private fun fit(e: PocketTts, line: String): List<String> {
    if (e.tokens(line) <= PocketTts.MAX_TOKENS) return listOf(line)
    val words = line.split(' ')
    if (words.size < 2) return listOf(line.take(line.length / 2), line.drop(line.length / 2)).flatMap { fit(e, it) }
    val half = words.size / 2
    return fit(e, words.take(half).joinToString(" ")) + fit(e, words.drop(half).joinToString(" "))
  }

  private fun join(parts: List<FloatArray>): FloatArray {
    if (parts.size == 1) return parts[0]
    val out = FloatArray(parts.sumOf { it.size })
    var at = 0
    for (p in parts) {
      p.copyInto(out, at)
      at += p.size
    }
    return out
  }

  private fun threads() = if (Runtime.getRuntime().availableProcessors() >= 8) 4 else 2

  /** Unused for a while, the model leaves the memory. */
  private val rest = Runnable { worker.execute { release() } }

  private fun dropVoice() {
    voiceState?.close()
    voiceState = null
    voiceOf = ""
  }

  private fun release() {
    dropVoice()
    engine?.close()
    engine = null
  }

  // ---- Keeping what was spoken

  /**
   * Joins a finished job's files into one WAV in the phone's Music folder ("IslamicNoor").
   * Resolves its address, for share().
   */
  @ReactMethod
  fun save(id: Double, count: Double, name: String, promise: Promise) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
      promise.reject("old", "Needs Android 10")
      return
    }
    files.execute {
      val resolver = reactContext.contentResolver
      var uri: Uri? = null
      try {
        val parts = (0 until count.toInt()).map { File(spokenDir, "${id.toInt()}-$it.wav") }
        if (parts.isEmpty() || parts.any { !it.exists() }) throw VoiceError("gone")
        val all = join(parts.map { PocketTts.readWav(it.readBytes()) })
        val values = ContentValues().apply {
          put(MediaStore.Audio.Media.DISPLAY_NAME, "$name.wav")
          put(MediaStore.Audio.Media.MIME_TYPE, "audio/x-wav")
          put(MediaStore.Audio.Media.RELATIVE_PATH, Environment.DIRECTORY_MUSIC + "/IslamicNoor")
          put(MediaStore.Audio.Media.IS_PENDING, 1)
        }
        uri = resolver.insert(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, values) ?: throw IOException("No file")
        (resolver.openOutputStream(uri) ?: throw IOException("No file")).use { it.write(PocketTts.wav(all)) }
        resolver.update(uri, ContentValues().apply { put(MediaStore.Audio.Media.IS_PENDING, 0) }, null, null)
        promise.resolve(uri.toString())
      } catch (e: Exception) {
        uri?.let { resolver.delete(it, null, null) }
        fail(promise, e, "save")
      }
    }
  }

  @ReactMethod
  fun share(uri: String) {
    val send = Intent(Intent.ACTION_SEND).apply {
      type = "audio/*"
      putExtra(Intent.EXTRA_STREAM, Uri.parse(uri))
      addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    }
    reactContext.currentActivity?.startActivity(Intent.createChooser(send, null))
  }

  // Required by NativeEventEmitter on the JS side.
  @ReactMethod
  fun addListener(eventName: String) {}

  @ReactMethod
  fun removeListeners(count: Double) {}

  private class VoiceError(val code: String) : Exception(code)

  private fun fail(promise: Promise, e: Exception, code: String) =
    promise.reject((e as? VoiceError)?.code ?: code, e.message ?: code, e)

  private fun emit(name: String, fill: WritableMap.() -> Unit) {
    if (!reactContext.hasActiveReactInstance()) return
    reactContext
      .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      .emit(name, Arguments.createMap().apply(fill))
  }

  private fun sha256(f: File): String {
    val d = MessageDigest.getInstance("SHA-256")
    f.inputStream().use { input ->
      val b = ByteArray(64 * 1024)
      while (true) {
        val n = input.read(b)
        if (n < 0) break
        d.update(b, 0, n)
      }
    }
    return d.digest().joinToString("") { "%02x".format(it) }
  }

  override fun invalidate() {
    job = 0
    stopDownload = true
    recorder?.cancel()
    main.removeCallbacks(rest)
    worker.execute { release() }
    worker.shutdown()
    files.shutdown()
    super.invalidate()
  }

  companion object {
    /** Where the lines of a job are, as files named "job-index.wav" (a story's video uses them). */
    fun spokenDir(context: Context) = File(context.cacheDir, "spoken")

    /** The model as published on 2026-09-22; this exact revision, so the hashes stay true. */
    private const val SOURCE =
      "https://huggingface.co/saryps-labs/pocket-tts-hindi/resolve/6bff9c1e776bb90c68dd05c2467c62d1ecdf1b51/onnx/"
    private val PARTS = listOf(
      Part(PocketTts.TOKENIZER, 329_232, "27e09a7096f9d4912e0642182d421458baeeddbf8f25018e77417bf260535326"),
      Part(PocketTts.BOS, 4_224, "c8989f34dfe072c9faf96ce9f836873c7d09b27526187b6c58583260bbbb6aa4"),
      Part(PocketTts.FLOW, 9_935_594, "a48edf56bafc9874e053700a990395691def264bad0eb6cf152fd520a082545d"),
      Part(PocketTts.TEXT, 16_388_310, "3f3d7744da63d975ecaf04f131eec28aea1f91dacd9b06a975c863e3391523e2"),
      Part(PocketTts.DECODER, 22_616_918, "62f6540215bba4bd1ef6a55423999e2a18fab0d179ead5573edaedf5c8ab5e33"),
      Part(PocketTts.ENCODER, 39_259_746, "f88ed9c97c61b7adf26c1f82a9468196dab5d67387e1332f3f08c720d86f11cd"),
      Part(PocketTts.MAIN, 151_449_987, "f7592dfc5c74bea1b8d6c8e2d6839806d44d833c4995f6da5bb5bddc20857002"),
    )
    private val TOTAL = PARTS.sumOf { it.size }
    private const val PARTIAL = ".part"
    private const val SPARE_BYTES = 100L * 1024 * 1024

    /** The voices that come with the app (assets/voices): sample outputs of the model, by its makers. */
    private val BUILT_IN = setOf("male1", "male2", "female1")
    private val ID = Regex("[A-Za-z0-9_]{1,40}")
    private const val MIN_VOICE_SECONDS = 5
    private const val READ_SECONDS = 30
    private const val REST_MS = 90_000L
  }
}
