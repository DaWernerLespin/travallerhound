import { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { colors, fonts } from '@/constants/theme';

import { Icon } from './icon';

const STEP = 160;

/**
 * Section tabs like a delivery app. Where more tabs are hidden, the row fades out and a small arrow button
 * scrolls on; both disappear once that end is reached. The active tab is kept in view.
 */
export function SectionTabs({
  sections,
  label,
  active,
  onSelect,
  background = colors.cream,
}: {
  sections: string[];
  /** Text shown on a tab (e.g. the German section name). */
  label: (section: string) => string;
  active: string | null;
  onSelect: (section: string) => void;
  /** Colour the edges fade into. */
  background?: string;
}) {
  const ref = useRef<ScrollViewInstance>(null);
  const tabX = useRef(new Map<string, number>());
  const [x, setX] = useState(0);
  const [width, setWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);

  useEffect(() => {
    if (!active) return;
    const tab = tabX.current.get(active);
    if (tab !== undefined) ref.current?.scrollTo({ x: Math.max(0, tab - 16), animated: true });
  }, [active]);

  const moreLeft = x > 4;
  const moreRight = contentWidth - width - x > 4;
  const scrollBy = (delta: number) => ref.current?.scrollTo({ x: Math.max(0, x + delta), animated: true });

  return (
    <View onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
      <ScrollView
        ref={ref}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabs}
        onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => setX(e.nativeEvent.contentOffset.x)}
        onContentSizeChange={(w) => setContentWidth(w)}
        scrollEventThrottle={32}
      >
        {sections.map((section) => {
          const on = section === active;
          return (
            <Pressable
              key={section}
              onLayout={(e) => tabX.current.set(section, e.nativeEvent.layout.x)}
              onPress={() => onSelect(section)}
              style={[styles.tab, on && styles.tabOn]}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
            >
              <Text style={[styles.tabText, on && styles.tabTextOn]}>{label(section)}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {moreLeft && <Edge side="left" background={background} onPress={() => scrollBy(-STEP)} />}
      {moreRight && <Edge side="right" background={background} onPress={() => scrollBy(STEP)} />}
    </View>
  );
}

/** Fade + round arrow at one end of the row. */
function Edge({ side, background, onPress }: { side: 'left' | 'right'; background: string; onPress: () => void }) {
  const left = side === 'left';
  return (
    <View pointerEvents="box-none" style={[styles.edge, left ? styles.edgeLeft : styles.edgeRight]}>
      <Svg width={56} height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <LinearGradient id={`fade-${side}`} x1={left ? '1' : '0'} y1="0" x2={left ? '0' : '1'} y2="0">
            <Stop offset="0" stopColor={background} stopOpacity="0" />
            <Stop offset="0.55" stopColor={background} stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#fade-${side})`} />
      </Svg>
      <Pressable
        onPress={onPress}
        hitSlop={6}
        style={[styles.arrow, left && styles.arrowLeft]}
        accessibilityRole="button"
        accessibilityLabel={left ? 'Vorherige Bereiche' : 'Weitere Bereiche'}
      >
        <Icon name="chevron" size={16} color={colors.ink} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { gap: 4, paddingRight: 8 },
  tab: { borderRadius: 18, paddingVertical: 8, paddingHorizontal: 14 },
  tabOn: { backgroundColor: colors.ink },
  tabText: { fontFamily: fonts.bodyBold, fontSize: 13.5, color: colors.ink },
  tabTextOn: { color: colors.paper },
  edge: { position: 'absolute', top: 0, bottom: 0, width: 56, justifyContent: 'center' },
  edgeLeft: { left: 0, alignItems: 'flex-start' },
  edgeRight: { right: 0, alignItems: 'flex-end' },
  arrow: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  arrowLeft: { transform: [{ rotate: '180deg' }] },
});
