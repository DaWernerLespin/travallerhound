import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { IngredientChips } from '@/components/ingredient-chips';
import { PrimaryButton } from '@/components/primary-button';
import { RatingExplainer } from '@/components/rating-explainer';
import { StatusBadge } from '@/components/status-badge';
import { TopBar } from '@/components/top-bar';
import { colors, fonts, radius } from '@/constants/theme';
import { dishKnowledge } from '@/features/dish-db';
import { buildRatingInput } from '@/features/dish-rating/build-input';
import { dishIngredients } from '@/features/dish-rating/dish-ingredients';
import { groupFindings } from '@/features/dish-rating/group-findings';
import type { DishStatus } from '@/features/dish-rating/types';
import { guestsText, guestsWhoAte } from '@/features/community/guests';
import { RiskGroups } from '@/components/risk-groups';
import { frenchOriginal, germanTitle } from '@/features/menu-input/german-label';
import { Icon } from '@/components/icon';
import { useMenuSession, useRatings } from '@/features/menu-session/session-context';

/** What the risk box is called, depending on where the dish stands. */
const GROUPS_TITLE: Record<DishStatus, string> = {
  unsafe: 'Darum nicht geeignet',
  undefined: 'Darauf fragt Bruno nach',
  likely_safe: 'Darauf fragt Bruno nach',
  safe: 'Vom Personal geklärt',
};

export default function DishDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { items, menuId, wishlist, addToWishlist, removeFromWishlist, setFocus } = useMenuSession();
  const ratings = useRatings();
  const item = items.find((i) => i.id === id);
  const rating = item ? ratings[item.id] : undefined;

  if (!item || !rating) {
    return (
      <SafeAreaView style={styles.screen}>
        <TopBar onBack={() => router.back()} />
        <AppText style={styles.pad}>Gericht nicht gefunden.</AppText>
      </SafeAreaView>
    );
  }

  const wished = wishlist.includes(item.id);
  const stated = rating.findings.some((f) => f.level === 'contains' && f.source !== 'staff');
  const ingredients = dishIngredients(buildRatingInput(item, dishKnowledge));
  const guests = rating.status === 'unsafe' ? null : guestsWhoAte(menuId, item);
  const groups = groupFindings(rating.findings);
  const sub = [frenchOriginal(item), item.price && `${item.price}\u00a0€`].filter(Boolean).join(' · ');

  return (
    <SafeAreaView style={styles.screen}>
      <TopBar onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content}>
        {/* Badge above the title: long German compound words would otherwise break mid-word. */}
        <View style={styles.badge}>
          <StatusBadge status={rating.status} />
        </View>
        <AppText variant="display">{germanTitle(item)}</AppText>
        {sub ? <Text style={styles.german}>{sub}</Text> : null}
        {item.generic && <Text style={styles.note}>Oberbegriff auf der Karte: welches Gericht genau, weiß nur das Personal.</Text>}

        {guests ? (
          <View style={styles.guests}>
            <Icon name="people" size={20} color={colors.brand} />
            <View style={styles.flex}>
              <Text style={styles.guestsTitle}>{guestsText(guests)}</Text>
              <Text style={styles.guestsText}>Nutzer mit Erdnuss- oder Lupinenallergie, die es in diesem Restaurant nach dem Gespräch bestellt haben.</Text>
            </View>
          </View>
        ) : null}

        <Section title={GROUPS_TITLE[rating.status]}>
          {groups.length > 0 ? (
            <RiskGroups groups={groups} />
          ) : (
            <Text style={styles.body}>
              {item.generic
                ? 'Das ist ein Oberbegriff. Welches Gericht genau kommt, weiß nur das Personal.'
                : 'Keine Hinweise auf Erdnuss oder Lupine gefunden. Das Personal bestätigt es dir trotzdem.'}
            </Text>
          )}
        </Section>

        {ingredients.length > 0 && (
          <Section title="Zutaten">
            <IngredientChips entries={ingredients} />
            {ingredients.some((entry) => !entry.onMenu) && <Text style={styles.note}>* typisch, steht nicht auf der Karte</Text>}
          </Section>
        )}

        <View style={styles.explainer}>
          <RatingExplainer />
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {stated ? (
          <>
            <Text style={styles.warning}>Dieses Gericht enthält einen deiner Auslöser. Wähle bitte ein anderes.</Text>
            <PrimaryButton label="Zurück zur Karte" icon="arrow" variant="outline" onPress={() => router.back()} />
          </>
        ) : rating.status === 'safe' ? (
          <PrimaryButton label="Zur Bestellliste" icon="list" onPress={() => router.push('/bestellung')} />
        ) : (
          <>
            <PrimaryButton
              label="Personal fragen"
              icon="chevron"
              onPress={() => {
                addToWishlist(item.id);
                setFocus(item.id);
                router.push('/gespraech');
              }}
            />
            <PrimaryButton
              label={wished ? 'Von der Wunschliste nehmen' : 'Auf die Wunschliste'}
              icon={wished ? 'close' : 'plus'}
              variant="outline"
              onPress={() => (wished ? removeFromWishlist(item.id) : addToWishlist(item.id))}
            />
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  pad: { padding: 24 },
  content: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 24 },
  badge: { marginBottom: 8 },
  german: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.muted, marginTop: 6 },
  flex: { flex: 1 },
  guests: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', marginTop: 12, padding: 14, borderRadius: radius.card, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.cardLine },
  guestsTitle: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.ink },
  guestsText: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 18, color: colors.muted, marginTop: 2 },

  section: { marginTop: 22, paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.line, gap: 8 },
  sectionTitle: { fontFamily: fonts.display, fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', color: colors.coral },
  body: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: colors.ink },
  note: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: colors.muted },
  explainer: { marginTop: 18 },
  footer: { paddingHorizontal: 24, paddingBottom: 16, paddingTop: 8, gap: 10 },
  warning: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.red, textAlign: 'center' },
});
