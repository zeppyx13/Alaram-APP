package com.anonymous.SnapWake.nativealarm

import android.util.Log
import org.json.JSONArray
import java.util.Calendar

/**
 * Mirrors the JS getNextAlarmDate(time, repeatDays) logic.
 * repeatDays uses JS Date.getDay() convention: 0=Sun, 1=Mon, ..., 6=Sat.
 * Calendar.DAY_OF_WEEK uses: 1=Sun, 2=Mon, ..., 7=Sat.
 */
object NextAlarmCalculator {
    private const val TAG = "NextAlarmCalculator"

    /**
     * Compute the next trigger epoch millis for the given time + repeatDays.
     * @param time "HH:mm" format
     * @param repeatDays JSONArray of ints (0..6, JS getDay convention)
     * @return epoch millis, or -1 if no valid trigger found
     */
    fun computeNextTrigger(time: String, repeatDays: JSONArray?): Long {
        val parts = time.split(":")
        if (parts.size != 2) {
            Log.w(TAG, "invalid time format: $time")
            return -1
        }
        val hour = parts[0].toIntOrNull() ?: return -1
        val minute = parts[1].toIntOrNull() ?: return -1

        val now = System.currentTimeMillis()
        val cal = Calendar.getInstance()

        val days = mutableListOf<Int>()
        if (repeatDays != null && repeatDays.length() > 0) {
            for (i in 0 until repeatDays.length()) {
                days.add(repeatDays.getInt(i))
            }
        }

        if (days.isEmpty()) {
            // One-shot: today or tomorrow
            cal.set(Calendar.HOUR_OF_DAY, hour)
            cal.set(Calendar.MINUTE, minute)
            cal.set(Calendar.SECOND, 0)
            cal.set(Calendar.MILLISECOND, 0)
            if (cal.timeInMillis <= now) {
                cal.add(Calendar.DAY_OF_MONTH, 1)
            }
            return cal.timeInMillis
        }

        // Repeating: find next matching day within 8 days
        for (offset in 0..7) {
            val c = Calendar.getInstance()
            c.add(Calendar.DAY_OF_MONTH, offset)
            c.set(Calendar.HOUR_OF_DAY, hour)
            c.set(Calendar.MINUTE, minute)
            c.set(Calendar.SECOND, 0)
            c.set(Calendar.MILLISECOND, 0)

            if (c.timeInMillis <= now) continue

            // Convert Calendar.DAY_OF_WEEK (1=Sun..7=Sat) to JS getDay (0=Sun..6=Sat)
            val jsDay = c.get(Calendar.DAY_OF_WEEK) - 1
            if (days.contains(jsDay)) {
                return c.timeInMillis
            }
        }

        return -1
    }
}
