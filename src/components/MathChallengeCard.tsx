import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { AppButton } from '@/components/ui/AppButton';
import { WAKE_TOKEN_SKIP_COST, difficultyDisplayLabel } from '@/constants/difficulty';
import { Colors, Radius, Spacing } from '@/constants/theme';
import type { DifficultyLevel } from '@/types/alarm';
import type { MathQuestion } from '@/utils/math-challenge';

type Props = {
  difficultyLevel: DifficultyLevel;
  questions: MathQuestion[];
  currentIndex: number;
  isPro: boolean;
  skipping?: boolean;
  onCorrectAnswer: () => void;
  onSkipQuestion: () => void;
};

export function MathChallengeCard({
  difficultyLevel,
  questions,
  currentIndex,
  isPro,
  skipping,
  onCorrectAnswer,
  onSkipQuestion,
}: Props) {
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const question = questions[currentIndex];
  const total = questions.length;
  const levelLabel = difficultyDisplayLabel(difficultyLevel);
  const skipLabel = isPro ? 'Skip • Pro' : `Skip • ${WAKE_TOKEN_SKIP_COST} Wake Tokens`;

  if (!question) return null;

  const normalizeInputAnswer = (raw: string) => {
    const value = Number(raw.trim().replace(',', '.'));
    return Number.isFinite(value) ? Math.round(value * 100) / 100 : Number.NaN;
  };

  const isAnswerCorrect = (inputValue: number, correctAnswer: number) => {
    return Math.abs(inputValue - correctAnswer) < 0.005;
  };

  const submit = () => {
    const value = normalizeInputAnswer(input);
    if (input.trim() === '' || Number.isNaN(value)) {
      setError('Masukkan jawaban berupa angka.');
      return;
    }
    if (isAnswerCorrect(value, question.answer)) {
      setInput('');
      setError(null);
      onCorrectAnswer();
    } else {
      setError('Jawaban belum tepat, coba lagi.');
    }
  };

  const skip = () => {
    setInput('');
    setError(null);
    onSkipQuestion();
  };

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Text style={styles.title}>Math Challenge</Text>
        <Text style={styles.progress}>
          {levelLabel} · {currentIndex + 1}/{total}
        </Text>
      </View>

      <Text style={styles.prompt}>{question.prompt}</Text>

      <TextInput
        style={styles.input}
        value={input}
        onChangeText={(t) => {
          setInput(t);
          if (error) setError(null);
        }}
        placeholder="Jawaban"
        placeholderTextColor={Colors.textSubtle}
        keyboardType="decimal-pad"
        selectionColor={Colors.primary}
        onSubmitEditing={submit}
        autoFocus
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <AppButton title="Jawab" onPress={submit} />

      <View style={styles.skip}>
        <AppButton
          title={skipping ? 'Memproses...' : skipLabel}
          variant="secondary"
          onPress={skip}
          disabled={skipping}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.accent,
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    color: Colors.primarySoft,
    fontSize: 16,
    fontWeight: '700',
  },
  progress: {
    color: Colors.accent,
    fontSize: 13,
    fontWeight: '700',
  },
  prompt: {
    color: Colors.text,
    fontSize: 40,
    fontWeight: '800',
    textAlign: 'center',
    paddingVertical: Spacing.md,
  },
  input: {
    backgroundColor: Colors.surfaceSoft,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    color: Colors.text,
    fontSize: 20,
    textAlign: 'center',
  },
  error: {
    color: Colors.danger,
    fontSize: 13,
    textAlign: 'center',
  },
  skip: {
    marginTop: Spacing.xs,
  },
});
