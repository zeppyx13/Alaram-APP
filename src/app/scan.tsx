import * as cocoSsd from '@tensorflow-models/coco-ssd';
import * as tf from '@tensorflow/tfjs';
import { cameraWithTensors } from '@tensorflow/tfjs-react-native';
import { Camera, CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DetectionStatusCard } from '@/components/DetectionStatusCard';
import { AppButton } from '@/components/ui/AppButton';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useAlarmSound } from '@/hooks/use-alarm-sound';
import { useModel } from '@/hooks/use-model';
import { dismissAlarmLog } from '@/services/api';
import { DETECTION_THRESHOLD, getBestPrediction, isTargetDetected } from '@/utils/detection';

// Throttle COCO-SSD so it doesn't run on every camera frame.
const DETECTION_INTERVAL_MS = 200;
const TENSOR_RESIZE_WIDTH = 224;
const TENSOR_RESIZE_HEIGHT = 224;

// tfjs-react-native's preview renderer reads the legacy `Camera.Constants.Type.front`
// API, which expo-camera 56 removed (it crashes with "Cannot read property 'Type' of
// undefined"). Polyfill it so the GL preview path works; we pass `facing="back"`, so
// the wrapped view has no `props.type` and resolves to a back-facing (non-flipped) frame.
const LegacyCamera = Camera as unknown as { Constants?: { Type: { front: string; back: string } } };
if (!LegacyCamera.Constants) {
  LegacyCamera.Constants = { Type: { front: 'front', back: 'back' } };
}

// cameraWithTensors wraps the camera component and streams frames as tensors
// directly from GL — no takePictureAsync, no file write, no white shutter flash.
const TensorCamera = cameraWithTensors(CameraView as any);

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

  const isMountedRef = useRef(false);
  const isProcessingRef = useRef(false);
  const isDismissedRef = useRef(false);
  const lastDetectionAtRef = useRef(0);
  const modelRef = useRef<cocoSsd.ObjectDetection | null>(null);

  const [status, setStatus] = useState('Memuat model deteksi...');
  const [matched, setMatched] = useState(false);

  // Keep a ref copy so the stream loop always reads the latest model.
  useEffect(() => {
    modelRef.current = model;
  }, [model]);

  // Loop alarm audio while the scan screen is mounted; stop on unmount.
  useEffect(() => {
    playAlarm();
    return () => stopAlarm();
  }, [playAlarm, stopAlarm]);

  // Mount/unmount guards so detection loops never outlive the screen.
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      isDismissedRef.current = true;
      stopAlarm();
    };
  }, [stopAlarm]);

  const handleScanSuccess = useCallback(async () => {
    isDismissedRef.current = true;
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

  // Realtime tensor stream. Each frame arrives as a Tensor3D we must dispose.
  const handleCameraStream = useCallback(
    (images: IterableIterator<tf.Tensor3D>) => {
      const loop = async () => {
        if (!isMountedRef.current || isDismissedRef.current) return;

        const imageTensor = images.next().value;
        if (!imageTensor) {
          requestAnimationFrame(loop);
          return;
        }

        const activeModel = modelRef.current;
        const now = Date.now();
        const shouldSkip =
          !activeModel ||
          isProcessingRef.current ||
          now - lastDetectionAtRef.current < DETECTION_INTERVAL_MS;

        if (shouldSkip) {
          tf.dispose(imageTensor);
          requestAnimationFrame(loop);
          return;
        }

        isProcessingRef.current = true;
        lastDetectionAtRef.current = now;

        try {
          const predictions = await activeModel.detect(imageTensor);

          if (isTargetDetected(predictions, targetObject, DETECTION_THRESHOLD)) {
            isDismissedRef.current = true;
            await handleScanSuccess();
            return;
          }

          const best = getBestPrediction(predictions);
          if (best) {
            setStatus(`Terdeteksi: ${best.class} (${Math.round(best.score * 100)}%)`);
          } else {
            setStatus('Objek belum cocok. Arahkan kamera ke objek target.');
          }
        } catch (err) {
          console.warn('Realtime detection error', err);
        } finally {
          tf.dispose(imageTensor);
          isProcessingRef.current = false;
        }

        requestAnimationFrame(loop);
      };

      loop();
    },
    [targetObject, handleScanSuccess],
  );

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
              <AppButton
                title="Simulate Scan Success"
                variant="secondary"
                onPress={() => handleScanSuccess()}
              />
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
              <AppButton
                title="Simulate Scan Success"
                variant="secondary"
                onPress={() => handleScanSuccess()}
              />
            </View>
          ) : null}
        </View>
      </SafeAreaView>
    );
  }

  // --- Main camera UI ---
  return (
    <View style={styles.fill}>
      {model ? (
        <TensorCamera
          style={StyleSheet.absoluteFill}
          facing="back"
          cameraTextureWidth={1080}
          cameraTextureHeight={1920}
          resizeWidth={TENSOR_RESIZE_WIDTH}
          resizeHeight={TENSOR_RESIZE_HEIGHT}
          resizeDepth={3}
          autorender={true}
          useCustomShadersToResize={false}
          onReady={handleCameraStream}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.center]}>
          <ActivityIndicator color={Colors.primary} size="large" />
          <Text style={styles.infoText}>Memuat model deteksi...</Text>
        </View>
      )}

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
              <AppButton
                title="Simulate Scan Success"
                variant="secondary"
                onPress={() => handleScanSuccess()}
              />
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
    // cameraWithTensors renders its GLView at zIndex 10; stay above it so the
    // target card + detection status aren't covered by the camera surface.
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
    elevation: 20,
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
