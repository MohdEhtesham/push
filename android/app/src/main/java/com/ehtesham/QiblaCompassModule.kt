package com.ehtesham

import android.content.Context
import android.hardware.GeomagneticField
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.SystemClock
import android.view.Surface
import android.view.WindowManager
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.LifecycleEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.sin

/**
 * Live compass for the Qibla screen.
 *
 * Uses the rotation-vector sensor (gyro-fused, the steadiest), falling back to
 * accelerometer + magnetometer on phones without it. Emits "QiblaCompassHeading" with
 * the magnetic heading of the top of the phone (degrees clockwise from magnetic North)
 * and the magnetometer accuracy (0 = unreliable … 3 = high). JS adds the declination
 * from getDeclination() to turn it into a true-North heading.
 */
class QiblaCompassModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext), SensorEventListener, LifecycleEventListener {

  private val sensorManager =
    reactContext.getSystemService(Context.SENSOR_SERVICE) as SensorManager
  private val windowManager =
    reactContext.getSystemService(Context.WINDOW_SERVICE) as WindowManager

  private val rotationMatrix = FloatArray(9)
  private val remapped = FloatArray(9)
  private val orientation = FloatArray(3)
  private var gravity: FloatArray? = null
  private var magnetic: FloatArray? = null

  private var usingFused = false
  private var wanted = false // JS asked for updates
  private var listening = false // sensors currently registered
  private var accuracy = SensorManager.SENSOR_STATUS_ACCURACY_HIGH

  // Heading is smoothed as a unit vector so 359° → 0° does not jump.
  private var smoothSin = 0.0
  private var smoothCos = 1.0
  private var hasReading = false
  private var lastSentAt = 0L
  private var lastSent = -1000.0

  init {
    reactContext.addLifecycleEventListener(this)
  }

  override fun getName() = "QiblaCompass"

  private fun fusedSensor(): Sensor? =
    sensorManager.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR)
      ?: sensorManager.getDefaultSensor(Sensor.TYPE_GEOMAGNETIC_ROTATION_VECTOR)

  @ReactMethod
  fun isAvailable(promise: Promise) {
    val raw = sensorManager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER) != null &&
      sensorManager.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD) != null
    promise.resolve(fusedSensor() != null || raw)
  }

  @ReactMethod
  fun start() {
    wanted = true
    hasReading = false
    lastSent = -1000.0
    register()
  }

  @ReactMethod
  fun stop() {
    wanted = false
    unregister()
  }

  /** Magnetic declination at this place, so heading can be corrected to true North. */
  @ReactMethod
  fun getDeclination(lat: Double, lon: Double, promise: Promise) {
    val field = GeomagneticField(lat.toFloat(), lon.toFloat(), 0f, System.currentTimeMillis())
    promise.resolve(field.declination.toDouble())
  }

  // Required by NativeEventEmitter on the JS side.
  @ReactMethod
  fun addListener(eventName: String) {}

  @ReactMethod
  fun removeListeners(count: Double) {}

  private fun register() {
    if (listening) return
    val fused = fusedSensor()
    val magnetometer = sensorManager.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD)
    usingFused = fused != null
    if (fused != null) {
      sensorManager.registerListener(this, fused, SensorManager.SENSOR_DELAY_UI)
    } else {
      sensorManager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)?.let {
        sensorManager.registerListener(this, it, SensorManager.SENSOR_DELAY_UI)
      }
    }
    // Registered in both modes: it is also where calibration accuracy is reported.
    magnetometer?.let { sensorManager.registerListener(this, it, SensorManager.SENSOR_DELAY_UI) }
    listening = true
  }

  private fun unregister() {
    if (!listening) return
    sensorManager.unregisterListener(this)
    listening = false
    gravity = null
    magnetic = null
  }

  override fun onSensorChanged(event: SensorEvent) {
    when (event.sensor.type) {
      Sensor.TYPE_ROTATION_VECTOR, Sensor.TYPE_GEOMAGNETIC_ROTATION_VECTOR ->
        SensorManager.getRotationMatrixFromVector(rotationMatrix, event.values)
      Sensor.TYPE_ACCELEROMETER -> {
        gravity = lowPass(event.values, gravity)
        if (!rawMatrix()) return
      }
      Sensor.TYPE_MAGNETIC_FIELD -> {
        magnetic = lowPass(event.values, magnetic)
        if (usingFused || !rawMatrix()) return
      }
      else -> return
    }
    publish()
  }

  private fun rawMatrix(): Boolean {
    val g = gravity ?: return false
    val m = magnetic ?: return false
    return SensorManager.getRotationMatrix(rotationMatrix, null, g, m)
  }

  private fun lowPass(input: FloatArray, previous: FloatArray?): FloatArray {
    if (previous == null) return input.copyOf()
    for (i in input.indices) previous[i] += 0.15f * (input[i] - previous[i])
    return previous
  }

  private fun publish() {
    // Keep "top of the screen" as the pointing direction whatever way the screen is turned.
    val (axisX, axisY) = when (displayRotation()) {
      Surface.ROTATION_90 -> SensorManager.AXIS_Y to SensorManager.AXIS_MINUS_X
      Surface.ROTATION_180 -> SensorManager.AXIS_MINUS_X to SensorManager.AXIS_MINUS_Y
      Surface.ROTATION_270 -> SensorManager.AXIS_MINUS_Y to SensorManager.AXIS_X
      else -> SensorManager.AXIS_X to SensorManager.AXIS_Y
    }
    SensorManager.remapCoordinateSystem(rotationMatrix, axisX, axisY, remapped)
    SensorManager.getOrientation(remapped, orientation)
    val azimuth = orientation[0].toDouble()

    if (!hasReading) {
      smoothSin = sin(azimuth)
      smoothCos = cos(azimuth)
      hasReading = true
    } else {
      smoothSin += 0.2 * (sin(azimuth) - smoothSin)
      smoothCos += 0.2 * (cos(azimuth) - smoothCos)
    }
    val heading = (Math.toDegrees(atan2(smoothSin, smoothCos)) + 360.0) % 360.0

    val now = SystemClock.uptimeMillis()
    val moved = abs(((heading - lastSent + 540.0) % 360.0) - 180.0)
    if (now - lastSentAt < 40 || moved < 0.5) return
    lastSentAt = now
    lastSent = heading

    val payload = Arguments.createMap().apply {
      putDouble("heading", heading)
      putInt("accuracy", accuracy)
    }
    reactContext
      .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      .emit("QiblaCompassHeading", payload)
  }

  @Suppress("DEPRECATION")
  private fun displayRotation(): Int = windowManager.defaultDisplay.rotation

  override fun onAccuracyChanged(sensor: Sensor, accuracy: Int) {
    if (sensor.type == Sensor.TYPE_MAGNETIC_FIELD) this.accuracy = accuracy
  }

  // Sensors stop while the app is in the background, to save battery.
  override fun onHostResume() {
    if (wanted) register()
  }

  override fun onHostPause() {
    unregister()
  }

  override fun onHostDestroy() {
    unregister()
  }

  override fun invalidate() {
    unregister()
    reactContext.removeLifecycleEventListener(this)
    super.invalidate()
  }
}
