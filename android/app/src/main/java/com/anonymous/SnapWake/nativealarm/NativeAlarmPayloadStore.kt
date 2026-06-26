package com.anonymous.SnapWake.nativealarm

import android.content.Context
import android.util.Log
import org.json.JSONArray
import org.json.JSONObject

/**
 * SharedPreferences-backed store for native alarm payloads.
 * Each alarm is stored as JSON keyed by alarmId.
 */
object NativeAlarmPayloadStore {
    private const val TAG = "NativeAlarmPayloadStore"

    private fun prefs(ctx: Context) =
        ctx.getSharedPreferences(NativeAlarmConstants.PREFS_NAME, Context.MODE_PRIVATE)

    fun save(ctx: Context, payload: JSONObject) {
        val alarmId = payload.getString("alarmId")
        val ed = prefs(ctx).edit()
        ed.putString(NativeAlarmConstants.KEY_PAYLOAD_PREFIX + alarmId, payload.toString())

        // Update active IDs set
        val ids = getActiveIds(ctx).toMutableSet()
        ids.add(alarmId)
        ed.putString(NativeAlarmConstants.KEY_ALARM_IDS, JSONArray(ids.toList()).toString())
        ed.apply()
        Log.d(TAG, "save alarmId=$alarmId")
    }

    fun get(ctx: Context, alarmId: String): JSONObject? {
        val json = prefs(ctx).getString(
            NativeAlarmConstants.KEY_PAYLOAD_PREFIX + alarmId, null
        ) ?: return null
        return try {
            JSONObject(json)
        } catch (e: Exception) {
            Log.e(TAG, "get parse error alarmId=$alarmId", e)
            null
        }
    }

    fun remove(ctx: Context, alarmId: String) {
        val ed = prefs(ctx).edit()
        ed.remove(NativeAlarmConstants.KEY_PAYLOAD_PREFIX + alarmId)

        val ids = getActiveIds(ctx).toMutableSet()
        ids.remove(alarmId)
        ed.putString(NativeAlarmConstants.KEY_ALARM_IDS, JSONArray(ids.toList()).toString())
        ed.apply()
        Log.d(TAG, "remove alarmId=$alarmId")
    }

    fun getActiveIds(ctx: Context): List<String> {
        val raw = prefs(ctx).getString(NativeAlarmConstants.KEY_ALARM_IDS, null) ?: return emptyList()
        return try {
            val arr = JSONArray(raw)
            (0 until arr.length()).map { arr.getString(it) }
        } catch (e: Exception) {
            Log.e(TAG, "getActiveIds parse error", e)
            emptyList()
        }
    }

    fun getAllActive(ctx: Context): List<JSONObject> {
        return getActiveIds(ctx).mapNotNull { get(ctx, it) }
    }

    fun clearAll(ctx: Context) {
        val ed = prefs(ctx).edit()
        getActiveIds(ctx).forEach { id ->
            ed.remove(NativeAlarmConstants.KEY_PAYLOAD_PREFIX + id)
        }
        ed.remove(NativeAlarmConstants.KEY_ALARM_IDS)
        ed.apply()
        Log.d(TAG, "clearAll")
    }
}
