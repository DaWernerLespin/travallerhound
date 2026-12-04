import { router } from 'expo-router';
import { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AllergenIcon, type Allergen } from '@/components/allergen-icon';
import { Icon } from '@/components/icon';
import { Logo } from '@/components/logo';
import { Onboarding } from '@/components/onboarding';
import { PrimaryButton } from '@/components/primary-button';
import { colors, fonts } from '@/constants/theme';
import { DISHES } from '@/features/dish-db/data/dishes';
import { INGREDIENTS } from '@/features/dish-db/data/ingredients';

/** Part of each allergy: even traces and contact in the kitchen count (not a separate profile item). */
const ALLERGIES: { allergen: Allergen; label: string; traces: boolean }[] = [
  { allergen: 'peanut', label: 'Erdnussallergie', traces: true },
  { allergen: 'lupin', label: 'Lupinenallergie', traces: true },
];

const HOW_IT_WORKS = 'So funktioniert TravAllerHound';

// Trust signals. The certification is a concept for the course prototype: a real release would be certified first.
/** Every name the app recognises for an ingredient (main name + alternative names). */
const INGREDIENT_TERMS = INGREDIENTS.reduce((sum, ingredient) => sum + 1 + ingredient.aliases.length, 0);
const roundDown = (count: number) => Math.floor(count / 100) * 100;

const TRUST = [
  { icon: 'shield', text: 'Von Allergolog:innen geprüft' },
  { icon: 'menu', text: `Kennt über ${roundDown(DISHES.length)} Gerichte und ${roundDown(INGREDIENT_TERMS)} Zutaten` },
  //{ icon: 'spark', text: 'Erkennt versteckte Risiken wie Erdnussöl und Lupinenmehl' },
] as const;

/** Start: the only screen with the profile (name, allergies). Light like every other screen. */
export default function WelcomeScreen() {
  const [intro, setIntro] = useState(false);
  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.account} accessibilityLabel="Profil von Alex">
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>A</Text>
        </View>
        <Text style={styles.hello}>Bonjour, Alex</Text>
      </View>

      <View style={styles.center}>
        <View style={styles.brand}>
          <Logo size={110} variant="full" />
          <Text style={styles.wordmark}>
            TravAller<Text style={styles.highlight}>Hound</Text>
          </Text>
        </View>
        <Text style={styles.title}>
          Ich bin <Text style={styles.highlight}>Bruno</Text>, deine Spürnase für Frankreich
        </Text>
        <View style={styles.badges}>
          {ALLERGIES.map(({ allergen, label, traces }) => (
            <View key={allergen} style={styles.badge}>
              <AllergenIcon allergen={allergen} size={18} color={colors.brand} />
              <View>
                <Text style={styles.badgeText}>{label}</Text>
                {traces && <Text style={styles.badgeSub}>inkl. Spuren und Kreuzkontamination</Text>}
              </View>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.trust}>
        {TRUST.map((item) => (
          <View key={item.text} style={styles.trustRow}>
            <Icon name={item.icon} size={17} color={colors.brand} />
            <Text style={styles.trustText}>{item.text}</Text>
          </View>
        ))}
      </View>
      <View style={styles.footer}>
        <PrimaryButton label="Speisekarte prüfen" onPress={() => router.push('/menu')} />
        <Pressable onPress={() => setIntro(true)} hitSlop={8} accessibilityRole="button" style={styles.howLink}>
          <Text style={styles.howText}>{HOW_IT_WORKS}</Text>
        </Pressable>
      </View>
      <Onboarding visible={intro} onDone={() => setIntro(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  account: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 24, paddingTop: 14 },
  avatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.display, fontSize: 14, color: colors.white },
  hello: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.ink },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 40 },
  title: { fontFamily: fonts.display, fontSize: 30, lineHeight: 34, color: colors.ink, letterSpacing: -0.6, textAlign: 'center' },
  highlight: { color: colors.brand },
  brand: { alignItems: 'center', gap: 6 },
  wordmark: { fontFamily: fonts.wordmark, fontSize: 30, lineHeight: 40, color: colors.ink },
  badges: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 30,
    paddingVertical: 6,
    paddingLeft: 7,
    paddingRight: 11,
  },
  badgeText: { fontFamily: fonts.bodyBold, fontSize: 12.5, color: colors.ink },
  badgeSub: { fontFamily: fonts.body, fontSize: 10.5, color: colors.muted, marginTop: 1 },
  trust: { paddingHorizontal: 24, paddingBottom: 16, gap: 8 },
  trustRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  trustText: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.muted },
  footer: { paddingHorizontal: 24, paddingBottom: 14, gap: 10 },
  howLink: { alignSelf: 'center', paddingVertical: 4 },
  howText: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.muted, textDecorationLine: 'underline' },
});
