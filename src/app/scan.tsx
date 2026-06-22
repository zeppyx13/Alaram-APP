import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import * as tf from '@tensorflow/tfjs';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/ui/AppButton';
import { DetectionStatusCard } from '@/components/DetectionStatusCard';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useAlarmSound } from '@/hooks/use-alarm-sound';
import { useModel } from '@/hooks/use-model';
import { dismissAlarmLog } from '@/services/api';
import { getBestPrediction, isTargetDetected } from '@/utils/detection';
import { imageUriToTensor } from '@/utils/image-tensor';

const DETECTION_INTERVAL_MS = 1000;

export default function ScanScreen() {
  const params = useLocalSearchParams<{
    alarmId?: string;
    logId?: string;
    targetObject?: string;
    targetName?: string;
    targetEmoji?: string;
  }>();

  const targetObject = params.targetObject || 'bottle';
  const targetName = params.targetName || targetObject;
  const targetEmoji = params.targetEmoji || '🎯';

  const [permission, requestPermission] = useCameraPermissions();
  const { model, loading: modelLoading, error: modelError } = useModel();
  const { playAlarm, stopAlarm } = useAlarmSound();

  const cameraRef = useRef<CameraView>(null);
  const isProcessingRef = useRef(false);
  const dismissedRef = useRef(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [status, setStatus] = useState('Memuat model deteksi...');
  const [matched, setMatched] = useState(false);

  // Loop alarm audio while mounted.
  useEffect(() => {
    playAlarm();
    return () => stopAlarm();
  }, [playAlarm, stopAlarm]);

  const finishDismiss = useCallback(async () => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setMatched(true);
    setStatus('Objek ditemukan. Alarm dimatikan.');
    stopAlarm();

    const logId = params.logId ? Number(params.logId) : null;
    if (logId) {
      try {
        await dismissAlarmLog(logId, 'scan');
      } catch (err) {
        // User already scanned successfully — don't trap them on a network error.
        console.warn('dismissAlarmLog failed', err);
      }
    }

    setTimeout(() => router.replace('/(tabs)/home'), 900);
  }, [params.logId, stopAlarm]);

  const detectOnce = useCallback(async () => {
    if (!model || !cameraRef.current || isProcessingRef.current || dismissedRef.current) return;
    isProcessingRef.current = true;
    let tensor: tf.Tensor3D | null = null;
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.4,
        skipProcessing: true,
      });
      if (!photo?.uri || dismissedRef.current) return;

      tensor = await imageUriToTensor(photo.uri);
      const predictions = await model.detect(tensor);

      if (dismissedRef.current) return;

      if (isTargetDetected(predictions, targetObject)) {
        await finishDismiss();
        return;
      }

      const best = getBestPrediction(predictions);
      if (best) {
        setStatus(`Terdeteksi: ${best.class} (${Math.round(best.score * 100)}%)`);
      } else {
        setStatus('Objek belum cocok. Arahkan kamera ke objek target.');
      }
    } catch (err) {
      console.warn('Detection frame failed', err);
      setStatus('Frame gagal diproses. Mencoba lagi...');
    } finally {
      if (tensor) tf.dispose(tensor);
      isProcessingRef.current = false;
    }
  }, [model, targetObject, finishDismiss]);

  // Start the detection loop only when everything is ready.
  useEffect(() => {
    if (!permission?.granted || !model || !cameraReady || dismissedRef.current) return;
    setStatus('Kamera siap. Arahkan ke objek target.');
    intervalRef.current = setInterval(detectOnce, DETECTION_INTERVAL_MS);
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [permission?.granted, model, cameraReady, detectOnce]);

  // --- Permission states ---
  if (!permission) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator color={Colors.primary} size="large" />
          <Text style={styles.infoText}>Meminta izin kamera...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={styles.infoTitle}>Akses kamera dibutuhkan</Text>
          <Text style={styles.infoText}>
            Akses kamera dibutuhkan untuk mematikan alarm dengan scan objek.
          </Text>
          <View style={styles.permButton}>
            <AppButton title="Izinkan Kamera" onPress={requestPermission} />
          </View>
          {__DEV__ ? (
            <View style={styles.devButton}>
              <AppButton title="Simulate Scan Success" variant="secondary" onPress={finishDismiss} />
            </View>
          ) : null}
        </View>
      </SafeAreaView>
    );
  }

  if (modelError) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={styles.infoTitle}>Model deteksi gagal dimuat</Text>
          <Text style={styles.infoText}>Coba buka ulang halaman scan.</Text>
          {__DEV__ ? (
            <View style={styles.devButton}>
              <AppButton title="Simulate Scan Success" variant="secondary" onPress={finishDismiss} />
            </View>
          ) : null}
        </View>
      </SafeAreaView>
    );
  }

  // --- Main camera UI ---
  return (
    <View style={styles.fill}>
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing="back"
        onCameraReady={() => setCameraReady(true)}
      />

      <SafeAreaView style={styles.overlay} pointerEvents="box-none">
        <View style={styles.targetCard}>
          <Text style={styles.kicker}>Scan Target</Text>
          <Text style={styles.targetLine}>
            {targetEmoji} {targetName}
          </Text>
          <Text style={styles.targetHint}>Arahkan kamera ke objek ini untuk mematikan alarm.</Text>
        </View>

        <View style={styles.bottom}>
          {modelLoading ? (
            <DetectionStatusCard status="Memuat model deteksi..." />
          ) : (
            <DetectionStatusCard status={status} matched={matched} />
          )}
          {__DEV__ ? (
            <View style={styles.devButton}>
              <AppButton title="Simulate Scan Success" variant="secondary" onPress={finishDismiss} />
            </View>
          ) : null}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    backgroundColor: Colors.backgroundDeep,
  },
  safe: {
    flex: 1,
    backgroundColor: Colors.backgroundDeep,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    gap: Spacing.md,
  },
  infoTitle: {
    color: Colors.primarySoft,
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  infoText: {
    color: Colors.textSubtle,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  permButton: {
    alignSelf: 'stretch',
    marginTop: Spacing.lg,
  },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
  },
  targetCard: {
    marginTop: Spacing.lg,
    backgroundColor: Colors.overlay,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.accent,
    padding: Spacing.lg,
    gap: Spacing.xs,
  },
  kicker: {
    color: Colors.accent,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  targetLine: {
    color: Colors.primarySoft,
    fontSize: 24,
    fontWeight: '700',
  },
  targetHint: {
    color: Colors.textSubtle,
    fontSize: 13,
    lineHeight: 18,
  },
  bottom: {
    marginBottom: Spacing.xl,
    gap: Spacing.md,
  },
  devButton: {
    alignSelf: 'stretch',
    marginTop: Spacing.sm,
  },
});
