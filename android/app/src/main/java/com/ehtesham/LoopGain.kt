package com.ehtesham

import androidx.media3.common.C
import androidx.media3.common.audio.AudioProcessor
import androidx.media3.common.audio.BaseAudioProcessor
import androidx.media3.common.util.UnstableApi
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.roundToInt

/**
 * Turns the player's sound down by `gain` (0..1), before StreamAudioTap copies it into a live:
 * the phone's speaker and the stream hear the same level. The player's own volume would only
 * reach the speaker, as the copy is taken before it. A recitation plays at 1 (unchanged); the
 * sound behind a live at the level the user chose.
 */
@UnstableApi
class LoopGain : BaseAudioProcessor() {
  @Volatile var gain = 1f

  // Another kind of sound passes unchanged (not set = this step is skipped), never stopping the
  // player: the level is a nicety, the sound itself is not.
  override fun onConfigure(inputAudioFormat: AudioProcessor.AudioFormat): AudioProcessor.AudioFormat =
    if (inputAudioFormat.encoding == C.ENCODING_PCM_16BIT ||
      inputAudioFormat.encoding == C.ENCODING_PCM_FLOAT
    ) {
      inputAudioFormat
    } else {
      AudioProcessor.AudioFormat.NOT_SET
    }

  override fun queueInput(inputBuffer: ByteBuffer) {
    val size = inputBuffer.remaining()
    if (size == 0) return
    val g = gain
    val input = inputBuffer.duplicate().order(ByteOrder.nativeOrder())
    val out = replaceOutputBuffer(size)
    if (inputAudioFormat.encoding == C.ENCODING_PCM_16BIT) {
      while (input.remaining() >= 2) {
        out.putShort((input.short * g).roundToInt().coerceIn(-32768, 32767).toShort())
      }
    } else {
      while (input.remaining() >= 4) out.putFloat(input.float * g)
    }
    inputBuffer.position(inputBuffer.limit())
    out.flip()
  }
}
