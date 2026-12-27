package com.ehtesham

import androidx.media3.common.C
import androidx.media3.common.util.UnstableApi
import androidx.media3.exoplayer.audio.TeeAudioProcessor
import com.pedro.encoder.input.sources.audio.BufferAudioSource
import java.nio.ByteBuffer
import java.nio.ByteOrder

/**
 * The recitation player's sound, copied into the live stream (into each of its streams, when a
 * video live sends two).
 *
 * The player's audio chain ends in a TeeAudioProcessor that hands every buffer here, on its way
 * to the speaker. While the app streams, the samples are turned into the stream's format
 * (44.1 kHz, stereo, 16 bit) and queued in the stream's audio source; otherwise they are dropped
 * at once. So the stream carries this app's sound and nothing else: no microphone, no other
 * app, no notification. The copy is taken before the phone's volume, which does not matter.
 */
@UnstableApi
object StreamAudioTap : TeeAudioProcessor.AudioBufferSink {
  const val RATE = 44_100

  private val lock = Any()
  private var targets: List<BufferAudioSource> = emptyList()
  private var inRate = RATE
  private var inChannels = 2
  private var inEncoding = C.ENCODING_PCM_16BIT

  // Resampling, by straight lines between samples: the last frame of the previous buffer, and
  // where the next output frame falls after it, counted in input frames.
  private var prevL = 0f
  private var prevR = 0f
  private var pos = 0.0
  private var out = ByteArray(0)

  fun attach(sources: List<BufferAudioSource>) = synchronized(lock) {
    targets = sources
    resetResampler()
  }

  fun detach() = synchronized(lock) { targets = emptyList() }

  override fun flush(sampleRateHz: Int, channelCount: Int, encoding: Int) = synchronized(lock) {
    inRate = sampleRateHz
    inChannels = channelCount
    inEncoding = encoding
    resetResampler()
  }

  override fun handleBuffer(buffer: ByteBuffer) {
    synchronized(lock) {
      if (targets.isEmpty()) return
      // The buffer handed over is a read-only view, big-endian by default: PCM is in the
      // platform's order.
      val data = buffer.duplicate().order(ByteOrder.nativeOrder())
      val width = when (inEncoding) {
        C.ENCODING_PCM_16BIT -> 2
        C.ENCODING_PCM_FLOAT -> 4
        else -> return
      }
      val channels = inChannels
      if (channels <= 0 || inRate <= 0) return
      val frames = data.remaining() / (width * channels)
      if (frames == 0) return
      val base = data.position()

      fun sample(frame: Int, channel: Int): Float {
        val at = base + (frame * channels + channel) * width
        return if (width == 2) data.getShort(at) / 32768f else data.getFloat(at)
      }
      fun left(frame: Int) = sample(frame, 0)
      fun right(frame: Int) = if (channels > 1) sample(frame, 1) else sample(frame, 0)

      val step = inRate.toDouble() / RATE
      val most = ((frames - pos) / step).toInt() + 2
      if (out.size < most * 4) out = ByteArray(most * 4)
      var n = 0
      var p = pos
      // Frame 0 of the sequence is the previous buffer's last frame; frame k is input frame k - 1.
      while (p < frames) {
        val i = p.toInt()
        val f = (p - i).toFloat()
        val l0 = if (i == 0) prevL else left(i - 1)
        val r0 = if (i == 0) prevR else right(i - 1)
        put(n * 4, l0 + (left(i) - l0) * f)
        put(n * 4 + 2, r0 + (right(i) - r0) * f)
        n++
        p += step
      }
      pos = p - frames
      prevL = left(frames - 1)
      prevR = right(frames - 1)
      // Each source copies the samples into its own queue, so all can take the same array.
      if (n > 0) for (source in targets) source.setBuffer(out, 0, n * 4)
    }
  }

  private fun put(at: Int, value: Float) {
    val s = (value.coerceIn(-1f, 1f) * 32767f).toInt()
    out[at] = (s and 0xFF).toByte()
    out[at + 1] = (s shr 8 and 0xFF).toByte()
  }

  private fun resetResampler() {
    prevL = 0f
    prevR = 0f
    pos = 0.0
  }
}
