import { Pressable, StyleSheet, Text, View } from 'react-native';

import { STATUS_LOOK } from '@/constants/status';
import { colors, fonts, radius } from '@/constants/theme';
import type { DishStatus } from '@/features/dish-rating/types';

import { Icon } from './icon';
import { StatusBadge } from './status-badge';

/**
 * One dish in the list. German name first, French original + price below (the staff reads the French
 * one in the chat). Then one short line why it has its status, and feedback from other allergic guests.
 */
export function DishCard({
  number,
  title,
  original,
  price,
  status,
  checking,
  reason,
  guests,
  wished,
  onToggleWish,
  onPress,
}: {
  number: number;
  /** German name (or the menu name if unknown). */
  title: string;
  /** French original, empty if the title already is the menu name. */
  original?: string;
  price?: string;
  /** undefined while scanning */
  status?: DishStatus;
  /** What is being checked right now (shown while scanning). */
  checking?: string;
  /** Short line why the dish has its status. */
  reason?: string;
  /** Other allergic travellers who ate it here (demo data). */
  guests?: number | null;
  /** On the Wunschliste. Undefined = no wish button (e.g. while scanning or for risky dishes). */
  wished?: boolean;
  onToggleWish?: () => void;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]} accessibilityRole="button">
      <Text style={styles.number}>{String(number).padStart(2, '0')}</Text>
      <View style={styles.copy}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        {original || price ? (
          // Only the French name gets cut when it is long; the price always stays visible.
          <View style={styles.subRow}>
            {original ? (
              <Text style={[styles.subtitle, styles.shrink]} numberOfLines={1}>
                {original}
              </Text>
            ) : null}
            {price ? (
              <Text style={[styles.subtitle, styles.price]} numberOfLines={1}>
                {`${original ? '\u00a0· ' : ''}${price}\u00a0€`}
              </Text>
            ) : null}
          </View>
        ) : null}
        {checking ? (
          <Text style={[styles.reason, { color: colors.red }]} numberOfLines={1}>
            {checking}
          </Text>
        ) : reason && status ? (
          <Text style={[styles.reason, { color: STATUS_LOOK[status].color }]} numberOfLines={2}>
            {reason}
          </Text>
        ) : null}
        {!checking && guests ? (
          <View style={styles.guests}>
            <Icon name="people" size={13} color={colors.muted} />
            <Text style={styles.guestsText}>{guests} ähnliche Nutzer haben das hier gegessen</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.side}>
        <StatusBadge status={status} />
        {onToggleWish ? (
          <Pressable
            onPress={onToggleWish}
            hitSlop={8}
            style={[styles.wish, wished && styles.wishOn]}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: !!wished }}
            accessibilityLabel={wished ? 'Von der Wunschliste nehmen' : 'Auf die Wunschliste'}
          >
            <Icon name={wished ? 'check' : 'plus'} size={16} color={wished ? colors.paper : colors.ink} />
          </Pressable>
        ) : (
          <Icon name="chevron" size={16} color={colors.muted} />
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 76,
    borderWidth: 1,
    borderColor: colors.cardLine,
    backgroundColor: colors.paper,
    borderRadius: radius.card,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingVertical: 11,
    paddingLeft: 14,
    paddingRight: 11,
  },
  pressed: { opacity: 0.7 },
  number: { width: 22, fontFamily: fonts.display, fontSize: 12, color: colors.muted, alignSelf: 'flex-start', marginTop: 2 },
  copy: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.displayBold, fontSize: 14.5, color: colors.ink },
  subRow: { flexDirection: 'row', alignItems: 'baseline' },
  shrink: { flexShrink: 1 },
  price: { flexShrink: 0 },
  subtitle: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  reason: { fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 16, marginTop: 2 },
  guests: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 },
  guestsText: { fontFamily: fonts.bodyMedium, fontSize: 11.5, color: colors.muted },
  side: { alignItems: 'flex-end', gap: 8 },
  wish: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wishOn: { backgroundColor: colors.ink, borderColor: colors.ink },
});
