package com.mrkaroll.steptracker

import android.Manifest
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.util.Log
import androidx.core.content.ContextCompat

class BootReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {

        if (intent.action != Intent.ACTION_BOOT_COMPLETED) {
            return
        }

        val prefs = context.getSharedPreferences(
            StepCounterService.PREFS_NAME,
            Context.MODE_PRIVATE
        )

        val trackingEnabled = prefs.getBoolean(
            StepCounterService.KEY_TRACKING_ENABLED,
            false
        )

        if (!trackingEnabled) {
            return
        }

        if (
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q &&
            ContextCompat.checkSelfPermission(
                context,
                Manifest.permission.ACTIVITY_RECOGNITION
            ) != PackageManager.PERMISSION_GRANTED
        ) {
            return
        }

        try {
            val serviceIntent = Intent(
                context,
                StepCounterService::class.java
            )

            ContextCompat.startForegroundService(
                context,
                serviceIntent
            )

            Log.d(
                "WalkNMore",
                "Step tracking restarted after boot"
            )

        } catch (e: Exception) {
            Log.e(
                "WalkNMore",
                "Unable to restart step tracking",
                e
            )
        }
    }
}
