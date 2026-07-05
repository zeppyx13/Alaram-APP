import { Ionicons } from '@expo/vector-icons';
import * as cocoSsd from '@tensorflow-models/coco-ssd';
import * as tf from '@tensorflow/tfjs';
import { cameraWithTensors } from '@tensorflow/tfjs-react-native';
import { Camera, CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DetectionStatusCard } from '@/components/DetectionStatusCard';
import { MathChallengeCard } from '@/components/MathChallengeCard';
import { AppButton } from '@/components/ui/AppButton';
import { useDialog } from '@/components/ui/AppDialog';
import {
  WAKE_TOKEN_EMERGENCY_DISMISS_COST,
  WAKE_TOKEN_SKIP_COST,
} from '@/constants/difficulty';
import { getObjectIcon, type IoniconName } from '@/constants/objects';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useAlarmSound } from '@/hooks/use-alarm-sound';
import { useAuth } from '@/hooks/use-auth';
import { useModel } from '@/hooks/use-model';
import { useWakeTokens } from '@/hooks/use-wake-tokens';
import { stopNativeRinging } from '@/native/native-alarm';
import { dismissAlarmLog, getCustomAlarmSounds, triggerAlarmLog } from '@/services/api';
import type { WakeResult } from '@/types/gamification';
import { normalizeDifficultyLevel, normalizeSoundKey } from '@/utils/alarm';
import { getApiErrorMessage, isInsufficientWakeTokensError } from '@/utils/api-error';
import { difficultyLabel } from '@/utils/gamification';
import { notifyIotAlarmDismissed, notifyIotAlarmRingingOnce } from '@/utils/iot-alarm-events';
import { saveLatestWakeResult } from '@/utils/storage';
import { toAbsoluteAudioUrl } from '@/utils/audio-url';
import { DETECTION_THRESHOLD, getBestPrediction, isTargetDetected } from '@/utils/detection';
import {
  generateMathQuestions,
  generateReplacementQuestion,
  type MathQuestion,
} from '@/utils/math-challenge';

const DETECTION_INTERVAL_MS = 200;
const TENSOR_RESIZE_WIDTH = 224;
const TENSOR_RESIZE_HEIGHT = 224;

const LegacyCamera = Camera as unknown as { Constants?: { Type: { front: string; back: string } } };
if (!LegacyCamera.Constants) {
  LegacyCamera.Constants = { Type: { front: 'front', back: 'back' } };
}

const TensorCamera = cameraWithTensors(CameraView as any);

export default function ScanScreen() {
  const params = useLocalSearchParams<{
    nativeAlarm?: string;
    alarmId?: string;
    logId?: string;
    targetObject?: string;
    targetName?: string;
    targetIcon?: string;
    difficultyLevel?: string;
    soundKey?: string;
    customSoundId?: string;
    customSoundUrl?: string;
  }>();

  const isNativeAlarm = params.nativeAlarm === '1';

  const targetObject = params.targetObject || 'bottle';
  const targetName = params.targetName || targetObject;
  const targetIcon = (params.targetIcon || getObjectIcon(targetObject)) as IoniconName;
  const difficultyLevel = normalizeDifficultyLevel(params.difficultyLevel);
  const soundKey = normalizeSoundKey(params.soundKey);
  const customSoundId = params.customSoundId || '';
  const paramCustomSoundUrl = params.customSoundUrl || '';

  const [permission, requestPermission] = useCameraPermissions();
  const { model, loading: modelLoading, error: modelError } = useModel();
  const { playAlarm, stopAlarm } = useAlarmSound();
  const { user } = useAuth();
  const { spendSkip, spendEmergencyDismiss } = useWakeTokens();
  const { alert, confirm } = useDialog();
  const isPro = Boolean(user?.isPro);

  const isMountedRef = useRef(false);
  const isProcessingRef = useRef(false);
  const isDismissedRef = useRef(false);
  const objectMatchedRef = useRef(false);
  const hasCreatedNativeLog = useRef(false);
  const nativeLogIdRef = useRef<number | null>(null);
  const lastDetectionAtRef = useRef(0);
  const modelRef = useRef<cocoSsd.ObjectDetection | null>(null);
  // Approx ring-start so we can compute a fallback wake duration if the backend
  // does not return one.
  const ringStartRef = useRef(Date.now());

  const [status, setStatus] = useState('Memuat model deteksi...');
  const [matched, setMatched] = useState(false);
  const [scanStage, setScanStage] = useState<'scanning' | 'math' | 'success'>('scanning');
  const [questions, setQuestions] = useState<MathQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [customSoundUrl, setCustomSoundUrl] = useState(paramCustomSoundUrl);
  const [skipping, setSkipping] = useState(false);

  // Refs the realtime loop reads (state closures are stale inside the loop).
  const scanStageRef = useRef(scanStage);
  useEffect(() => {
    scanStageRef.current = scanStage;
  }, [scanStage]);

  // Keep a ref copy so the stream loop always reads the latest model.
  useEffect(() => {
    modelRef.current = model;
  }, [model]);

  // If we only got a customSoundId (no resolved URL), fetch it once. Failure is
  // fine — playback falls back to the preset soundKey.
  useEffect(() => {
    if (customSoundUrl || !customSoundId) return;
    let active = true;
    getCustomAlarmSounds()
      .then((sounds) => {
        const match = sounds.find((s) => s.id === customSoundId);
        const url = toAbsoluteAudioUrl(match?.fileUrl);
        if (active && url) setCustomSoundUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [customSoundId, customSoundUrl]);

  // Play the alarm sound using JS player if NOT native.
  // If native, the NativeAlarmRingingService handles audio; we don't start JS audio
  // so we avoid double audio, and we don't stop native audio until fully dismissed.
  useEffect(() => {
    if (!isNativeAlarm) {
      playAlarm({ soundKey, customSoundUrl: customSoundUrl || null });
    }
    return () => {
      if (!isNativeAlarm) stopAlarm();
    };
  }, [playAlarm, stopAlarm, soundKey, customSoundUrl, isNativeAlarm]);

  // Native path opens scan without a logId — create one once, idempotently.
  useEffect(() => {
    if (!isNativeAlarm || params.logId || hasCreatedNativeLog.current) return;
    const alarmId = params.alarmId ? Number(params.alarmId) : NaN;
    if (!Number.isFinite(alarmId)) return;
    hasCreatedNativeLog.current = true;
    triggerAlarmLog(alarmId)
      .then((log) => {
        if (log?.id != null) nativeLogIdRef.current = Number(log.id);
      })
      .catch((err) => console.warn('native triggerAlarmLog failed', err));
  }, [isNativeAlarm, params.logId, params.alarmId]);

  // Ring the physical IoT device once this scan/ringing session starts. The helper
  // dedupes per alarm and is a no-op unless the user enabled an IoT device.
  useEffect(() => {
    if (!params.alarmId) return;
    notifyIotAlarmRingingOnce(params.alarmId).catch(() => {});
  }, [params.alarmId]);

  // Mount/unmount guards so detection loops never outlive the screen.
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      isDismissedRef.current = true;
      // Note: we do NOT stopNativeRinging() on unmount.
      // If the user backs out without completing the challenge, native sound continues.
      if (!isNativeAlarm) stopAlarm();
    };
  }, [stopAlarm, isNativeAlarm]);

  // Final dismissal: only after object match (L1) or all math answered (L2/3).
  const completeAlarmDismiss = useCallback(async () => {
    if (isDismissedRef.current) return;
    isDismissedRef.current = true;
    setScanStage('success');
    setStatus('Alarm dimatikan.');
    stopAlarm();
    
    // Crucial: Stop the native ringing ONLY when the alarm is successfully dismissed.
    stopNativeRinging();

    // Tell the backend to stop the physical IoT device too. Fire-and-forget — the
    // wake result must show even if this fails.
    if (params.alarmId) notifyIotAlarmDismissed(params.alarmId).catch(() => {});

    const logId = params.logId ? Number(params.logId) : nativeLogIdRef.current;
    let gamification: WakeResult | null = null;
    if (logId) {
      try {
        const dismissed = await dismissAlarmLog(logId, 'scan');
        gamification = dismissed.gamification;
      } catch (err) {
        // User already succeeded — don't trap them on a network error.
        console.warn('dismissAlarmLog failed', err);
      }
    }

    // Prefer the backend gamification result; otherwise build a minimal one so
    // the Wake Result screen still has something to show.
    const fallbackDuration = Math.max(0, Math.round((Date.now() - ringStartRef.current) / 1000));
    const result: WakeResult = gamification ?? {
      alarmId: params.alarmId ?? '',
      alarmLabel: 'Alarm',
      targetObject,
      targetName,
      difficultyLevel,
      method: difficultyLevel > 1 ? 'scan_math' : 'scan',
      wakeDurationSeconds: fallbackDuration,
      xpEarned: 0,
      totalXpAfter: 0,
      levelBefore: 1,
      levelAfter: 1,
      levelUp: false,
      currentStreak: 0,
      bestStreak: 0,
      completedAt: new Date().toISOString(),
    };
    // Route param difficulty is authoritative (it's the alarm's own difficulty),
    // so override even when the backend omitted/defaulted it. Mode must not fall
    // back to Normal for a Focus/Hardcore alarm.
    result.difficultyLevel = difficultyLevel;
    result.difficultyLabel = result.difficultyLabel || difficultyLabel(difficultyLevel);
    // Fill missing context fields the backend may omit.
    result.targetObject = result.targetObject || targetObject;
    result.targetName = result.targetName || targetName;
    // If backend gave no usable duration, use the locally measured one.
    if (!result.wakeDurationSeconds || result.wakeDurationSeconds <= 0) {
      result.wakeDurationSeconds = fallbackDuration;
    }
    await saveLatestWakeResult(result).catch(() => {});

    setTimeout(() => router.replace('/wake-result'), 700);
  }, [params.logId, params.alarmId, stopAlarm, targetObject, targetName, difficultyLevel]);

  // Object detected: L1 dismisses immediately; L2/3 start the math challenge
  // (alarm keeps ringing — do NOT stop sound or dismiss here).
  const handleObjectMatched = useCallback(async () => {
    if (objectMatchedRef.current || isDismissedRef.current) return;
    objectMatchedRef.current = true;
    setMatched(true);

    if (difficultyLevel === 1) {
      await completeAlarmDismiss();
      return;
    }

    setQuestions(generateMathQuestions(difficultyLevel));
    setCurrentQuestionIndex(0);
    setScanStage('math');
    setStatus('Objek terdeteksi. Selesaikan tantangan matematika.');
  }, [difficultyLevel, completeAlarmDismiss]);

  const handleCorrectAnswer = useCallback(() => {
    setCurrentQuestionIndex((idx) => {
      if (idx + 1 >= questions.length) {
        completeAlarmDismiss();
        return idx;
      }
      return idx + 1;
    });
  }, [questions.length, completeAlarmDismiss]);

  const rerollCurrentQuestion = useCallback(() => {
    setQuestions((prev) => {
      const next = [...prev];
      next[currentQuestionIndex] = generateReplacementQuestion(difficultyLevel);
      return next;
    });
  }, [currentQuestionIndex, difficultyLevel]);

  // Pro: skip is free (reroll locally, log in background). Free: costs Wake Tokens.
  const handleSkipQuestion = useCallback(async () => {
    if (skipping) return;
    const alarmId = params.alarmId;

    if (isPro) {
      rerollCurrentQuestion();
      if (alarmId) {
        spendSkip({ alarmId, difficultyLevel, questionIndex: currentQuestionIndex }).catch(() => {});
      }
      return;
    }

    if (!alarmId) return;
    setSkipping(true);
    try {
      await spendSkip({ alarmId, difficultyLevel, questionIndex: currentQuestionIndex });
      rerollCurrentQuestion();
    } catch (err) {
      if (isInsufficientWakeTokensError(err)) {
        const buy = await confirm({
          title: 'Not enough Wake Tokens',
          message: `You need ${WAKE_TOKEN_SKIP_COST} Wake Tokens to skip this question.`,
          confirmText: 'Buy Wake Tokens',
          cancelText: 'Continue Challenge',
        });
        if (buy) router.push('/wake-tokens');
      } else {
        await alert({ title: 'Gagal', message: getApiErrorMessage(err, 'Gagal skip soal.') });
      }
    } finally {
      setSkipping(false);
    }
  }, [skipping, isPro, params.alarmId, difficultyLevel, currentQuestionIndex, rerollCurrentQuestion, spendSkip, confirm, alert]);

  // Emergency Dismiss: stop the alarm without finishing the challenge.
  const completeEmergencyDismiss = useCallback(async () => {
    if (isDismissedRef.current) return;
    isDismissedRef.current = true;
    setScanStage('success');
    setStatus('Alarm dimatikan (Emergency Dismiss).');
    stopAlarm();
    stopNativeRinging();
    if (params.alarmId) notifyIotAlarmDismissed(params.alarmId).catch(() => {});

    const fallbackDuration = Math.max(0, Math.round((Date.now() - ringStartRef.current) / 1000));
    const result: WakeResult = {
      alarmId: params.alarmId ?? '',
      alarmLabel: 'Alarm',
      targetObject,
      targetName,
      difficultyLevel,
      difficultyLabel: difficultyLabel(difficultyLevel),
      method: 'emergency_dismiss',
      wakeDurationSeconds: fallbackDuration,
      xpEarned: 0,
      totalXpAfter: 0,
      levelBefore: 1,
      levelAfter: 1,
      levelUp: false,
      currentStreak: 0,
      bestStreak: 0,
      completedAt: new Date().toISOString(),
    };
    await saveLatestWakeResult(result).catch(() => {});
    setTimeout(() => router.replace('/wake-result'), 700);
  }, [params.alarmId, stopAlarm, targetObject, targetName, difficultyLevel]);

  const handleEmergencyDismiss = useCallback(async () => {
    if (isDismissedRef.current) return;
    const alarmId = params.alarmId;

    const ok = await confirm(
      isPro
        ? {
            title: 'Emergency Dismiss',
            message:
              'This will stop the alarm without completing the challenge.\nIncluded with Pro.',
            confirmText: 'Dismiss Alarm',
            cancelText: 'Cancel',
            destructive: true,
          }
        : {
            title: 'Emergency Dismiss',
            message: `This will stop the alarm without completing the challenge.\nCost: ${WAKE_TOKEN_EMERGENCY_DISMISS_COST} Wake Tokens.`,
            confirmText: `Use ${WAKE_TOKEN_EMERGENCY_DISMISS_COST} Wake Tokens`,
            cancelText: 'Cancel',
            destructive: true,
          },
    );
    if (!ok) return;

    // No alarm id (edge case): just stop locally.
    if (!alarmId) {
      await completeEmergencyDismiss();
      return;
    }

    try {
      await spendEmergencyDismiss({ alarmId, method: 'emergency_dismiss' });
      await completeEmergencyDismiss();
    } catch (err) {
      // Pro is entitled — never trap them on a backend hiccup.
      if (isPro) {
        await completeEmergencyDismiss();
        return;
      }
      if (isInsufficientWakeTokensError(err)) {
        const buy = await confirm({
          title: 'Not enough Wake Tokens',
          message: `You need ${WAKE_TOKEN_EMERGENCY_DISMISS_COST} Wake Tokens for Emergency Dismiss.`,
          confirmText: 'Buy Wake Tokens',
          cancelText: 'Continue Challenge',
        });
        if (buy) router.push('/wake-tokens');
      } else {
        await alert({
          title: 'Gagal',
          message: getApiErrorMessage(err, 'This alarm could not be dismissed.'),
        });
      }
    }
  }, [params.alarmId, isPro, confirm, alert, spendEmergencyDismiss, completeEmergencyDismiss]);

  // Realtime tensor stream. Each frame arrives as a Tensor3D we must dispose.
  const handleCameraStream = useCallback(
    (images: IterableIterator<tf.Tensor3D>) => {
      const loop = async () => {
        // Stop once dismissed or once the object matched (math stage owns the rest).
        if (!isMountedRef.current || isDismissedRef.current || objectMatchedRef.current) return;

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
          scanStageRef.current !== 'scanning' ||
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
            await handleObjectMatched();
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
    [targetObject, handleObjectMatched],
  );

  const emergencyLabel = isPro
    ? 'Emergency Dismiss • Pro'
    : `Emergency Dismiss • ${WAKE_TOKEN_EMERGENCY_DISMISS_COST} Wake Tokens`;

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

      {scanStage === 'math' ? (
        <KeyboardAvoidingView
          style={styles.mathOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <SafeAreaView style={styles.mathInner}>
            <MathChallengeCard
              difficultyLevel={difficultyLevel}
              questions={questions}
              currentIndex={currentQuestionIndex}
              isPro={isPro}
              skipping={skipping}
              onCorrectAnswer={handleCorrectAnswer}
              onSkipQuestion={handleSkipQuestion}
            />
            <Text style={styles.mathHint}>Alarm tetap berbunyi sampai semua soal benar.</Text>
            <View style={styles.emergencyWrap}>
              <AppButton title={emergencyLabel} variant="danger" onPress={handleEmergencyDismiss} />
            </View>
          </SafeAreaView>
        </KeyboardAvoidingView>
      ) : (
        <SafeAreaView style={styles.overlay} pointerEvents="box-none">
          <View style={styles.targetCard}>
            <Text style={styles.kicker}>Scan Target</Text>
            <View style={styles.targetRow}>
              <Ionicons name={targetIcon} size={26} color={Colors.primarySoft} />
              <Text style={styles.targetLine}>{targetName}</Text>
            </View>
            <Text style={styles.targetHint}>
              Arahkan kamera ke objek ini untuk mematikan alarm.
            </Text>
          </View>

          <View style={styles.bottom}>
            {modelLoading ? (
              <DetectionStatusCard status="Memuat model deteksi..." />
            ) : (
              <DetectionStatusCard status={status} matched={matched} />
            )}
            <View style={styles.emergencyWrap}>
              <AppButton title={emergencyLabel} variant="danger" onPress={handleEmergencyDismiss} />
            </View>
          </View>
        </SafeAreaView>
      )}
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
  targetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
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
  mathOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 30,
    elevation: 30,
    backgroundColor: Colors.backgroundDeep,
    justifyContent: 'center',
  },
  mathInner: {
    paddingHorizontal: Spacing.xl,
    gap: Spacing.md,
  },
  mathHint: {
    color: Colors.textSubtle,
    fontSize: 12,
    textAlign: 'center',
  },
  emergencyWrap: {
    marginTop: Spacing.sm,
  },
});
