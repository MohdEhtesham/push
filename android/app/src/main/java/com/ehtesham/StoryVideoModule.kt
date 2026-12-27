package com.ehtesham

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.ContentValues
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.ImageDecoder
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.util.Base64
import androidx.annotation.RequiresApi
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.io.File
import java.io.IOException
import java.util.concurrent.Executors
import kotlin.math.max
import kotlin.math.min

/**
 * Makes a video of a story on the phone (src/islamic/storyVideo.ts): the lines the Hindi voice
 * has spoken (VoiceModule, a finished job), with the story's pictures, its words, and a sound
 * behind it, kept in the phone's Movies folder. Nothing goes over the internet.
 */
class StoryVideoModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext), ActivityEventListener {

  private val worker = Executors.newSingleThreadExecutor()
  /** The video being made; another number (or 0) stops it. */
  @Volatile private var job = 0
  private var last = 0
  private var pickPromise: Promise? = null

  init {
    reactContext.addActivityEventListener(this)
  }

  override fun getName() = "StoryVideo"

  /**
   * Makes the video. Options: job (the voice's), lines [{kind: title | line | lesson, label,
   * text}] (one for each of the job's lines, in order), sources {label, text, small}, title,
   * pictures (base64 PNGs, or content:// addresses), sound (an address, or none), volume (0..1),
   * portrait, name (the file's). Tells how far it is by "StoryVideoProgress" {done: 0..1};
   * resolves {uri, name, seconds}. Rejects with a code: old, gone, picture, sound, stopped, video.
   */
  @ReactMethod
  fun make(options: ReadableMap, promise: Promise) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
      promise.reject("old", "Needs Android 10")
      return
    }
    val mine = ++last
    job = mine
    worker.execute {
      try {
        promise.resolve(work(options, mine))
      } catch (_: StoryStopped) {
        promise.reject("stopped", "Stopped")
      } catch (t: Throwable) {
        // Also OutOfMemoryError: full HD pictures are large.
        promise.reject((t as? Failure)?.code ?: "video", t.message ?: t.javaClass.simpleName, t)
      }
    }
  }

  private class Failure(val code: String, cause: Throwable? = null) : Exception(cause?.message ?: code, cause)

  @RequiresApi(Build.VERSION_CODES.Q)
  private fun work(o: ReadableMap, mine: Int): Any {
    val stopped = { job != mine }
    val list = o.getArray("lines") ?: throw Failure("gone")
    val voiceJob = o.getInt("job")
    val files = (0 until list.size()).map { File(VoiceModule.spokenDir(reactContext), "$voiceJob-$it.wav") }
    if (files.isEmpty() || files.any { !it.exists() }) throw Failure("gone")
    val pictures = pictures(o.getArray("pictures"))
    if (stopped()) throw StoryStopped()

    val uri = text(o, "sound").takeIf { it.isNotEmpty() }?.let(Uri::parse)
    val back = try {
      uri?.let { StoryEncoder.Loop(reactContext, it) }
    } catch (e: Exception) {
      throw Failure("sound", e)
    }
    back.use {
      val sound = StorySound(files, back, o.getDouble("volume").toFloat())
      val (width, height) = StoryEncoder.size(o.getBoolean("portrait"))
      val scene = StoryScene(width, height, text(o, "title"), pictures, cards(o, list, sound), sound.seconds)
      val name = text(o, "name")
      val made = save("$name.mp4") { fd ->
        var told = -1
        StoryEncoder.make(scene, sound, fd, stopped) { done ->
          val percent = (done * 100).toInt()
          if (percent != told) {
            told = percent
            progress(done)
          }
        }
      }
      return Arguments.createMap().apply {
        putString("uri", made.toString())
        putString("name", "$name.mp4")
        putDouble("seconds", sound.seconds)
      }
    }
  }

  private fun text(m: ReadableMap?, key: String): String =
    if (m != null && m.hasKey(key) && !m.isNull(key)) m.getString(key) ?: "" else ""

  /** The texts in time with the voice; lines in a row with the same text are one card. */
  private fun cards(o: ReadableMap, lines: ReadableArray, sound: StorySound): List<StoryScene.Card> {
    val cards = ArrayList<StoryScene.Card>()
    for (i in 0 until lines.size()) {
      val l = lines.getMap(i)
      val kind = when (text(l, "kind")) {
        "title" -> StoryScene.Kind.TITLE
        "lesson" -> StoryScene.Kind.LESSON
        else -> StoryScene.Kind.LINE
      }
      val said = text(l, "text")
      val before = cards.lastOrNull()
      val from = when {
        before == null -> 0.0
        before.kind == kind && before.text == said -> cards.removeAt(cards.size - 1).from
        else -> sound.start(i)
      }
      cards.add(StoryScene.Card(kind, text(l, "label"), said, "", from, sound.start(i + 1)))
    }
    val sources = o.getMap("sources")
    if (text(sources, "text").isNotEmpty()) {
      cards.add(
        StoryScene.Card(
          StoryScene.Kind.SOURCES, text(sources, "label"), text(sources, "text"), text(sources, "small"),
          sound.start(lines.size()), sound.seconds,
        ),
      )
    }
    return cards
  }

  @RequiresApi(Build.VERSION_CODES.Q)
  private fun pictures(list: ReadableArray?): List<Bitmap> {
    if (list == null || list.size() == 0) throw Failure("picture")
    return (0 until list.size()).map { i ->
      val s = list.getString(i) ?: throw Failure("picture")
      val b = try {
        if (s.startsWith("content:")) photo(Uri.parse(s))
        else Base64.decode(s, Base64.DEFAULT).let { BitmapFactory.decodeByteArray(it, 0, it.size) }
      } catch (e: Exception) {
        throw Failure("picture", e)
      } ?: throw Failure("picture")
      if (b.config == Bitmap.Config.ARGB_8888) b else b.copy(Bitmap.Config.ARGB_8888, false)
    }
  }

  /** A photo of the user's, the right way up, no larger than the video needs. */
  @RequiresApi(Build.VERSION_CODES.Q)
  private fun photo(uri: Uri): Bitmap =
    ImageDecoder.decodeBitmap(ImageDecoder.createSource(reactContext.contentResolver, uri)) { d, info, _ ->
      // The graphics chip's own bitmaps cannot be given to OpenGL.
      d.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
      val s = min(1.0, PHOTO_SIDE.toDouble() / max(info.size.width, info.size.height))
      d.setTargetSize(max(1, (info.size.width * s).toInt()), max(1, (info.size.height * s).toInt()))
    }

  /** A new video in Movies/IslamicNoor, seen by other apps once `write` has finished it. */
  @RequiresApi(Build.VERSION_CODES.Q)
  private fun save(name: String, write: (java.io.FileDescriptor) -> Unit): Uri {
    val resolver = reactContext.contentResolver
    val values = ContentValues().apply {
      put(MediaStore.Video.Media.DISPLAY_NAME, name)
      put(MediaStore.Video.Media.MIME_TYPE, "video/mp4")
      put(MediaStore.Video.Media.RELATIVE_PATH, Environment.DIRECTORY_MOVIES + "/IslamicNoor")
      put(MediaStore.Video.Media.IS_PENDING, 1)
    }
    val uri = resolver.insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, values) ?: throw IOException("No file")
    try {
      (resolver.openFileDescriptor(uri, "rw") ?: throw IOException("No file")).use { write(it.fileDescriptor) }
      resolver.update(uri, ContentValues().apply { put(MediaStore.Video.Media.IS_PENDING, 0) }, null, null)
      return uri
    } catch (t: Throwable) {
      resolver.delete(uri, null, null)
      throw t
    }
  }

  @ReactMethod
  fun cancel() {
    job = 0
  }

  /** Lets the user choose photos on the phone: their addresses, or null when none was chosen. */
  @ReactMethod
  fun pickPhotos(promise: Promise) {
    val activity = reactContext.currentActivity
    if (activity == null) {
      promise.resolve(null)
      return
    }
    pickPromise?.resolve(null)
    pickPromise = promise
    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
      addCategory(Intent.CATEGORY_OPENABLE)
      type = "image/*"
      putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
    }
    try {
      activity.startActivityForResult(intent, PICK_PHOTOS)
    } catch (_: ActivityNotFoundException) {
      pickPromise = null
      promise.resolve(null)
    }
  }

  override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
    if (requestCode != PICK_PHOTOS) return
    val promise = pickPromise ?: return
    pickPromise = null
    val clip = data?.clipData
    val uris = when {
      resultCode != Activity.RESULT_OK || data == null -> emptyList()
      clip != null -> (0 until clip.itemCount).mapNotNull { clip.getItemAt(it).uri }
      else -> listOfNotNull(data.data)
    }
    if (uris.isEmpty()) promise.resolve(null)
    else promise.resolve(Arguments.createArray().apply { uris.forEach { pushString(it.toString()) } })
  }

  override fun onNewIntent(intent: Intent) {}

  /** Opens the video in the phone's own player. */
  @ReactMethod
  fun watch(uri: String) {
    val view = Intent(Intent.ACTION_VIEW).apply {
      setDataAndType(Uri.parse(uri), "video/mp4")
      addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    }
    try {
      reactContext.currentActivity?.startActivity(view)
    } catch (_: ActivityNotFoundException) {
    }
  }

  @ReactMethod
  fun share(uri: String) {
    val send = Intent(Intent.ACTION_SEND).apply {
      type = "video/mp4"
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

  private fun progress(done: Float) {
    if (!reactContext.hasActiveReactInstance()) return
    reactContext
      .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      .emit("StoryVideoProgress", Arguments.createMap().apply { putDouble("done", done.toDouble()) })
  }

  override fun invalidate() {
    reactContext.removeActivityEventListener(this)
    job = 0
    pickPromise?.resolve(null)
    pickPromise = null
    worker.shutdown()
    super.invalidate()
  }

  private companion object {
    const val PICK_PHOTOS = 4721
    const val PHOTO_SIDE = 1800
  }
}
