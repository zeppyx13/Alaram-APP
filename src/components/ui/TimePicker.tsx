import { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';

type TimePickerProps = {
  label: string;
  value: string; // HH:MM
  onChange: (time: string) => void;
  error?: string;
};

const ITEM_HEIGHT = 56;
const VISIBLE = 5; // odd: 2 dimmed above + center + 2 dimmed below
const PAD = Math.floor(VISIBLE / 2);

function parse(value: string): { h: number; m: number } {
  const match = /^(\d{1,2}):(\d{1,2})$/.exec(value);
  if (!match) return { h: 7, m: 0 };
  return { h: clamp(Number(match[1]), 23), m: clamp(Number(match[2]), 59) };
}

function clamp(n: number, max: number): number {
  if (Number.isNaN(n) || n < 0) return 0;
  return n > max ? max : n;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

type WheelProps = {
  data: number[];
  selected: number;
  onSelect: (n: number) => void;
};

function Wheel({ data, selected, onSelect }: WheelProps) {
  const scrollY = useRef(new Animated.Value(selected * ITEM_HEIGHT)).current;
  const ref = useRef<ScrollView>(null);
  const draggingRef = useRef(false);
  const offsetRef = useRef(selected * ITEM_HEIGHT);
  const fallbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync external value changes (e.g. edit screen) only when the user isn't scrolling.
  useEffect(() => {
    if (draggingRef.current) return;
    const id = setTimeout(() => {
      ref.current?.scrollTo({ y: selected * ITEM_HEIGHT, animated: false });
    }, 0);
    return () => clearTimeout(id);
  }, [selected]);

  const commit = () => {
    draggingRef.current = false;
    const index = clamp(Math.round(offsetRef.current / ITEM_HEIGHT), data.length - 1);
    if (data[index] !== selected) onSelect(data[index]);
  };

  const clearFallback = () => {
    if (fallbackTimer.current) {
      clearTimeout(fallbackTimer.current);
      fallbackTimer.current = null;
    }
  };

  return (
    <View style={styles.wheel}>
      <Animated.ScrollView
        ref={ref}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        bounces={false}
        scrollEventThrottle={16}
        snapToInterval={ITEM_HEIGHT}
        decelerationRate="fast"
        contentOffset={{ x: 0, y: selected * ITEM_HEIGHT }}
        contentContainerStyle={{ paddingVertical: ITEM_HEIGHT * PAD }}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
          useNativeDriver: true,
          listener: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
            offsetRef.current = e.nativeEvent.contentOffset.y;
          },
        })}
        onScrollBeginDrag={() => {
          draggingRef.current = true;
          clearFallback();
        }}
        // No-momentum release: commit shortly after the drag ends.
        onScrollEndDrag={() => {
          clearFallback();
          fallbackTimer.current = setTimeout(commit, 80);
        }}
        // Fling: momentum owns the commit; cancel the drag fallback.
        onMomentumScrollBegin={clearFallback}
        onMomentumScrollEnd={() => {
          clearFallback();
          commit();
        }}>
        {data.map((item, index) => {
          const inputRange = [
            (index - 2) * ITEM_HEIGHT,
            (index - 1) * ITEM_HEIGHT,
            index * ITEM_HEIGHT,
            (index + 1) * ITEM_HEIGHT,
            (index + 2) * ITEM_HEIGHT,
          ];
          const opacity = scrollY.interpolate({
            inputRange,
            outputRange: [0.2, 0.45, 1, 0.45, 0.2],
            extrapolate: 'clamp',
          });
          const scale = scrollY.interpolate({
            inputRange,
            outputRange: [0.7, 0.85, 1, 0.85, 0.7],
            extrapolate: 'clamp',
          });
          return (
            <Animated.View
              key={item}
              style={[styles.item, { opacity, transform: [{ scale }] }]}>
              <Text style={styles.itemText}>{pad2(item)}</Text>
            </Animated.View>
          );
        })}
      </Animated.ScrollView>
    </View>
  );
}

export function TimePicker({ label, value, onChange, error }: TimePickerProps) {
  const { h, m } = parse(value);
  const hours = useMemo(() => Array.from({ length: 24 }, (_, i) => i), []);
  const minutes = useMemo(() => Array.from({ length: 60 }, (_, i) => i), []);

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>

      <View style={[styles.picker, error ? styles.pickerError : null]}>
        {/* Center selection band */}
        <View style={styles.centerBand} pointerEvents="none" />

        <View style={styles.columns}>
          <Wheel data={hours} selected={h} onSelect={(nh) => onChange(`${pad2(nh)}:${pad2(m)}`)} />
          <Text style={styles.separator}>:</Text>
          <Wheel data={minutes} selected={m} onSelect={(nm) => onChange(`${pad2(h)}:${pad2(nm)}`)} />
        </View>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: Spacing.sm,
  },
  label: {
    color: Colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  picker: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    height: ITEM_HEIGHT * VISIBLE,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  pickerError: {
    borderColor: Colors.danger,
  },
  centerBand: {
    position: 'absolute',
    left: Spacing.lg,
    right: Spacing.lg,
    height: ITEM_HEIGHT,
    top: ITEM_HEIGHT * PAD,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceSoft,
  },
  columns: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xl,
  },
  wheel: {
    width: 88,
    height: ITEM_HEIGHT * VISIBLE,
  },
  item: {
    height: ITEM_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemText: {
    color: Colors.primarySoft,
    fontSize: 38,
    fontWeight: '700',
    letterSpacing: 1,
  },
  separator: {
    color: Colors.primarySoft,
    fontSize: 38,
    fontWeight: '700',
    marginBottom: 4,
  },
  error: {
    color: Colors.danger,
    fontSize: 13,
  },
});
