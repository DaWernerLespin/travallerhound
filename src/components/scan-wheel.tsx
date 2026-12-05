import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { STATUS_LOOK } from '@/constants/status';
import { colors, fonts, radius } from '@/constants/theme';
import type { DishStatus } from '@/features/dish-rating/types';

import { StatusBadge } from './status-badge';

export type WheelEntry = {
  id: string;
  /** German name. */
  title: string;
  /** French original, may be empty. */
  original?: string;
  /** Set once the dish is checked. */
  status?: DishStatus;
  /** What is being checked right now (current dish only). */
  checking?: string;
};

const ROW = 58;
const VISIBLE = 5;
const COUNTED: DishStatus[] = ['unsafe', 'undefined', 'likely_safe'];

/**
 * The dish check as a wheel like the iOS time picker: the dish being checked sits in the middle,
 * the ones before and after get smaller and fade out. Turns by itself, can't be scrolled.
 */
export function ScanWheel({ entries }: { entries: WheelEntry[] }) {
  const firstOpen = entries.findIndex((entry) => !entry.status);
  const current = firstOpen === -1 ? entries.length - 1 : firstOpen;
  const [offset] = useState(() => new Animated.Value(current));

  useEffect(() => {
    const animation = Animated.timing(offset, { toValue: current, duration: 110, easing: Easing.out(Easing.quad), useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [current, offset]);

  const center = Math.floor(VISIBLE / 2);
  const translateY = offset.interpolate({ inputRange: [0, 1], outputRange: [center * ROW, (center - 1) * ROW] });
  const counts = COUNTED.map((status) => ({ status, count: entries.filter((entry) => entry.status === status).length }));

  return (
    <View style={styles.box}>
      <Text style={styles.intro}>
        Ich prüfe jedes Gericht einzeln auf Erdnuss und Lupine, auch auf versteckte Zutaten. Jedes Gericht startet rot.
      </Text>
      <Text style={styles.count}>
        Gericht {Math.min(current + 1, entries.length)} von {entries.length}
      </Text>

      <View style={styles.window} accessibilityLabel={`Prüfe ${entries[current]?.title ?? ''}`}>
        <View style={styles.band} />
        <Animated.View style={{ transform: [{ translateY }] }}>
          {entries.map((entry, index) => {
            const distance = Math.abs(index - current);
            if (distance > center + 1) return <View key={entry.id} style={styles.row} />;
            const look = distance === 0 ? styles.near0 : distance === 1 ? styles.near1 : styles.near2;
            return (
              <View key={entry.id} style={[styles.row, look]}>
                <View style={styles.flex}>
                  <Text style={[styles.title, distance === 0 && styles.titleOn]} numberOfLines={1}>
                    {entry.title}
                  </Text>
                  {distance === 0 && (
                    <Text style={[styles.sub, entry.checking ? styles.checking : null]} numberOfLines={1}>
                      {entry.checking ?? entry.original}
                    </Text>
                  )}
                </View>
                {index <= current && <StatusBadge status={entry.status} />}
              </View>
            );
          })}
        </Animated.View>
      </View>

      <View style={styles.counters}>
        {counts.map(({ status, count }) => (
          <View key={status} style={[styles.counter, { backgroundColor: STATUS_LOOK[status].background, borderColor: STATUS_LOOK[status].border ?? STATUS_LOOK[status].background }]}>
            <Text style={[styles.counterText, { color: STATUS_LOOK[status].foreground }]}>
              {count} {STATUS_LOOK[status].short}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 10, paddingTop: 6 },
  flex: { flex: 1 },
  intro: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.ink, textAlign: 'center', paddingHorizontal: 8 },
  count: { fontFamily: fonts.display, fontSize: 11, letterSpacing: 1.4, textTransform: 'uppercase', color: colors.muted, textAlign: 'center' },
  window: { height: ROW * VISIBLE, overflow: 'hidden', justifyContent: 'flex-start' },
  band: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: ROW * Math.floor(VISIBLE / 2),
    height: ROW,
    borderRadius: radius.card,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.line,
  },
  row: { height: ROW, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 },
  near0: { opacity: 1 },
  near1: { opacity: 0.5, transform: [{ scale: 0.92 }] },
  near2: { opacity: 0.2, transform: [{ scale: 0.84 }] },
  title: { fontFamily: fonts.bodyBold, fontSize: 14.5, color: colors.ink },
  titleOn: { fontFamily: fonts.displayBold, fontSize: 16.5 },
  sub: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginTop: 2 },
  checking: { color: colors.red, fontFamily: fonts.bodyMedium },
  counters: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: 4 },
  counter: { borderRadius: 14, borderWidth: 1.5, paddingVertical: 5, paddingHorizontal: 10 },
  counterText: { fontFamily: fonts.bodyBold, fontSize: 12 },
});
