package com.mrkaroll.steptracker

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class StepModule(
    reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

    private val prefs
        get() = reactApplicationContext.getSharedPreferences(
            StepCounterService.PREFS_NAME,
            Context.MODE_PRIVATE
        )

    override fun getName(): String {
        return "StepModule"
    }

    // Compatibility with older app code
    @ReactMethod
    fun getSteps(promise: Promise) {

        try {

            val today = SimpleDateFormat(
                "yyyy-MM-dd",
                Locale.US
            ).format(Date())

            val history = JSONObject(
                prefs.getString("history", "{}") ?: "{}"
            )

            promise.resolve(
                history.optLong(today, 0).toDouble()
            )

        } catch (e: Exception) {

            promise.reject("STEP_COUNT_ERROR", e)
        }
    }

    // Automatically start unless the user has stopped tracking
    @ReactMethod
    fun ensureTracking(promise: Promise) {

        if (
            prefs.contains(StepCounterService.KEY_TRACKING_ENABLED) &&
            !prefs.getBoolean(
                StepCounterService.KEY_TRACKING_ENABLED,
                false
            )
        ) {
            promise.resolve(false)
            return
        }

        startTracking(promise)
    }

    // Explicitly enable tracking
    @ReactMethod
    fun startTracking(promise: Promise) {

        val key = StepCounterService.KEY_TRACKING_ENABLED

        val hadPreviousValue = prefs.contains(key)
        val previousValue = prefs.getBoolean(key, false)

        try {

            if (
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q &&
                ContextCompat.checkSelfPermission(
                    reactApplicationContext,
                    Manifest.permission.ACTIVITY_RECOGNITION
                ) != PackageManager.PERMISSION_GRANTED
            ) {
                promise.reject(
                    "PERMISSION_DENIED",
                    "Activity recognition permission is required"
                )
                return
            }

            prefs.edit()
                .putBoolean(key, true)
                .apply()

            val intent = Intent(
                reactApplicationContext,
                StepCounterService::class.java
            )

            ContextCompat.startForegroundService(
                reactApplicationContext,
                intent
            )

            promise.resolve(true)

        } catch (e: Exception) {

            val editor = prefs.edit()

            if (hadPreviousValue) {
                editor.putBoolean(key, previousValue)
            } else {
                editor.remove(key)
            }

            editor.apply()

            promise.reject("START_TRACKING_ERROR", e)
        }
    }

    // Stop tracking and remember the user's choice
    @ReactMethod
    fun stopTracking(promise: Promise) {

        try {

            prefs.edit()
                .putBoolean(
                    StepCounterService.KEY_TRACKING_ENABLED,
                    false
                )
                .apply()

            val intent = Intent(
                reactApplicationContext,
                StepCounterService::class.java
            )

            reactApplicationContext.stopService(intent)

            promise.resolve(true)

        } catch (e: Exception) {

            promise.reject("STOP_TRACKING_ERROR", e)
        }
    }

    // Read stored steps and tracking status
    @ReactMethod
    fun getStepSnapshot(promise: Promise) {

        try {

            val stored = prefs.all

            val result = JSONObject()

            result.put(
                "history",
                JSONObject(
                    stored["history"] as? String ?: "{}"
                )
            )

            result.put(
                "totalSteps",
                stored["totalSteps"] as? Long ?: 0L
            )

            result.put(
                "trackingEnabled",
                stored[StepCounterService.KEY_TRACKING_ENABLED]
                        as? Boolean ?: false
            )

            result.put(
                "trackingRunning",
                StepCounterService.isTracking
            )

            promise.resolve(result.toString())

        } catch (e: Exception) {

            promise.reject(
                "STEP_HISTORY_ERROR",
                e
            )
        }
    }
}
