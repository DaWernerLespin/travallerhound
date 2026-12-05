import { StyleSheet, Text, View } from 'react-native';

import { STATUS_LOOK } from '@/constants/status';
import { colors, fonts, radius } from '@/constants/theme';
import type { DishStatus } from '@/features/dish-rating/types';

import { CollapsibleGroup } from './collapsible-group';

const ROWS: { status: DishStatus; text: string }[] = [
  { status: 'unsafe', text: 'Erdnuss oder Lupine steht auf der Karte, steckt sicher im Gericht, oder das Personal kann es nicht ausschließen.' },
  { status: 'undefined', text: 'Eine Zutat kann in Frankreich Erdnuss oder Lupine verstecken, oder ich kenne das Gericht nicht. Das Personal kann es klären.' },
  {
    status: 'likely_safe',
    text: 'Bekanntes Gericht ohne typische Risiken, oder ähnliche Nutzer mit deinen Allergien haben es hier schon gegessen. Das Personal muss es nur noch bestätigen.',
  },
  { status: 'safe', text: 'Das Personal hat Erdnuss, Lupine und jeden Kontakt damit ausgeschlossen.' },
];

/**
 * Explanation of how Bruno rates a dish, incl. the France-specific hidden risks.
 * Collapsible by default; `bare` shows only the box (the analysis opens it from its header link).
 */
export function RatingExplainer({ bare = false }: { bare?: boolean }) {
  const box = (
    <View style={styles.box}>
        <Text style={styles.text}>
          Ich prüfe den Namen des Gerichts, die Zutaten auf der Karte und die typischen Zutaten aus meiner Datenbank. Unter
          jedem Gericht steht kurz, warum.
        </Text>
        {ROWS.map((row) => (
          <View key={row.status} style={styles.row}>
            <View style={[styles.dot, { backgroundColor: STATUS_LOOK[row.status].color }]} />
            <Text style={styles.text}>
              <Text style={styles.bold}>{STATUS_LOOK[row.status].short}: </Text>
              {row.text}
            </Text>
          </View>
        ))}
        <Text style={styles.france}>
          Typisch Frankreich: Frittiertes, Dressings und Mayonnaise oft mit Erdnussöl, Brot, Teig und Gebäck teils mit
          Lupinenmehl. Darauf achte ich besonders.
        </Text>
    </View>
  );
  return bare ? box : <CollapsibleGroup title="Wie bewerte ich?">{box}</CollapsibleGroup>;
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.paper, borderRadius: radius.card, borderWidth: 1, borderColor: colors.cardLine, padding: 14, gap: 8 },
  row: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 6 },
  text: { flex: 1, fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.ink },
  bold: { fontFamily: fonts.bodyBold },
  france: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19, color: colors.orangeText },
});
