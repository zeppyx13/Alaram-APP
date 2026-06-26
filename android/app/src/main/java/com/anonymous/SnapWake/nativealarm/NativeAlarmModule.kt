package com.anonymous.SnapWake.nativealarm

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.util.Log
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.ReadableType
import com.facebook.react.bridge.WritableNativeMap
import org.json.JSONArray
import org.json.JSONObject

/**
 * React Native bridge module for native alarm scheduling.
 */
class NativeAlarmModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    companion object {
        private const val TAG = "NativeAlarmModule"
    }

    override fun getName(): String = "NativeAlarmModule"

    @ReactMethod
    fun isAvailable(promise: Promise) {
        Log.d(TAG, "isAvailable called")
        promise.resolve(true)
    }

    @ReactMethod
    fun canScheduleExactAlarms(promise: Promise) {
        try {
            val can = NativeAlarmScheduler.canScheduleExactAlarms(reactContext)
            Log.d(TAG, "canScheduleExactAlarms=$can")
            promise.resolve(can)
        } catch (e: Exception) {
            Log.e(TAG, "canScheduleExactAlarms error", e)
            promise.reject("ERR", e.message, e)
        }
    }

    @ReactMethod
    fun openExactAlarmSettings(promise: Promise) {
        try {
            Log.d(TAG, "openExactAlarmSettings")
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val intent = Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM).apply {
                    data = Uri.parse("package:${reactContext.packageName}")
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                reactContext.startActivity(intent)
            } else {
                val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                    data = Uri.parse("package:${reactContext.packageName}")
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                reactContext.startActivity(intent)
            }
            promise.resolve(null)
        } catch (e: Exception) {
            Log.e(TAG, "openExactAlarmSettings error", e)
            promise.reject("ERR", e.message, e)
        }
    }

    @ReactMethod
    fun canUseFullScreenIntent(promise: Promise) {
        try {
            val can = if (Build.VERSION.SDK_INT >= 34) {
                val nm = reactContext.getSystemService(android.app.NotificationManager::class.java)
                nm.canUseFullScreenIntent()
            } else {
                true
            }
            Log.d(TAG, "canUseFullScreenIntent=$can")
            promise.resolve(can)
        } catch (e: Exception) {
            Log.d(TAG, "canUseFullScreenIntent: error, returning true")
            promise.resolve(true)
        }
    }

    @ReactMethod
    fun openFullScreenIntentSettings(promise: Promise) {
        try {
            Log.d(TAG, "openFullScreenIntentSettings")
            val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                data = Uri.parse("package:${reactContext.packageName}")
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            reactContext.startActivity(intent)
            promise.resolve(null)
        } catch (e: Exception) {
            Log.e(TAG, "openFullScreenIntentSettings error", e)
            promise.reject("ERR", e.message, e)
        }
    }

    @ReactMethod
    fun scheduleAlarm(payload: ReadableMap, promise: Promise) {
        try {
            Log.d(TAG, "scheduleAlarm called")
            val json = readableMapToJson(payload)
            Log.d(TAG, "scheduleAlarm payload alarmId=${json.optString("alarmId")} nextTriggerAt=${json.optLong("nextTriggerAt")}")

            val triggerAt = NativeAlarmScheduler.schedule(reactContext, json)
            if (triggerAt > 0) {
                val result = WritableNativeMap()
                result.putBoolean("scheduled", true)
                result.putDouble("nextTriggerAt", triggerAt.toDouble())
                Log.d(TAG, "scheduleAlarm SUCCESS alarmId=${json.optString("alarmId")} triggerAt=$triggerAt")
                promise.resolve(result)
            } else {
                Log.w(TAG, "scheduleAlarm FAILED alarmId=${json.optString("alarmId")} triggerAt=$triggerAt")
                promise.reject("SCHEDULE_FAILED", "Native alarm schedule returned triggerAt=$triggerAt")
            }
        } catch (e: Exception) {
            Log.e(TAG, "scheduleAlarm exception", e)
            promise.reject("ERR", e.message, e)
        }
    }

    @ReactMethod
    fun cancelAlarm(alarmId: String, promise: Promise) {
        try {
            Log.d(TAG, "cancelAlarm alarmId=$alarmId")
            NativeAlarmScheduler.cancel(reactContext, alarmId)
            promise.resolve(null)
        } catch (e: Exception) {
            Log.e(TAG, "cancelAlarm error", e)
            promise.reject("ERR", e.message, e)
        }
    }

    @ReactMethod
    fun cancelAllAlarms(promise: Promise) {
        try {
            Log.d(TAG, "cancelAllAlarms")
            NativeAlarmScheduler.cancelAll(reactContext)
            promise.resolve(null)
        } catch (e: Exception) {
            Log.e(TAG, "cancelAllAlarms error", e)
            promise.reject("ERR", e.message, e)
        }
    }

    @ReactMethod
    fun stopRinging(promise: Promise) {
        try {
            Log.d(TAG, "stopRinging")
            NativeAlarmRingingService.stopIfRunning()
            promise.resolve(null)
        } catch (e: Exception) {
            Log.e(TAG, "stopRinging error", e)
            promise.reject("ERR", e.message, e)
        }
    }



    /**
     * Convert ReadableMap to JSONObject.
     */
    private fun readableMapToJson(map: ReadableMap): JSONObject {
        val json = JSONObject()
        val iter = map.keySetIterator()
        while (iter.hasNextKey()) {
            val key = iter.nextKey()
            when (map.getType(key)) {
                ReadableType.Null -> json.put(key, JSONObject.NULL)
                ReadableType.Boolean -> json.put(key, map.getBoolean(key))
                ReadableType.Number -> json.put(key, map.getDouble(key))
                ReadableType.String -> json.put(key, map.getString(key))
                ReadableType.Map -> {
                    val subMap = map.getMap(key)
                    if (subMap != null) json.put(key, readableMapToJson(subMap))
                }
                ReadableType.Array -> {
                    val arr = map.getArray(key)
                    if (arr != null) json.put(key, readableArrayToJson(arr))
                }
            }
        }
        return json
    }

    private fun readableArrayToJson(arr: ReadableArray): JSONArray {
        val jsonArr = JSONArray()
        for (i in 0 until arr.size()) {
            when (arr.getType(i)) {
                ReadableType.Null -> jsonArr.put(JSONObject.NULL)
                ReadableType.Boolean -> jsonArr.put(arr.getBoolean(i))
                ReadableType.Number -> jsonArr.put(arr.getDouble(i))
                ReadableType.String -> jsonArr.put(arr.getString(i))
                ReadableType.Map -> {
                    val m = arr.getMap(i)
                    if (m != null) jsonArr.put(readableMapToJson(m))
                }
                ReadableType.Array -> {
                    val a = arr.getArray(i)
                    if (a != null) jsonArr.put(readableArrayToJson(a))
                }
            }
        }
        return jsonArr
    }
}
