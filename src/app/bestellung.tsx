import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Icon } from '@/components/icon';
import { PrimaryButton } from '@/components/primary-button';
import { SpeakButton } from '@/components/speak-button';
import { TopBar } from '@/components/top-bar';
import { colors, fonts } from '@/constants/theme';
import { germanLabel, germanTitle } from '@/features/menu-input/german-label';
import type { MenuItem } from '@/features/menu-input/types';
import { useMenuSession } from '@/features/menu-session/session-context';
import { withNotes } from '@/features/order/notes';
import { useVisitChat } from '@/features/staff-chat/use-visit-chat';

const germanName = (item?: MenuItem) => (item ? germanTitle(item) : '');

const back = () => (router.canGoBack() ? router.back() : router.replace('/analysis'));

/**
 * Übersicht: summary of what can be ordered (French for the staff, with the agreed changes) and what not, with reasons.
 * Only a summary: ordering happens at the end of the chat ("Fertig bestellt"), changes are agreed in the chat.
 */
export default function OrderListScreen() {
  const session = useMenuSession();
  const chat = useVisitChat({ active: false });
  const { pending, confirmed, dropped, ordered } = chat.overview;
  const frenchList = confirmed.map((id) => `• ${withNotes(chat.itemOf(id)?.name ?? '', chat.notes[id] ?? [], 'fr')}`).join('\n');

  return (
    <SafeAreaView style={styles.screen}>
      <TopBar onBack={back} />
      <ScrollView contentContainerStyle={styles.content}>
        <AppText variant="display">Übersicht</AppText>

        {confirmed.length === 0 && ordered.length === 0 && (
          <Text style={styles.empty}>
            Noch kein Gericht bestätigt. Setze Gerichte auf die Wunschliste und kläre sie im Gespräch mit dem Personal.
          </Text>
        )}

        {/* One list: large French for the staff, German small underneath for the traveller. */}
        {confirmed.length > 0 && (
          <View style={styles.staffCard}>
            <View style={styles.cardHead}>
              <Text style={[styles.flex, styles.staffTitle]}>Pour le personnel</Text>
              <SpeakButton text={`Je voudrais commander : ${frenchList.replace(/•/g, '')}`} size={18} color={colors.brand} />
            </View>
            {confirmed.map((id, index) => {
              const item = chat.itemOf(id);
              if (!item) return null;
              const notes = chat.notes[id] ?? [];
              const noteText = (lang: 'de' | 'fr') => withNotes('', notes, lang).replace(/^, /, '');
              return (
                <View key={id} style={[styles.item, index > 0 && styles.itemBorder]}>
                  <View style={styles.cardHead}>
                    <View style={styles.flex}>
                      <Text style={styles.dish}>{item.name}</Text>
                      {notes.length > 0 && <Text style={styles.frNote}>{noteText('fr')}</Text>}
                      <Text style={styles.sub}>
                        {germanLabel(item)}
                        {notes.length > 0 ? ` · ${noteText('de')}` : ''}
                      </Text>
                    </View>
                    <Pressable onPress={() => session.removeFromWishlist(id)} hitSlop={8} accessibilityLabel="Entfernen">
                      <Icon name="close" size={16} color={colors.welcomeText} />
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        <Group title="Noch mit dem Personal klären" ids={pending} itemOf={chat.itemOf} />
        {dropped.length > 0 && (
          <View style={styles.group}>
            <Text style={styles.groupTitle}>
              Aus Sicherheitsgründen nicht bestellbar ({dropped.length})
            </Text>
            {dropped.map((id) => (
              <Text key={id} style={styles.groupItem}>
                {germanName(chat.itemOf(id))}
                <Text style={styles.reason}> · {chat.reasonOf(id)}</Text>
              </Text>
            ))}
          </View>
        )}
        <Group title="Bereits bestellt" ids={ordered} itemOf={chat.itemOf} notes={chat.notes} />
      </ScrollView>

      <View style={styles.footer}>
        {(pending.length > 0 || (ordered.length > 0 && confirmed.length === 0)) && (
          <PrimaryButton label="Zurück zum Gespräch" icon="chevron" variant="outline" onPress={() => router.push('/gespraech')} />
        )}
        <Pressable onPress={() => router.push('/analysis')} style={styles.addLink} accessibilityRole="button">
          <Text style={styles.addLinkText}>+ Weitere Gerichte hinzufügen</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

function Group({
  title,
  ids,
  itemOf,
  muted = false,
  notes = {},
}: {
  title?: string;
  ids: string[];
  itemOf: (id: string) => MenuItem | undefined;
  muted?: boolean;
  notes?: Record<string, string[]>;
}) {
  if (ids.length === 0) return null;
  return (
    <View style={styles.group}>
      {title && <Text style={styles.groupTitle}>{title}</Text>}
      {ids.map((id) => (
        <Text key={id} style={[styles.groupItem, muted && styles.groupItemMuted]}>
          {withNotes(germanName(itemOf(id)), notes[id] ?? [], 'de')}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  flex: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, gap: 10 },
  empty: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: colors.muted, marginTop: 8 },
  cardHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  staffCard: { backgroundColor: colors.ink, borderRadius: 20, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6, marginTop: 6 },
  staffTitle: { fontFamily: fonts.display, fontSize: 11, letterSpacing: 1.2, textTransform: 'uppercase', color: colors.welcomeText },
  item: { paddingVertical: 10 },
  itemBorder: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.14)' },
  dish: { fontFamily: fonts.displayBold, fontSize: 16, lineHeight: 21, color: colors.white },
  frNote: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.cream, marginTop: 2 },
  sub: { fontFamily: fonts.body, fontSize: 12, color: colors.welcomeText, marginTop: 4 },
  group: { marginTop: 8, gap: 4 },
  groupTitle: { fontFamily: fonts.display, fontSize: 11, letterSpacing: 1.4, textTransform: 'uppercase', color: colors.muted },
  groupItem: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.ink },
  reason: { fontFamily: fonts.body, fontSize: 12.5, color: colors.muted },
  groupItemMuted: { color: colors.muted, textDecorationLine: 'line-through' },
  footer: { paddingHorizontal: 16, paddingBottom: 14, paddingTop: 8, gap: 8 },
  addLink: { alignItems: 'center', paddingVertical: 6 },
  addLinkText: { fontFamily: fonts.bodyBold, fontSize: 13.5, color: colors.ink },
});
