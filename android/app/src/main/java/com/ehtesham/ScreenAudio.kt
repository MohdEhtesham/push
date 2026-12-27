package com.ehtesham

import android.annotation.SuppressLint
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioPlaybackCaptureConfiguration
import android.media.AudioRecord
import android.media.projection.MediaProjection
import android.os.Build
import androidx.annotation.RequiresApi
import com.pedro.encoder.input.sources.audio.BufferAudioSource
import kotlin.math.max

/**
 * The sound the phone plays, copied into a screen live's streams: Android's playback capture,
 * so only what apps play and let be copied (media and games mostly; never calls, and never the
 * microphone). Android asks the audio-recording permission for it all the same; without it the
 * live has no sound.
 */
@RequiresApi(Build.VERSION_CODES.Q)
class ScreenAudio(private val projection: MediaProjection) {
  @Volatile private var running = false
  private var record: AudioRecord? = null
  private var thread: Thread? = null

  /** Starts copying into [targets] (44.1 kHz, stereo, 16 bit); false when Android refuses. */
  @SuppressLint("MissingPermission")
  fun start(targets: List<BufferAudioSource>): Boolean {
    val r = try {
      val config = AudioPlaybackCaptureConfiguration.Builder(projection)
        .addMatchingUsage(AudioAttributes.USAGE_MEDIA)
        .addMatchingUsage(AudioAttributes.USAGE_GAME)
        .addMatchingUsage(AudioAttributes.USAGE_UNKNOWN)
        .build()
      val format = AudioFormat.Builder()
        .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
        .setSampleRate(StreamAudioTap.RATE)
        .setChannelMask(AudioFormat.CHANNEL_IN_STEREO)
        .build()
      val min = AudioRecord.getMinBufferSize(
        StreamAudioTap.RATE, AudioFormat.CHANNEL_IN_STEREO, AudioFormat.ENCODING_PCM_16BIT,
      )
      AudioRecord.Builder()
        .setAudioFormat(format)
        .setBufferSizeInBytes(max(min, CHUNK) * 4)
        .setAudioPlaybackCaptureConfig(config)
        .build()
    } catch (_: Exception) {
      // No permission, or a phone without playback capture.
      return false
    }
    if (r.state != AudioRecord.STATE_INITIALIZED) {
      r.release()
      return false
    }
    try {
      r.startRecording()
    } catch (_: Exception) {
      r.release()
      return false
    }
    record = r
    running = true
    thread = Thread({
      val buffer = ByteArray(CHUNK)
      while (running) {
        val n = r.read(buffer, 0, buffer.size)
        if (n < 0) break
        // Each source copies the samples into its own queue.
        if (n > 0) for (target in targets) target.setBuffer(buffer, 0, n)
      }
    }, "ScreenAudio").also { it.start() }
    return true
  }

  fun stop() {
    running = false
    val r = record ?: return
    record = null
    try {
      r.stop()
    } catch (_: Exception) {
    }
    thread?.join(1_000)
    thread = null
    r.release()
  }

  private companion object {
    // 20 ms of 44.1 kHz stereo 16-bit sound.
    const val CHUNK = 3528
  }
}
