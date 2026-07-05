import { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  type ListRenderItemInfo,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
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
  // Fired when the user drags a wheel, so callers can turn off "use current time".
  onUserScroll?: () => void;
};

const ITEM_HEIGHT = 56;
const VISIBLE = 5; // odd: 2 dimmed above + center + 2 dimmed below
const PAD = Math.floor(VISIBLE / 2);

// Repeat the base list many times so the wheel feels endless; FlatList virtualizes
// the copies so only visible rows render. We start near the middle and recenter
// silently before the user can reach an edge.
const LOOP = 400;
const MIDDLE_BLOCK = Math.floor(LOOP / 2);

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
const mod = (n: number, m: number) => ((n % m) + m) % m;

const AnimatedFlatList = Animated.FlatList as unknown as typeof Animated.FlatList<number>;

type WheelProps = {
  data: number[];
  selected: number;
  onSelect: (n: number) => void;
  onUserScroll?: () => void;
};

function Wheel({ data, selected, onSelect, onUserScroll }: WheelProps) {
  const base = data.length;
  const looped = useMemo(
    () => Array.from({ length: base * LOOP }, (_, i) => data[i % base]),
    [data, base],
  );

  const initialIndex = MIDDLE_BLOCK * base + selected;
  const scrollY = useRef(new Animated.Value(initialIndex * ITEM_HEIGHT)).current;
  const ref = useRef<Animated.FlatList<number>>(null);
  const draggingRef = useRef(false);
  const offsetRef = useRef(initialIndex * ITEM_HEIGHT);
  const selectedRef = useRef(selected);
  const mountedRef = useRef(false);
  const fallbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  selectedRef.current = selected;

  // Sync external value changes (edit screen, current-time toggle) to the wheel,
  // landing on the copy nearest the current offset so it never jumps far.
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    if (draggingRef.current) return;
    const current = Math.round(offsetRef.current / ITEM_HEIGHT);
    const targetIndex = selected + base * Math.round((current - selected) / base);
    const targetOffset = targetIndex * ITEM_HEIGHT;
    if (Math.abs(targetOffset - offsetRef.current) > 1) {
      offsetRef.current = targetOffset;
      const id = setTimeout(() => {
        ref.current?.scrollToOffset({ offset: targetOffset, animated: true });
      }, 0);
      return () => clearTimeout(id);
    }
  }, [selected, base]);

  const clearFallback = () => {
    if (fallbackTimer.current) {
      clearTimeout(fallbackTimer.current);
      fallbackTimer.current = null;
    }
  };

  const settle = () => {
    draggingRef.current = false;
    const rawIndex = Math.round(offsetRef.current / ITEM_HEIGHT);
    const value = data[mod(rawIndex, base)];
    if (value !== selectedRef.current) onSelect(value);
    // Recenter silently if we drifted near either edge of the repeated list.
    if (rawIndex < base * 2 || rawIndex > base * (LOOP - 2)) {
      const recentered = MIDDLE_BLOCK * base + mod(rawIndex, base);
      offsetRef.current = recentered * ITEM_HEIGHT;
      ref.current?.scrollToOffset({ offset: recentered * ITEM_HEIGHT, animated: false });
    }
  };

  const renderItem = ({ index }: ListRenderItemInfo<number>) => {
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
      <Animated.View style={[styles.item, { opacity, transform: [{ scale }] }]}>
        <Text style={styles.itemText}>{pad2(data[mod(index, base)])}</Text>
      </Animated.View>
    );
  };

  return (
    <View style={styles.wheel}>
      <AnimatedFlatList
        ref={ref}
        data={looped}
        keyExtractor={(_, index) => String(index)}
        getItemLayout={(_, index) => ({ length: ITEM_HEIGHT, offset: ITEM_HEIGHT * index, index })}
        initialScrollIndex={initialIndex}
        renderItem={renderItem}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        bounces={false}
        scrollEventThrottle={16}
        snapToInterval={ITEM_HEIGHT}
        decelerationRate="fast"
        windowSize={5}
        maxToRenderPerBatch={VISIBLE + 2}
        initialNumToRender={VISIBLE + 2}
        contentContainerStyle={styles.listContent}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
          useNativeDriver: true,
          listener: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
            offsetRef.current = e.nativeEvent.contentOffset.y;
          },
        })}
        onScrollBeginDrag={() => {
          draggingRef.current = true;
          clearFallback();
          onUserScroll?.();
        }}
        // No-momentum release: commit shortly after the drag ends.
        onScrollEndDrag={() => {
          clearFallback();
          fallbackTimer.current = setTimeout(settle, 80);
        }}
        // Fling: momentum owns the commit; cancel the drag fallback.
        onMomentumScrollBegin={clearFallback}
        onMomentumScrollEnd={() => {
          clearFallback();
          settle();
        }}
      />
    </View>
  );
}

export function TimePicker({ label, value, onChange, error, onUserScroll }: TimePickerProps) {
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
          <Wheel
            data={hours}
            selected={h}
            onSelect={(nh) => onChange(`${pad2(nh)}:${pad2(m)}`)}
            onUserScroll={onUserScroll}
          />
          <Text style={styles.separator}>:</Text>
          <Wheel
            data={minutes}
            selected={m}
            onSelect={(nm) => onChange(`${pad2(h)}:${pad2(nm)}`)}
            onUserScroll={onUserScroll}
          />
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
  listContent: {
    paddingVertical: ITEM_HEIGHT * PAD,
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
