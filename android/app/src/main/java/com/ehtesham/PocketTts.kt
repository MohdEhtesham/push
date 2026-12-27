package com.ehtesham

import ai.onnxruntime.OnnxJavaType
import ai.onnxruntime.OnnxTensor
import ai.onnxruntime.OrtEnvironment
import ai.onnxruntime.OrtSession
import ai.onnxruntime.TensorInfo
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.FloatBuffer
import java.nio.LongBuffer
import java.text.Normalizer
import java.util.Random
import kotlin.math.abs
import kotlin.math.min
import kotlin.math.sqrt

/**
 * Hindi speech in a given voice, made on the phone itself: Pocket TTS Hindi by Saryps Labs
 * (CC BY 4.0, built on Kyutai's Pocket TTS), run with ONNX Runtime. A few seconds of someone's
 * speech are enough for it to speak in that voice.
 *
 * The steps follow the model's own runtime (PocketTTS.cpp, MIT): the voice, then the text, are
 * read into the main network; it then gives one frame of 80 ms at a time, which the flow network
 * turns into a latent and the decoder into sound. No Android classes here, so it also runs on a
 * computer for tests. Not thread-safe: one job at a time.
 */
class PocketTts(dir: File, threads: Int) : AutoCloseable {
  private val env = OrtEnvironment.getEnvironment()
  private val opened = ArrayList<OrtSession>()
  private val text = open(dir, TEXT, threads)
  private val main = open(dir, MAIN, threads)
  private val flow = open(dir, FLOW, threads)
  private val decoder = open(dir, DECODER, threads)
  private val encoder = open(dir, ENCODER, threads)
  private val tokenizer = Tokenizer(File(dir, TOKENIZER).readBytes())
  private val bos = readNpy(File(dir, BOS).readBytes())
  private val random = Random()

  private fun open(dir: File, name: String, threads: Int): OrtSession {
    try {
      return OrtSession.SessionOptions().use { o ->
        o.setIntraOpNumThreads(threads)
        env.createSession(File(dir, name).path, o)
      }.also { opened.add(it) }
    } catch (e: Exception) {
      opened.forEach { it.close() }
      throw e
    }
  }

  /** A network's memory between two runs; closing it frees the tensors. */
  class State internal constructor(
    internal val tensors: Map<String, OnnxTensor>,
    private val owner: () -> Unit,
  ) : AutoCloseable {
    override fun close() = owner()
  }

  /** What the main network remembers of a voice, from [SAMPLE_RATE] mono samples (20 s at most). */
  fun voice(samples: FloatArray): State {
    val n = min(samples.size, MAX_VOICE_SECONDS * SAMPLE_RATE)
    val cond = floats(samples.copyOf(n), 1, 1, n.toLong()).use { audio ->
      encoder.run(mapOf("audio" to audio)).use { r -> array(r.get(0) as OnnxTensor) }
    }
    val all = bos + cond
    val start = fresh(main)
    try {
      return floats(all, 1, (all.size / WIDTH).toLong(), WIDTH.toLong()).use { read(start, it) }
    } finally {
      start.close()
    }
  }

  fun tokens(line: String): Int = tokenizer.encode(line).size

  /**
   * One line spoken in a voice: Devanagari words without punctuation, [MAX_TOKENS] tokens at
   * most. Null when `cancelled` said so meanwhile.
   */
  fun speak(line: String, voice: State, cancelled: () -> Boolean): FloatArray? {
    val ids = tokenizer.encode(line)
    if (ids.isEmpty()) return FloatArray(0)
    val embedded = OnnxTensor.createTensor(env, LongBuffer.wrap(ids), longArrayOf(1, ids.size.toLong())).use { t ->
      text.run(mapOf("token_ids" to t)).use { r -> array(r.get(0) as OnnxTensor) }
    }
    var state = floats(embedded, 1, ids.size.toLong(), WIDTH.toLong()).use { read(voice, it) }
    val latents = ArrayList<FloatArray>()
    try {
      // A few frames more after the model says the line is over, or its last sound is cut.
      val tail = if (line.trim().split(' ').size <= 4) 5 else 3
      var over = 0
      var last = FloatArray(LATENT) { Float.NaN } // the model's sign for "nothing yet"
      // A line that never ends is cut at a length no real reading of it would reach.
      val most = min(MAX_FRAMES, 40 + ids.size * 7)
      while (latents.size < most) {
        if (cancelled()) return null
        val (cond, eos, next) = step(state, last)
        state.close()
        state = next
        if (over > 0 || eos > EOS) over++
        if (over > tail) break
        last = latent(cond)
        latents.add(last)
      }
    } finally {
      state.close()
    }
    return decode(latents, cancelled)
  }

  private fun read(from: State, embeddings: OnnxTensor): State {
    val none = floats(FloatArray(0), 1, 0, LATENT.toLong())
    return none.use {
      val r = main.run(from.tensors + mapOf("sequence" to it, "text_embeddings" to embeddings))
      after(r)
    }
  }

  private fun step(from: State, last: FloatArray): Triple<FloatArray, Float, State> {
    floats(last, 1, 1, LATENT.toLong()).use { seq ->
      floats(FloatArray(0), 1, 0, WIDTH.toLong()).use { none ->
        val r = main.run(from.tensors + mapOf("sequence" to seq, "text_embeddings" to none))
        val cond = array(r.get("conditioning").get() as OnnxTensor)
        val eos = array(r.get("eos_logit").get() as OnnxTensor)[0]
        return Triple(cond, eos, after(r))
      }
    }
  }

  private fun latent(cond: FloatArray): FloatArray {
    val x = FloatArray(LATENT) { (random.nextGaussian() * SPREAD).toFloat() }
    floats(cond, WIDTH.toLong()).use { c ->
      floats(floatArrayOf(0f), 1, 1).use { s ->
        floats(floatArrayOf(1f), 1, 1).use { t ->
          floats(x, 1, LATENT.toLong()).use { noise ->
            flow.run(mapOf("c" to c, "s" to s, "t" to t, "x" to noise)).use { r ->
              val d = array(r.get(0) as OnnxTensor)
              for (i in x.indices) x[i] += d[i]
            }
          }
        }
      }
    }
    return x
  }

  private fun decode(latents: List<FloatArray>, cancelled: () -> Boolean): FloatArray? {
    val out = ArrayList<FloatArray>()
    var state = fresh(decoder)
    try {
      for (part in latents.chunked(DECODE_FRAMES)) {
        if (cancelled()) return null
        val flat = FloatArray(part.size * LATENT) { part[it / LATENT][it % LATENT] }
        floats(flat, 1, part.size.toLong(), LATENT.toLong()).use { l ->
          val r = decoder.run(state.tensors + mapOf("latent" to l))
          out.add(array(r.get("audio_frame").get() as OnnxTensor))
          state.close()
          state = after(r)
        }
      }
    } finally {
      state.close()
    }
    val all = FloatArray(out.sumOf { it.size })
    var at = 0
    for (a in out) {
      a.copyInto(all, at)
      at += a.size
    }
    return all
  }

  /** A network's memory before anything has been read: all zeros. */
  private fun fresh(session: OrtSession): State {
    val tensors = HashMap<String, OnnxTensor>()
    for ((name, node) in session.inputInfo) {
      if (!name.startsWith("state_")) continue
      val info = node.info as TensorInfo
      val shape = LongArray(info.shape.size) { maxOf(0L, info.shape[it]) }
      val count = shape.fold(1L) { a, b -> a * b }.toInt()
      val bytes = ByteBuffer.allocateDirect(count * info.type.size).order(ByteOrder.nativeOrder())
      tensors[name] = when (info.type) {
        OnnxJavaType.FLOAT -> OnnxTensor.createTensor(env, bytes.asFloatBuffer(), shape)
        OnnxJavaType.INT64 -> OnnxTensor.createTensor(env, bytes.asLongBuffer(), shape)
        else -> OnnxTensor.createTensor(env, bytes, shape, info.type)
      }
    }
    return State(tensors) { tensors.values.forEach { it.close() } }
  }

  /** The memory a run leaves, for the next one; the run's result lives as long as it does. */
  private fun after(r: OrtSession.Result): State {
    val tensors = HashMap<String, OnnxTensor>()
    for ((name, value) in r) {
      if (name.startsWith("out_state_")) tensors[name.substring(4)] = value as OnnxTensor
    }
    return State(tensors) { r.close() }
  }

  private fun floats(a: FloatArray, vararg shape: Long): OnnxTensor =
    OnnxTensor.createTensor(env, FloatBuffer.wrap(a), shape)

  private fun array(t: OnnxTensor): FloatArray {
    val b = t.floatBuffer
    return FloatArray(b.remaining()).also { b.get(it) }
  }

  override fun close() = opened.forEach { it.close() }

  /**
   * SentencePiece's BPE, as the model's tokenizer file describes it: the pair whose joint piece
   * ranks highest is joined first, until none is left.
   */
  class Tokenizer(model: ByteArray) {
    private val ids = HashMap<String, Int>()
    private val scores = ArrayList<Float>()

    init {
      // The file is a protobuf; only its repeated field 1 {1: piece, 2: score} is needed.
      val b = ByteBuffer.wrap(model).order(ByteOrder.LITTLE_ENDIAN)
      while (b.hasRemaining()) {
        val key = varint(b)
        if (key != (1 shl 3 or 2)) {
          skip(b, key and 7)
          continue
        }
        val end = varint(b).let { b.position() + it }
        var piece = ""
        var score = 0f
        while (b.position() < end) {
          when (val k = varint(b)) {
            1 shl 3 or 2 -> piece = String(ByteArray(varint(b)).also { b.get(it) }, Charsets.UTF_8)
            2 shl 3 or 5 -> score = b.float
            else -> skip(b, k and 7)
          }
        }
        ids[piece] = scores.size
        scores.add(score)
      }
    }

    fun encode(line: String): LongArray {
      val clean = Normalizer.normalize(line, Normalizer.Form.NFKC).trim().replace(Regex("\\s+"), SPACE)
      if (clean.isEmpty()) return LongArray(0)
      val parts = (SPACE + clean).codePoints().toArray().map { String(Character.toChars(it)) }.toMutableList()
      while (true) {
        var best = -1
        var top = 0f
        for (i in 0 until parts.size - 1) {
          val id = ids[parts[i] + parts[i + 1]] ?: continue
          if (best < 0 || scores[id] > top) {
            best = i
            top = scores[id]
          }
        }
        if (best < 0) break
        parts[best] = parts[best] + parts.removeAt(best + 1)
      }
      // Id 0 is "unknown"; several in a row count as one.
      val out = ArrayList<Long>()
      for (p in parts) {
        val id = (ids[p] ?: 0).toLong()
        if (id != 0L || out.lastOrNull() != 0L) out.add(id)
      }
      return out.toLongArray()
    }

    private fun varint(b: ByteBuffer): Int {
      var v = 0L
      var shift = 0
      while (true) {
        val x = b.get().toInt()
        v = v or ((x and 0x7F).toLong() shl shift)
        if (x and 0x80 == 0) return v.toInt()
        shift += 7
      }
    }

    private fun skip(b: ByteBuffer, wire: Int) {
      when (wire) {
        0 -> varint(b)
        1 -> b.position(b.position() + 8)
        2 -> varint(b).let { b.position(b.position() + it) }
        5 -> b.position(b.position() + 4)
        else -> error("Unknown field in the tokenizer")
      }
    }
  }

  companion object {
    const val SAMPLE_RATE = 24_000
    const val MAX_VOICE_SECONDS = 20
    /** The most the model reads well in one line. */
    const val MAX_TOKENS = 50

    const val TEXT = "text_conditioner.onnx"
    const val MAIN = "flow_lm_main_int8.onnx"
    const val FLOW = "flow_lm_flow_int8.onnx"
    const val DECODER = "mimi_decoder_int8.onnx"
    const val ENCODER = "mimi_encoder.onnx"
    const val TOKENIZER = "tokenizer.model"
    const val BOS = "bos_before_voice.npy"

    private const val WIDTH = 1024
    private const val LATENT = 32
    private const val MAX_FRAMES = 400
    private const val DECODE_FRAMES = 4
    private const val EOS = -1f
    /** The model's recommended temperature, 0.3, as the spread of its noise. */
    private val SPREAD = sqrt(0.3)
    private const val SPACE = "\u2581"

    /** The numbers of a NumPy file of 32-bit floats. */
    fun readNpy(b: ByteArray): FloatArray {
      val header = (b[8].toInt() and 0xFF) or (b[9].toInt() and 0xFF shl 8)
      val f = ByteBuffer.wrap(b, 10 + header, b.size - 10 - header).order(ByteOrder.LITTLE_ENDIAN).asFloatBuffer()
      return FloatArray(f.remaining()).also { f.get(it) }
    }

    /**
     * Brings speech to an even level (about -20 dB), never above `peak`: the voices differ a
     * lot in how loud they come out, and some would clip.
     */
    fun level(a: FloatArray, peak: Float = 0.9f): FloatArray {
      var top = 0f
      for (v in a) top = maxOf(top, abs(v))
      if (top < 1e-4f) return a
      // Only the sounding parts count, not the pauses.
      var sum = 0.0
      var n = 0
      for (v in a) if (abs(v) > top * 0.05f) {
        sum += v * v
        n++
      }
      val gain = min(0.14f / sqrt(sum / n).toFloat(), peak / top)
      return FloatArray(a.size) { a[it] * gain }
    }

    /** 16-bit mono WAV. */
    fun wav(a: FloatArray, silence: Int = 0): ByteArray {
      val size = (a.size + silence) * 2
      val b = ByteBuffer.allocate(44 + size).order(ByteOrder.LITTLE_ENDIAN)
      b.put("RIFF".toByteArray()).putInt(36 + size).put("WAVEfmt ".toByteArray())
      b.putInt(16).putShort(1).putShort(1).putInt(SAMPLE_RATE).putInt(SAMPLE_RATE * 2).putShort(2).putShort(16)
      b.put("data".toByteArray()).putInt(size)
      for (v in a) b.putShort((v.coerceIn(-1f, 1f) * 32767f).toInt().toShort())
      return b.array()
    }

    /** The samples of a WAV made by [wav] (or alike: 16-bit mono at [SAMPLE_RATE]). */
    fun readWav(b: ByteArray): FloatArray {
      val d = ByteBuffer.wrap(b).order(ByteOrder.LITTLE_ENDIAN)
      var at = 12
      while (at + 8 <= b.size) {
        val size = d.getInt(at + 4)
        if (String(b, at, 4, Charsets.US_ASCII) == "data") {
          val n = min(size, b.size - at - 8) / 2
          return FloatArray(n) { d.getShort(at + 8 + it * 2) / 32768f }
        }
        at += 8 + size + (size and 1)
      }
      return FloatArray(0)
    }
  }
}
