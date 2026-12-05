import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius } from '@/constants/theme';
import type { RiskGroup } from '@/features/dish-rating/group-findings';

const LEVEL_COLOR: Record<RiskGroup['level'], string> = {
  contains: colors.statusRed,
  unknown: colors.statusYellowText,
  hidden: colors.statusYellowText,
  none: colors.statusGreen,
};

/** One row per allergen (or contact): which ingredients, and the explanation once. */
export function RiskGroups({ groups }: { groups: RiskGroup[] }) {
  return (
    <View style={styles.card}>
      {groups.map((group, index) => (
        <View key={group.key} style={[styles.row, index > 0 && styles.rowBorder]}>
          <Text style={[styles.title, { color: LEVEL_COLOR[group.level] }]}>{group.title}</Text>
          <View style={styles.body}>
            {group.items.length > 0 && <Text style={styles.items}>{group.items.join(', ')}</Text>}
            {group.notes.map((note) => (
              <Text key={note} style={styles.note}>
                {note}
              </Text>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.paper, borderRadius: radius.card, borderWidth: 1, borderColor: colors.cardLine, paddingHorizontal: 16 },
  row: { flexDirection: 'row', gap: 12, paddingVertical: 13 },
  rowBorder: { borderTopWidth: 1, borderTopColor: colors.line },
  title: { width: 64, fontFamily: fonts.bodyBold, fontSize: 14, lineHeight: 20 },
  body: { flex: 1, gap: 3 },
  items: { fontFamily: fonts.bodyBold, fontSize: 14.5, lineHeight: 20, color: colors.ink },
  note: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.muted },
});
