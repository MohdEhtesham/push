package com.ehtesham

import android.graphics.SurfaceTexture
import android.os.Build
import android.view.TextureView
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext

/**
 * <VideoLivePreview>: the video live's picture on the live screen, exactly as it goes to the
 * stream. VideoFileSource draws on it while a video live runs; otherwise it stays empty.
 */
class VideoLivePreviewManager : SimpleViewManager<TextureView>() {

  override fun getName() = "VideoLivePreview"

  override fun createViewInstance(context: ThemedReactContext): TextureView =
    TextureView(context).apply {
      surfaceTextureListener = object : TextureView.SurfaceTextureListener {
        override fun onSurfaceTextureAvailable(texture: SurfaceTexture, width: Int, height: Int) {
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) VideoFileSource.showOn(texture, width, height)
        }

        override fun onSurfaceTextureSizeChanged(texture: SurfaceTexture, width: Int, height: Int) {
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) VideoFileSource.showOn(texture, width, height)
        }

        override fun onSurfaceTextureDestroyed(texture: SurfaceTexture): Boolean {
          // Waits until nothing draws on it any more, then lets the view release it.
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) VideoFileSource.hideFrom(texture)
          return true
        }

        override fun onSurfaceTextureUpdated(texture: SurfaceTexture) {}
      }
    }
}
