package com.anonymous.SnapWake.nativealarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log

/**
 * Re-arms stored native alarms after boot / package replacement.
 */
class NativeAlarmBootReceiver : BroadcastReceiver() {
    companion object {
        private const val TAG = "NativeAlarmBootReceiver"
    }

    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action
        Log.d(TAG, "onReceive action=$action")

        when (action) {
            Intent.ACTION_BOOT_COMPLETED,
            Intent.ACTION_LOCKED_BOOT_COMPLETED,
            Intent.ACTION_MY_PACKAGE_REPLACED -> {
                try {
                    NativeAlarmScheduler.rescheduleAll(context)
                    Log.d(TAG, "rescheduleAll completed")
                } catch (e: Exception) {
                    Log.e(TAG, "rescheduleAll failed", e)
                }
            }
            else -> {
                Log.d(TAG, "ignoring action=$action")
            }
        }
    }
}
