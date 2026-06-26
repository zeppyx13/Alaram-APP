package com.anonymous.SnapWake.nativealarm

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import androidx.core.content.ContextCompat
import org.json.JSONArray
import org.json.JSONObject

/**
 * Receives the alarm from AlarmManager at the scheduled time.
 * Picks a random target, starts the ringing service, and reschedules repeats.
 */
class NativeAlarmReceiver : BroadcastReceiver() {
    companion object {
        private const val TAG = "NativeAlarmReceiver"
    }

    override fun onReceive(context: Context, intent: Intent) {
        val alarmId = intent.getStringExtra(NativeAlarmConstants.EXTRA_ALARM_ID)
        Log.d(TAG, "onReceive alarmId=$alarmId")

        if (alarmId == null) {
            Log.w(TAG, "onReceive: no alarmId in intent, ignoring")
            return
        }

        val payload = NativeAlarmPayloadStore.get(context, alarmId)
        if (payload == null) {
            Log.w(TAG, "onReceive: no payload found for alarmId=$alarmId, ignoring")
            return
        }

        try {
            // Pick random target from candidates
            val candidates = payload.optJSONArray("targetCandidates")
            val selectedTarget = pickRandomTarget(candidates, payload.optJSONObject("fallbackTarget"))

            Log.d(TAG, "onReceive alarmId=$alarmId selectedTarget=${selectedTarget?.optString("cocoLabel", "unknown")}")

            // Start ringing service
            val serviceIntent = Intent(context, NativeAlarmRingingService::class.java).apply {
                putExtra(NativeAlarmConstants.EXTRA_ALARM_ID, alarmId)
                putExtra("label", payload.optString("label", "Alarm"))
                putExtra("targetObject", selectedTarget?.optString("cocoLabel", "bottle") ?: "bottle")
                putExtra("targetName", selectedTarget?.optString("nameId", "Botol Minum") ?: "Botol Minum")
                putExtra("targetIcon", selectedTarget?.optString("icon", "") ?: "")
                putExtra("difficultyLevel", payload.optInt("difficultyLevel", 1))
                putExtra("soundKey", payload.optString("soundKey", "default"))
                putExtra("customSoundId", payload.optString("customSoundId", ""))
                putExtra("customSoundUrl", payload.optString("customSoundUrl", ""))
            }

            ContextCompat.startForegroundService(context, serviceIntent)
            Log.d(TAG, "onReceive: started NativeAlarmRingingService alarmId=$alarmId")

            // Handle repeat / one-shot
            val repeatDays = payload.optJSONArray("repeatDays")
            if (repeatDays != null && repeatDays.length() > 0) {
                // Repeating alarm: reschedule for next occurrence
                val time = payload.getString("time")
                val nextTrigger = NextAlarmCalculator.computeNextTrigger(time, repeatDays)
                if (nextTrigger > 0) {
                    payload.put("nextTriggerAt", nextTrigger)
                    NativeAlarmScheduler.schedule(context, payload)
                    Log.d(TAG, "onReceive: rescheduled repeat alarmId=$alarmId nextTrigger=$nextTrigger")
                } else {
                    Log.w(TAG, "onReceive: no future repeat trigger for alarmId=$alarmId")
                }
            } else {
                // One-shot: remove from store
                NativeAlarmPayloadStore.remove(context, alarmId)
                Log.d(TAG, "onReceive: one-shot alarm removed alarmId=$alarmId")
            }
        } catch (e: Exception) {
            Log.e(TAG, "onReceive exception alarmId=$alarmId", e)
        }
    }

    private fun pickRandomTarget(candidates: JSONArray?, fallback: JSONObject?): JSONObject? {
        if (candidates != null && candidates.length() > 0) {
            val idx = (0 until candidates.length()).random()
            return candidates.getJSONObject(idx)
        }
        if (fallback != null) return fallback
        // Hard-coded last resort
        return JSONObject().apply {
            put("cocoLabel", "bottle")
            put("nameId", "Botol Minum")
            put("icon", "water-outline")
        }
    }
}
