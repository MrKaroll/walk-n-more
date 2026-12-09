package com.mrkaroll.steptracker

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.IBinder
import android.os.SystemClock
import android.util.Log
import androidx.core.app.NotificationCompat
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class StepCounterService : Service(), SensorEventListener {

    companion object {
        const val CHANNEL_ID = "walk_n_more_steps"
        const val NOTIFICATION_ID = 1001
        const val PREFS_NAME = "walk_n_more_native_steps"
        const val KEY_TRACKING_ENABLED = "trackingEnabled"

        const val ACTION_STOP =
            "com.vikinggroup.walknmore.STOP_TRACKING"

        @Volatile
        var isTracking = false
            private set
    }

    private lateinit var sensorManager: SensorManager
    private var lastSensorValue: Long? = null
    private var registered = false

    private val handler = Handler(Looper.getMainLooper())
    private var lastNotificationText = ""

    private val prefs by lazy {
        getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    }

    private val notificationUpdater = object : Runnable {

        override fun run() {
            if (registered) {
                updateNotification()
                handler.postDelayed(this, 3000L)
            }
        }
    }

    override fun onCreate() {
        super.onCreate()

        sensorManager =
            getSystemService(Context.SENSOR_SERVICE) as SensorManager

        createNotificationChannel()
    }

    override fun onStartCommand(
        intent: Intent?,
        flags: Int,
        startId: Int
    ): Int {

        if (intent?.action == ACTION_STOP) {

            prefs.edit()
                .putBoolean(KEY_TRACKING_ENABLED, false)
                .apply()

            stopSelf()

            return START_NOT_STICKY
        }

        if (!prefs.getBoolean(KEY_TRACKING_ENABLED, false)) {
            stopSelf()
            return START_NOT_STICKY
        }

        if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q &&
            checkSelfPermission(Manifest.permission.ACTIVITY_RECOGNITION) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            stopSelf()
            return START_NOT_STICKY
        }

        try {

            lastNotificationText = getNotificationText()

            val notification = createNotification(
                lastNotificationText
            )

            if (Build.VERSION.SDK_INT >= 34) {

                startForeground(
                    NOTIFICATION_ID,
                    notification,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH
                )

            } else {

                startForeground(
                    NOTIFICATION_ID,
                    notification
                )
            }

            if (!registered) {

                val stepSensor =
                    sensorManager.getDefaultSensor(
                        Sensor.TYPE_STEP_COUNTER
                    )

                if (stepSensor == null) {
                    Log.e("WalkNMore", "Step sensor unavailable")
                    stopSelf()
                    return START_NOT_STICKY
                }

                registered = sensorManager.registerListener(
                    this,
                    stepSensor,
                    SensorManager.SENSOR_DELAY_NORMAL
                )

                if (!registered) {
                    stopSelf()
                    return START_NOT_STICKY
                }
            }

            isTracking = true

            handler.removeCallbacks(notificationUpdater)
            handler.postDelayed(notificationUpdater, 3000L)

            Log.d("WalkNMore", "Step tracking service started")

            return START_STICKY

        } catch (e: Exception) {

            Log.e("WalkNMore", "Failed to start tracking", e)

            stopSelf()

            return START_NOT_STICKY
        }
    }

    override fun onSensorChanged(event: SensorEvent?) {

        if (
            event?.sensor?.type != Sensor.TYPE_STEP_COUNTER ||
            !prefs.getBoolean(KEY_TRACKING_ENABLED, false)
        ) {
            return
        }

        val currentValue = event.values[0].toLong()
        val previousValue = lastSensorValue

        lastSensorValue = currentValue

        if (
            previousValue == null ||
            currentValue < previousValue
        ) {
            return
        }

        val difference = currentValue - previousValue

        if (difference <= 0) {
            return
        }

        val eventTime = System.currentTimeMillis() -
                (SystemClock.elapsedRealtimeNanos() - event.timestamp) /
                1000000L

        val day = getDateKey(Date(eventTime))

        val history = JSONObject(
            prefs.getString("history", "{}") ?: "{}"
        )

        val previousSteps = history.optLong(day, 0)
        val updatedSteps = previousSteps + difference

        history.put(day, updatedSteps)

        val totalSteps =
            prefs.getLong("totalSteps", 0) + difference

        prefs.edit()
            .putString("history", history.toString())
            .putLong("totalSteps", totalSteps)
            .apply()

        Log.d(
            "WalkNMore",
            "$day: $updatedSteps steps"
        )
    }

    private fun getDateKey(date: Date = Date()): String {

        return SimpleDateFormat(
            "yyyy-MM-dd",
            Locale.US
        ).format(date)
    }

    private fun getTodaySteps(): Long {

        val history = JSONObject(
            prefs.getString("history", "{}") ?: "{}"
        )

        return history.optLong(
            getDateKey(),
            0
        )
    }

    private fun getNotificationText(): String {

        val formattedSteps = String.format(
            Locale.getDefault(),
            "%,d",
            getTodaySteps()
        )

        return "$formattedSteps steps today"
    }

    private fun createNotificationChannel() {

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {

            val channel = NotificationChannel(
                CHANNEL_ID,
                "Step tracking",
                NotificationManager.IMPORTANCE_LOW
            )

            val manager =
                getSystemService(NotificationManager::class.java)

            manager.createNotificationChannel(channel)
        }
    }

    private fun updateNotification() {

        val notificationText = getNotificationText()

        if (notificationText == lastNotificationText) {
            return
        }

        lastNotificationText = notificationText

        val manager =
            getSystemService(Context.NOTIFICATION_SERVICE)
                    as NotificationManager

        manager.notify(
            NOTIFICATION_ID,
            createNotification(notificationText)
        )
    }

    private fun createNotification(
        notificationText: String
    ): Notification {

        val openIntent = Intent(
            this,
            MainActivity::class.java
        ).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or
                    Intent.FLAG_ACTIVITY_CLEAR_TOP
        }

        val openPendingIntent = PendingIntent.getActivity(
            this,
            0,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or
                    PendingIntent.FLAG_IMMUTABLE
        )

        val stopIntent = Intent(
            this,
            StepCounterService::class.java
        ).apply {
            action = ACTION_STOP
        }

        val stopPendingIntent = PendingIntent.getService(
            this,
            1,
            stopIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or
                    PendingIntent.FLAG_IMMUTABLE
        )

        return NotificationCompat.Builder(
            this,
            CHANNEL_ID
        )
            .setContentTitle("Walk N More")
            .setContentText(notificationText)
            .setSmallIcon(android.R.drawable.ic_menu_directions)
            .setContentIntent(openPendingIntent)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setShowWhen(false)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .addAction(
                android.R.drawable.ic_menu_close_clear_cancel,
                "Stop tracking",
                stopPendingIntent
            )
            .build()
    }

    override fun onAccuracyChanged(
        sensor: Sensor?,
        accuracy: Int
    ) {}

    override fun onDestroy() {

        handler.removeCallbacks(notificationUpdater)

        if (registered) {
            sensorManager.unregisterListener(this)
        }

        registered = false
        isTracking = false
        lastSensorValue = null

        Log.d("WalkNMore", "Step tracking service stopped")

        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
