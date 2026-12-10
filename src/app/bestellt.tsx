import { router, Stack } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { Logo } from '@/components/logo';
import { PrimaryButton } from '@/components/primary-button';
import { colors, fonts, radius } from '@/constants/theme';
import { useMenuSession } from '@/features/menu-session/session-context';
import { resetFirstUse } from '@/lib/first-use';

/**
 * Last screen of the MVP: the order is placed. No way back on purpose. A short recap gives a last moment of feeling safe.
 * "Neu starten" empties everything (except the profile) and shows the first-use hints again, for the next tester.
 */
export default function OrderedScreen() {
  const { wishlist, reset } = useMenuSession();
  const checked = wishlist.length;
  const restart = () => {
    resetFirstUse();
    reset();
    if (router.canDismiss()) router.dismissAll();
    router.replace('/');
  };

  return (
    <SafeAreaView style={styles.screen}>
      <Stack.Screen options={{ gestureEnabled: false }} />
      <ScrollView contentContainerStyle={styles.content}>
        <Logo size={34} />
        <View style={styles.icon}>
          <Icon name="check" size={40} color={colors.white} />
        </View>
        <Text style={styles.title}>Bestellt.</Text>
        <Text style={styles.subtitle}>Guten Appetit!</Text>
        <Text style={styles.text}>
          Wir haben zusammen {checked} {checked === 1 ? 'Gericht' : 'Gerichte'} geprüft und mit dem Personal geklärt.
        </Text>

        {/* {dishes.length > 0 && (
          <View style={styles.card}>
            {dishes.map((item, index) => (
              <View key={item.id} style={[styles.row, index > 0 && styles.rowBorder]}>
                <Icon name="check" size={18} color={colors.green} />
                <View style={styles.flex}>
                  <Text style={styles.dish}>{germanTitle(item)}</Text>
                  {frenchOriginal(item) ? <Text style={styles.original}>{frenchOriginal(item)}</Text> : null}
                </View>
              </View>
            ))}
          </View>
        )} */}

        <Text style={styles.calm}>Genieß dein Essen ganz entspannt.</Text>
        {/* {watch === '0' && <Text style={styles.note}>Ohne Überwachung. Deine Begleitung ist für dich da.</Text>} */}
      </ScrollView>
      <View style={styles.footer}>
        <PrimaryButton label="Neu starten" icon="chevron" variant="outline" onPress={restart} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 28, paddingVertical: 32, gap: 12 },
  icon: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center', marginTop: 24 },
  title: { fontFamily: fonts.display, fontSize: 34, color: colors.ink, letterSpacing: -0.6, marginTop: 8 },
  subtitle: { fontFamily: fonts.display, fontSize: 20, color: colors.green, marginTop: -6 },
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.ink, textAlign: 'center', marginTop: 6 },
  card: { alignSelf: 'stretch', backgroundColor: colors.paper, borderRadius: radius.card, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 16, marginTop: 8 },
  row: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', paddingVertical: 12 },
  rowBorder: { borderTopWidth: 1, borderTopColor: colors.line },
  dish: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.ink },
  original: { fontFamily: fonts.body, fontSize: 12.5, color: colors.muted, marginTop: 2 },
  calm: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.ink, marginTop:  16 },
  footer: { paddingHorizontal: 16, paddingBottom: 14, paddingTop: 8 },
  note: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, textAlign: 'center' },
});
