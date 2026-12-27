package com.ehtesham

import android.content.ContentValues
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.view.View
import androidx.annotation.RequiresApi
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.UiThreadUtil
import com.facebook.react.uimanager.ViewManager
import com.facebook.react.uimanager.util.ReactFindViewUtil
import java.io.IOException
import java.util.concurrent.Executors

/**
 * Makes a picture of a part of the screen (src/islamic/picture.ts): a verse, a hadith, a dua or a
 * story's name on a card. It is kept in the phone's Pictures folder and can be sent to another
 * app from there.
 */
class PictureModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  private val worker = Executors.newSingleThreadExecutor()

  override fun getName() = "Picture"

  /**
   * Draws the view with this nativeID as a JPEG of width x height pixels, and resolves its
   * address. The view is drawn again at that size, not copied from the screen, so the letters
   * are sharp whatever the phone's screen is. Rejects with a code: old, gone, picture, full.
   */
  @ReactMethod
  fun make(id: String, width: Double, height: Double, name: String, promise: Promise) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
      promise.reject("old", "Android 10 or newer is needed")
      return
    }
    UiThreadUtil.runOnUiThread {
      val root = reactContext.currentActivity?.window?.decorView
      val view = root?.let { ReactFindViewUtil.findView(it, id) }
      if (view == null || view.width == 0 || view.height == 0) {
        promise.reject("gone", "No such view")
        return@runOnUiThread
      }
      val bitmap = try {
        draw(view, width.toInt(), height.toInt())
      } catch (t: Throwable) {
        promise.reject("picture", t)
        return@runOnUiThread
      }
      worker.execute {
        try {
          promise.resolve(save(bitmap, name).toString())
        } catch (t: Throwable) {
          promise.reject("full", t)
        } finally {
          bitmap.recycle()
        }
      }
    }
  }

  private fun draw(view: View, width: Int, height: Int): Bitmap {
    val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    // A JPEG has no see-through parts: they would come out black.
    canvas.drawColor(Color.WHITE)
    canvas.scale(width.toFloat() / view.width, height.toFloat() / view.height)
    view.draw(canvas)
    return bitmap
  }

  @RequiresApi(Build.VERSION_CODES.Q)
  private fun save(bitmap: Bitmap, name: String): Uri {
    val resolver = reactContext.contentResolver
    val images = MediaStore.Images.Media.EXTERNAL_CONTENT_URI
    val values = ContentValues().apply {
      put(MediaStore.Images.Media.DISPLAY_NAME, "$name.jpg")
      put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg")
      put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/IslamicNoor")
      put(MediaStore.Images.Media.IS_PENDING, 1)
    }
    val uri = resolver.insert(images, values) ?: throw IOException("No file")
    try {
      (resolver.openOutputStream(uri) ?: throw IOException("No file")).use {
        if (!bitmap.compress(Bitmap.CompressFormat.JPEG, QUALITY, it)) throw IOException("Not written")
      }
      resolver.update(uri, ContentValues().apply { put(MediaStore.Images.Media.IS_PENDING, 0) }, null, null)
      return uri
    } catch (t: Throwable) {
      resolver.delete(uri, null, null)
      throw t
    }
  }

  /** Lets the user choose the app the picture goes to. */
  @ReactMethod
  fun share(uri: String, text: String) {
    val send = Intent(Intent.ACTION_SEND).apply {
      type = "image/jpeg"
      putExtra(Intent.EXTRA_STREAM, Uri.parse(uri))
      if (text.isNotEmpty()) putExtra(Intent.EXTRA_TEXT, text)
      addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    }
    reactContext.currentActivity?.startActivity(Intent.createChooser(send, null))
  }

  override fun invalidate() {
    worker.shutdown()
    super.invalidate()
  }

  private companion object {
    /** Clean letters, and well under the 2 MB that YouTube takes for a thumbnail. */
    const val QUALITY = 93
  }
}

class PicturePackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext) =
    listOf(PictureModule(reactContext))

  override fun createViewManagers(reactContext: ReactApplicationContext) =
    emptyList<ViewManager<*, *>>()
}
