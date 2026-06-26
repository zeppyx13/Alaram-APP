package com.anonymous.SnapWake.nativealarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.net.Uri
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import android.util.Log
import androidx.core.app.NotificationCompat

/**
 * Foreground service that rings immediately when the alarm fires.
 * Posts a full-screen intent notification to open the scan screen.
 */
class NativeAlarmRingingService : Service() {
    companion object {
        private const val TAG = "NativeAlarmRingingService"
        private const val NOTIF_ID = 70001
        private var instance: NativeAlarmRingingService? = null

        fun stopIfRunning() {
            instance?.stopSelfAndCleanup()
        }
    }

    private var mediaPlayer: MediaPlayer? = null
    private var wakeLock: PowerManager.WakeLock? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        instance = this
        Log.d(TAG, "service created")
        createNotificationChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        Log.d(TAG, "service started")

        val alarmId = intent?.getStringExtra(NativeAlarmConstants.EXTRA_ALARM_ID) ?: "unknown"
        val label = intent?.getStringExtra("label") ?: "Alarm"
        val targetObject = intent?.getStringExtra("targetObject") ?: "bottle"
        val targetName = intent?.getStringExtra("targetName") ?: "Botol Minum"
        val targetIcon = intent?.getStringExtra("targetIcon") ?: ""
        val difficultyLevel = intent?.getIntExtra("difficultyLevel", 1) ?: 1
        val soundKey = intent?.getStringExtra("soundKey") ?: "default"
        val customSoundId = intent?.getStringExtra("customSoundId") ?: ""
        val customSoundUrl = intent?.getStringExtra("customSoundUrl") ?: ""

        Log.d(TAG, "service started alarmId=$alarmId label=$label target=$targetObject")

        // Build deep link to scan screen
        val deepLink = buildDeepLink(
            alarmId, label, targetObject, targetName, targetIcon,
            difficultyLevel, soundKey, customSoundId, customSoundUrl
        )

        // Build full-screen intent
        val fullScreenIntent = Intent(Intent.ACTION_VIEW, Uri.parse(deepLink)).apply {
            setPackage(packageName)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        }
        val fullScreenPi = PendingIntent.getActivity(
            this, NOTIF_ID, fullScreenIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        Log.d(TAG, "scanDeepLink=$deepLink")
        Log.d(TAG, "fullScreenIntent attached")
        
        val nm = getSystemService(NotificationManager::class.java)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            val canUseFullScreenIntent = nm.canUseFullScreenIntent()
            Log.d(TAG, "canUseFullScreenIntent=$canUseFullScreenIntent")
            if (!canUseFullScreenIntent) {
                Log.e(TAG, "full-screen intent permission denied")
            }
        }

        Log.d(TAG, "posting foreground notification with channel=native_alarm_ringing_v2")

        // Build the notification
        val notification = NotificationCompat.Builder(this, "native_alarm_ringing_v2")
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle("SnapWake")
            .setContentText("Alarm \"$label\" berbunyi! Scan objek untuk mematikan.")
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setAutoCancel(false)
            .setFullScreenIntent(fullScreenPi, true)
            .setContentIntent(fullScreenPi)
            .build()

        startForeground(NOTIF_ID, notification)
        Log.d(TAG, "foreground notification posted")

        android.os.Handler(android.os.Looper.getMainLooper()).postDelayed({
            try {
                val intent = Intent(Intent.ACTION_VIEW, Uri.parse(deepLink)).apply {
                    setPackage(packageName)
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
                }
                startActivity(intent)
                Log.d(TAG, "direct activity launch attempted")
            } catch (e: Exception) {
                Log.e(TAG, "direct activity launch failed", e)
            }
        }, 400)

        // Acquire wake lock briefly
        acquireWakeLock()

        // Start alarm sound
        startAlarmSound(soundKey, customSoundUrl)

        return START_NOT_STICKY
    }

    private fun buildDeepLink(
        alarmId: String, label: String, targetObject: String, targetName: String,
        targetIcon: String, difficultyLevel: Int, soundKey: String,
        customSoundId: String, customSoundUrl: String
    ): String {
        val params = mutableListOf<String>()
        params.add("nativeAlarm=1")
        params.add("alarmId=${Uri.encode(alarmId)}")
        params.add("label=${Uri.encode(label)}")
        params.add("targetObject=${Uri.encode(targetObject)}")
        params.add("targetName=${Uri.encode(targetName)}")
        params.add("targetIcon=${Uri.encode(targetIcon)}")
        params.add("difficultyLevel=$difficultyLevel")
        params.add("soundKey=${Uri.encode(soundKey)}")
        if (customSoundId.isNotEmpty()) params.add("customSoundId=${Uri.encode(customSoundId)}")
        if (customSoundUrl.isNotEmpty()) params.add("customSoundUrl=${Uri.encode(customSoundUrl)}")
        return "${NativeAlarmConstants.DEEP_LINK_SCHEME}://${NativeAlarmConstants.DEEP_LINK_HOST}?${params.joinToString("&")}"
    }

    private fun startAlarmSound(soundKey: String, customSoundUrl: String) {
        try {
            mediaPlayer?.release()
            mediaPlayer = MediaPlayer().apply {
                setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_ALARM)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build()
                )
                
                var dataSourceSet = false
                var isRemote = false
                
                if (customSoundUrl.isNotEmpty()) {
                    Log.d(TAG, "requested customSoundUrl=$customSoundUrl")
                    try {
                        setDataSource(this@NativeAlarmRingingService, Uri.parse(customSoundUrl))
                        dataSourceSet = true
                        isRemote = true
                        Log.d(TAG, "playing custom sound url=$customSoundUrl")
                    } catch (e: Exception) {
                        Log.e(TAG, "failed to set custom sound source", e)
                    }
                }
                
                if (!dataSourceSet && soundKey.isNotEmpty()) {
                    Log.d(TAG, "requested soundKey=$soundKey")
                    val resName = if (soundKey == "default") "native_alarm_default" else "native_alarm_$soundKey"
                    Log.d(TAG, "resolved preset resourceName=$resName")
                    val resId = resources.getIdentifier(resName, "raw", packageName)
                    Log.d(TAG, "resolved resourceId=$resId")
                    
                    if (resId != 0) {
                        val uri = Uri.parse("android.resource://$packageName/$resId")
                        setDataSource(this@NativeAlarmRingingService, uri)
                        dataSourceSet = true
                        Log.d(TAG, "playing preset soundKey=$soundKey")
                    } else if (soundKey != "default") {
                        Log.d(TAG, "fallback to default because preset resource missing")
                        val defaultResId = resources.getIdentifier("native_alarm_default", "raw", packageName)
                        if (defaultResId != 0) {
                            val uri = Uri.parse("android.resource://$packageName/$defaultResId")
                            setDataSource(this@NativeAlarmRingingService, uri)
                            dataSourceSet = true
                        }
                    }
                }
                
                if (!dataSourceSet) {
                    Log.d(TAG, "fallback to default because reason=no valid source")
                    val defaultUri = android.provider.Settings.System.DEFAULT_ALARM_ALERT_URI
                    setDataSource(this@NativeAlarmRingingService, defaultUri)
                }

                isLooping = true
                if (isRemote) {
                    prepareAsync()
                    setOnPreparedListener { 
                        it.start()
                        Log.d(TAG, "alarm sound started (async)")
                    }
                    setOnErrorListener { _, _, _ ->
                        Log.e(TAG, "async prepare failed, falling back to default")
                        startDefaultAlarmSound()
                        true
                    }
                } else {
                    prepare()
                    start()
                    Log.d(TAG, "alarm sound started")
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "startAlarmSound exception", e)
            startDefaultAlarmSound()
        }
    }

    private fun startDefaultAlarmSound() {
        try {
            mediaPlayer?.release()
            mediaPlayer = MediaPlayer().apply {
                val defaultUri = android.provider.Settings.System.DEFAULT_ALARM_ALERT_URI
                setDataSource(this@NativeAlarmRingingService, defaultUri)
                setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_ALARM)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build()
                )
                isLooping = true
                prepare()
                start()
            }
            Log.d(TAG, "system fallback sound started")
        } catch (e2: Exception) {
            Log.e(TAG, "fallback sound also failed", e2)
        }
    }

    private fun acquireWakeLock() {
        try {
            val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
            wakeLock = pm.newWakeLock(
                PowerManager.PARTIAL_WAKE_LOCK,
                "SnapWake:NativeAlarmWakeLock"
            ).apply {
                acquire(60 * 1000L) // 1 minute max
            }
            Log.d(TAG, "wake lock acquired")
        } catch (e: Exception) {
            Log.e(TAG, "acquireWakeLock exception", e)
        }
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                "native_alarm_ringing_v2",
                "Native Alarm Ringing",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Full-screen alarm ringing alerts"
                lockscreenVisibility = Notification.VISIBILITY_PUBLIC
                enableVibration(true)
                try {
                    setBypassDnd(true)
                } catch (e: Exception) {
                    Log.e(TAG, "Failed to set bypass DND", e)
                }
                vibrationPattern = longArrayOf(0, 250, 250, 250, 250, 250)
            }
            val nm = getSystemService(NotificationManager::class.java)
            nm.createNotificationChannel(channel)
            Log.d(TAG, "notification channel created")
        }
    }

    fun stopSelfAndCleanup() {
        Log.d(TAG, "stopSelfAndCleanup")
        try {
            mediaPlayer?.stop()
            mediaPlayer?.release()
            mediaPlayer = null
        } catch (e: Exception) {
            Log.e(TAG, "stopSelfAndCleanup mediaPlayer exception", e)
        }
        try {
            wakeLock?.let { if (it.isHeld) it.release() }
            wakeLock = null
        } catch (e: Exception) {
            Log.e(TAG, "stopSelfAndCleanup wakeLock exception", e)
        }
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    override fun onDestroy() {
        Log.d(TAG, "service destroyed")
        try {
            mediaPlayer?.stop()
            mediaPlayer?.release()
            mediaPlayer = null
        } catch (_: Exception) {}
        try {
            wakeLock?.let { if (it.isHeld) it.release() }
            wakeLock = null
        } catch (_: Exception) {}
        instance = null
        super.onDestroy()
    }
}
