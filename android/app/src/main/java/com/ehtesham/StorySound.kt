package com.ehtesham

import java.io.File
import java.io.RandomAccessFile
import kotlin.math.min

/**
 * The sound of a story's video, 44.1 kHz stereo: the lines the voice made (VoiceModule's WAV
 * files, each with its silence after it), and behind them, softly and on repeat, a sound of the
 * user's choice, a little louder before the first line and after the last. No Android classes
 * here, so it also runs on a computer for tests.
 */
class StorySound(
  private val lines: List<File>,
  private val back: Back?,
  /** How loud the sound behind is, 0..1. */
  private val volume: Float,
) {
  /** The sound behind: gives the next n frames, on repeat. */
  interface Back {
    fun read(left: FloatArray, right: FloatArray, n: Int)
  }

  /** Where each line begins, in frames, and after the last where the voice ends. */
  private val starts = LongArray(lines.size + 1)
  val frames: Long

  init {
    // Counted from the voice's own samples, so that no rounding adds up over the story.
    var samples = 0L
    for ((i, f) in lines.withIndex()) {
      starts[i] = LEAD + toFrames(samples)
      samples += (f.length() - WAV_HEADER) / 2
    }
    starts[lines.size] = LEAD + toFrames(samples)
    frames = starts[lines.size] + TAIL
  }

  val seconds get() = frames.toDouble() / RATE
  /** When line i begins, in seconds; for i = the number of lines, when the voice ends. */
  fun start(i: Int) = starts[i].toDouble() / RATE

  private var at = 0L
  private var line = -1
  private var voice = FloatArray(0)
  private var level = -1f
  private var left = FloatArray(0)
  private var right = FloatArray(0)

  /** Fills `out` with the next frames (left and right in turn); how many, 0 at the end. */
  fun read(out: ShortArray): Int {
    val n = min((out.size / 2).toLong(), frames - at).toInt()
    if (n <= 0) return 0
    if (left.size < n) {
      left = FloatArray(n)
      right = FloatArray(n)
    }
    if (back != null && volume > 0) {
      back.read(left, right, n)
    } else {
      left.fill(0f, 0, n)
      right.fill(0f, 0, n)
    }
    for (i in 0 until n) {
      val f = at + i
      val speaking = f >= starts[0] - NEAR && f < starts[lines.size] - NEAR
      val target = volume * if (speaking) UNDER else ALONE
      level = if (level < 0) target else level + (target - level) * SLOW
      val ends = min(1f, (frames - f).toFloat() / FADE_OUT) * min(1f, f.toFloat() / FADE_IN)
      val v = voiceAt(f)
      val g = level * ends
      out[i * 2] = pcm(v + left[i] * g)
      out[i * 2 + 1] = pcm(v + right[i] * g)
    }
    at += n
    return n
  }

  private fun pcm(v: Float) = (v.coerceIn(-1f, 1f) * 32767f).toInt().toShort()

  /** The voice at a frame: a smooth curve through its samples (24 kHz). */
  private fun voiceAt(f: Long): Float {
    if (f < starts[0] || f >= starts[lines.size]) return 0f
    if (line < 0 || f >= starts[line + 1]) {
      do line++ while (f >= starts[line + 1])
      voice = samples(lines[line])
    }
    val pos = (f - starts[line]) * VOICE_STEP
    val i = pos.toInt()
    val x = (pos - i).toFloat()
    val a = sample(i - 1)
    val b = sample(i)
    val c = sample(i + 1)
    val d = sample(i + 2)
    return b + 0.5f * x * (c - a + x * (2 * a - 5 * b + 4 * c - d + x * (3 * (b - c) + d - a)))
  }

  private fun sample(i: Int) = if (i in voice.indices) voice[i] else 0f

  private fun samples(f: File): FloatArray {
    val b = RandomAccessFile(f, "r").use { r ->
      ByteArray((r.length() - WAV_HEADER).toInt()).also {
        r.seek(WAV_HEADER.toLong())
        r.readFully(it)
      }
    }
    return FloatArray(b.size / 2) { ((b[it * 2].toInt() and 0xFF) or (b[it * 2 + 1].toInt() shl 8)) / 32768f }
  }

  companion object {
    const val RATE = 44_100
    private const val VOICE_RATE = 24_000
    private const val VOICE_STEP = VOICE_RATE.toDouble() / RATE
    /** PocketTts.wav() writes just this header before the samples. */
    private const val WAV_HEADER = 44
    /** Before the first line, and after the last (the sources are shown then). */
    private const val LEAD = RATE * 9L / 10
    private const val TAIL = RATE * 6L
    /** The sound behind goes down a little before the voice comes, and up again as it ends. */
    private const val NEAR = RATE * 4L / 10
    private const val UNDER = 0.30f
    private const val ALONE = 0.62f
    private const val SLOW = 1f / (RATE * 0.25f)
    private const val FADE_IN = RATE * 0.6f
    private const val FADE_OUT = RATE * 2.2f

    private fun toFrames(samples: Long) = samples * 147 / 80
  }
}
