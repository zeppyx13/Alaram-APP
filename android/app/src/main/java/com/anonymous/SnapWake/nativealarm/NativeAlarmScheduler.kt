package com.anonymous.SnapWake.nativealarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import android.util.Log
import org.json.JSONObject
import kotlin.math.abs

/**
 * Schedules / cancels alarms using AlarmManager.setAlarmClock().
 */
object NativeAlarmScheduler {
    private const val TAG = "NativeAlarmScheduler"

    private fun requestCode(alarmId: String): Int {
        return abs(alarmId.hashCode()) % Int.MAX_VALUE
    }

    private fun alarmManager(ctx: Context): AlarmManager {
        return ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    }

    private fun buildReceiverIntent(ctx: Context, alarmId: String): PendingIntent {
        val intent = Intent(ctx, NativeAlarmReceiver::class.java).apply {
            putExtra(NativeAlarmConstants.EXTRA_ALARM_ID, alarmId)
        }
        return PendingIntent.getBroadcast(
            ctx,
            requestCode(alarmId),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }

    /**
     * Check if the app can schedule exact alarms.
     */
    fun canScheduleExactAlarms(ctx: Context): Boolean {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val am = alarmManager(ctx)
            val can = am.canScheduleExactAlarms()
            Log.d(TAG, "canScheduleExactAlarms=$can (API ${Build.VERSION.SDK_INT})")
            return can
        }
        // Below Android 12, exact alarms are always allowed
        return true
    }

    /**
     * Schedule a native alarm using setAlarmClock().
     * @return the trigger time in millis, or -1 on failure
     */
    fun schedule(ctx: Context, payload: JSONObject): Long {
        val alarmId = payload.getString("alarmId")
        val triggerAt = payload.getLong("nextTriggerAt")
        val now = System.currentTimeMillis()

        Log.d(TAG, "schedule alarmId=$alarmId triggerAt=$triggerAt now=$now diff=${(triggerAt - now) / 1000}s")

        if (triggerAt <= now) {
            Log.w(TAG, "schedule skipped: triggerAt is in the past alarmId=$alarmId")
            return -1
        }

        if (!canScheduleExactAlarms(ctx)) {
            Log.w(TAG, "schedule failed: canScheduleExactAlarms=false alarmId=$alarmId")
            return -1
        }

        try {
            // Save payload for receiver to read
            NativeAlarmPayloadStore.save(ctx, payload)

            val pi = buildReceiverIntent(ctx, alarmId)

            // Build show intent for AlarmClockInfo (opens the app when user taps the alarm icon)
            val showIntent = PendingIntent.getActivity(
                ctx,
                requestCode(alarmId) + 1,
                ctx.packageManager.getLaunchIntentForPackage(ctx.packageName) ?: Intent(),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            val alarmClockInfo = AlarmManager.AlarmClockInfo(triggerAt, showIntent)
            alarmManager(ctx).setAlarmClock(alarmClockInfo, pi)

            Log.d(TAG, "setAlarmClock SUCCESS alarmId=$alarmId triggerAt=$triggerAt")
            return triggerAt
        } catch (e: Exception) {
            Log.e(TAG, "schedule exception alarmId=$alarmId", e)
            // Clean up saved payload on failure
            NativeAlarmPayloadStore.remove(ctx, alarmId)
            return -1
        }
    }

    fun cancel(ctx: Context, alarmId: String) {
        try {
            val pi = buildReceiverIntent(ctx, alarmId)
            alarmManager(ctx).cancel(pi)
            pi.cancel()
            NativeAlarmPayloadStore.remove(ctx, alarmId)
            Log.d(TAG, "cancel SUCCESS alarmId=$alarmId")
        } catch (e: Exception) {
            Log.e(TAG, "cancel exception alarmId=$alarmId", e)
        }
    }

    fun cancelAll(ctx: Context) {
        val ids = NativeAlarmPayloadStore.getActiveIds(ctx)
        Log.d(TAG, "cancelAll count=${ids.size}")
        ids.forEach { cancel(ctx, it) }
    }

    /**
     * Re-schedules all stored active alarms. Used after boot / package replace.
     */
    fun rescheduleAll(ctx: Context) {
        val payloads = NativeAlarmPayloadStore.getAllActive(ctx)
        Log.d(TAG, "rescheduleAll count=${payloads.size}")
        for (payload in payloads) {
            try {
                val alarmId = payload.getString("alarmId")
                val time = payload.getString("time")
                val repeatDays = payload.optJSONArray("repeatDays")
                val nextTrigger = NextAlarmCalculator.computeNextTrigger(time, repeatDays)
                if (nextTrigger > 0) {
                    payload.put("nextTriggerAt", nextTrigger)
                    schedule(ctx, payload)
                } else {
                    Log.w(TAG, "rescheduleAll: no future trigger for alarmId=$alarmId, removing")
                    NativeAlarmPayloadStore.remove(ctx, alarmId)
                }
            } catch (e: Exception) {
                Log.e(TAG, "rescheduleAll exception", e)
            }
        }
    }
}
