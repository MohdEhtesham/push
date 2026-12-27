package com.ehtesham

import android.app.Application
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.ReactNativeHost
import com.facebook.react.ReactPackage
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.facebook.react.defaults.DefaultReactNativeHost
import com.facebook.react.modules.i18nmanager.I18nUtil

// 👇 ADD THIS IMPORT
import com.ehtesham.StepCounterPackage

class MainApplication : Application(), ReactApplication {

  override val reactNativeHost: ReactNativeHost =
      object : DefaultReactNativeHost(this) {
        override fun getPackages(): List<ReactPackage> =
            PackageList(this).packages.apply {
              // Manually add packages that aren't autolinked:
              // 👇 ADD THIS LINE
              add(StepCounterPackage())
              add(QiblaCompassPackage())
              add(KeepAwakePackage())
              add(RecitationPlayerPackage())
              add(LiveStreamPackage())
              add(StageServicePackage())
              add(VoicePackage())
              add(PrayerAlarmPackage())
              add(PicturePackage())
            }

        override fun getJSMainModuleName(): String = "index"
        override fun getUseDeveloperSupport(): Boolean = BuildConfig.DEBUG
        override val isNewArchEnabled: Boolean = BuildConfig.IS_NEW_ARCHITECTURE_ENABLED
        override val isHermesEnabled: Boolean = BuildConfig.IS_HERMES_ENABLED
      }

  override val reactHost: ReactHost
    get() = getDefaultReactHost(applicationContext, reactNativeHost)

  override fun onCreate() {
    super.onCreate()
    // The app mirrors its own layout for Urdu/Arabic, so keep React Native from also
    // flipping everything when the phone itself is set to an RTL language.
    I18nUtil.instance.allowRTL(applicationContext, false)
    // A live cut short (the app killed or crashed) may have left Do Not Disturb on.
    QuietMode.restore(this)
    loadReactNative(this)
  }
}
