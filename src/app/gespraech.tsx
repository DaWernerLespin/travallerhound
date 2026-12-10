import { router, useIsFocused } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ChatBubble } from '@/components/chat-bubble';
import { FreeTextInput } from '@/components/free-text-input';
import { Icon } from '@/components/icon';
import { SafetyNotice } from '@/components/safety-notice';
import { FEATURES } from '@/constants/features';
import { colors, fonts, radius } from '@/constants/theme';
import type { TravelerDecision } from '@/features/dish-rating/types';
import type { MenuItem } from '@/features/menu-input/types';
import { withNotes } from '@/features/order/notes';
import type { WishState } from '@/features/order/order-state';
import type { ChatMessage } from '@/features/staff-chat/types';
import { useVisitChat } from '@/features/staff-chat/use-visit-chat';

/** Result cards are for the traveller: German dish name when the dish is known, else the menu name. */
const germanName = (item?: MenuItem) => (item ? (item.match?.dish.de ?? item.name) : undefined);

const back = () => (router.canGoBack() ? router.back() : router.replace('/analysis'));

/**
 * The one staff conversation of the visit. The chat is the focus:
 * - header: back, progress (one segment per Wunschliste dish), the only way to the Übersicht
 * - chat: messages + a clear result card per dish (safe / not safe)
 * - dock: the traveller's yes to a change the staff suggested, "done ordering?" at the end, free text, "add more dishes" last
 * - "Fertig bestellt" → monitoring notice → Bestellt screen (nothing more is sent: the staff knows the dishes from the chat)
 * Colours: neutral, green/red only as verdict signal, accent yellow only when all dishes are checked.
 */
export default function VisitChatScreen() {
  // Only the visible chat talks (after "add more dishes" an earlier chat screen can still be mounted).
  const chat = useVisitChat({ active: useIsFocused() });
  const scrollRef = useRef<ScrollViewInstance>(null);
  const { pending, confirmed } = chat.overview;
  const total = chat.wishlist.length;
  const [noticeVisible, setNoticeVisible] = useState(false);
  /** Ordering ends the visit: the "Bestellt" screen replaces the chat, nothing comes after it. */
  const finish = () => {
    setNoticeVisible(false);
    chat.finish();
    router.replace('/bestellt');
  };
  const allChecked = total > 0 && pending.length === 0;
  /** Accent only once every dish is checked and at least one can be ordered. */
  const orderReady = allChecked && confirmed.length > 0;
  const staffMode = chat.staffMode;

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={back} accessibilityLabel="Zurück" hitSlop={10}>
          <Icon name="arrow" />
        </Pressable>
        <View style={styles.progress} accessibilityLabel={`${total - pending.length} von ${total} Gerichten geklärt`}>
          {chat.wishlist.map((id) => (
            <View key={id} style={[styles.segment, segmentStyle(chat.stateOf(id), id === chat.focus?.id)]} />
          ))}
        </View>
        <Pressable
          onPress={() => router.push('/bestellung')}
          style={[styles.order, orderReady && styles.orderReady]}
          accessibilityRole="button"
          accessibilityLabel={`Übersicht, ${confirmed.length} Gerichte`}
        >
          <Icon name="list" size={16} color={orderReady ? colors.white : colors.ink} />
          <Text style={[styles.orderText, orderReady && styles.orderTextReady]}>
            Übersicht {confirmed.length}
            {orderReady ? ' →' : ''}
          </Text>
        </Pressable>
      </View>

      {/* Pinned above the chat, so it never covers new messages. */}
      {chat.focus && chat.canDecide && <DecisionRow name={germanName(chat.focus) ?? chat.focus.name} onDecide={chat.decide} />}
      <ScrollView
        ref={scrollRef}
        style={styles.flex}
        contentContainerStyle={styles.messages}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
      >
        {total === 0 && (
          <Text style={styles.empty}>
            Deine Wunschliste ist leer. Füge auf der Karte Gerichte mit + hinzu, dann frage ich das Personal nach jedem davon.
          </Text>
        )}
        {chat.messages.map((message) => (
          <Message key={message.id} message={message} name={message.itemId ? germanName(chat.itemOf(message.itemId)) : undefined} notes={message.itemId ? chat.notes[message.itemId] : undefined} />
        ))}
        {chat.staffTyping && <Text style={styles.typing}>Personal antwortet …</Text>}
      </ScrollView>

      {staffMode ? (
        <StaffPanel onFreeText={chat.replyFree} />
      ) : (
        <View style={styles.dock}>
          {chat.pendingChange && (
            <QuestionRow
              question={`${germanName(chat.pendingChange.item) ?? ''}: ${chat.pendingChange.change}, passt das für dich?`}
              yes="Ja"
              no="Lieber nicht"
              onAnswer={chat.confirmChange}
            />
          )}
          {chat.canFinish && (
            <QuestionRow
              question="Bist du fertig mit Bestellen?"
              yes="Fertig bestellt"
              no="Mehr hinzufügen"
              onAnswer={(done) => (done ? setNoticeVisible(true) : router.push('/analysis'))}
            />
          )}
          <FreeTextInput
            enabled={FEATURES.freeChat && !chat.staffTyping}
            placeholder={FEATURES.freeChat ? 'Eigene Frage auf Deutsch schreiben' : 'Freie Nachricht · bald verfügbar'}
            busyLabel="Übersetze …"
            errorLabel="Übersetzung fehlgeschlagen. Bitte erneut versuchen."
            onSend={chat.askFree}
          />
          {!chat.canFinish && (
            <Pressable onPress={() => router.push('/analysis')} hitSlop={8} accessibilityRole="button">
              <Text style={styles.add}>+ Weitere Gerichte hinzufügen</Text>
            </Pressable>
          )}
        </View>
      )}
      <SafetyNotice visible={noticeVisible} onCancel={() => setNoticeVisible(false)} onConfirm={finish} onSkip={finish} />
    </SafeAreaView>
  );
}

function segmentStyle(state: WishState, current: boolean) {
  if (state === 'confirmed' || state === 'ordered') return styles.segmentSafe;
  if (state === 'dropped') return styles.segmentUnsafe;
  return current ? styles.segmentNow : null;
}

/** Chat message: result cards for dishes, bubbles otherwise (the intro to the staff is shown in full). */
function Message({ message, name, notes }: { message: ChatMessage; name?: string; notes?: string[] }) {
  if (message.kind === 'safe' || message.kind === 'unsafe') {
    const safe = message.kind === 'safe';
    return (
      <View style={[styles.result, safe ? styles.resultSafe : styles.resultUnsafe]}>
        <View style={[styles.resultIcon, { backgroundColor: safe ? colors.green : colors.red }]}>
          <Icon name={safe ? 'check' : 'close'} size={15} color={colors.white} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.resultTitle}>
            {`${name ?? 'Gericht'}: ${safe ? 'bestellbar' : 'nicht bestellbar'}`}
          </Text>
          <Text style={styles.resultText}>
            {safe
              ? withNotes('Auf der Übersicht', notes ?? [], 'de').replace('Übersicht, ', 'Übersicht · ')
              : `Aus Sicherheitsgründen. ${message.de}`}
          </Text>
        </View>
      </View>
    );
  }
  if (message.kind === 'info') return <Text style={styles.info}>{message.de}</Text>;
  return <ChatBubble side={message.side} fr={message.fr} de={message.de} free={message.free} />;
}

/** A yes/no question to the traveller (a change the staff suggested, or whether they're done ordering). */
function QuestionRow({ question, yes, no, onAnswer }: { question: string; yes: string; no: string; onAnswer: (yes: boolean) => void }) {
  return (
    <View style={styles.confirm}>
      <Text style={styles.decisionText}>{question}</Text>
      <View style={styles.decisionButtons}>
        <Pressable onPress={() => onAnswer(true)} style={({ pressed }) => [styles.decide, styles.decideSafe, pressed && styles.pressed]} accessibilityRole="button">
          <Text style={styles.decideText}>{yes}</Text>
        </Pressable>
        <Pressable onPress={() => onAnswer(false)} style={({ pressed }) => [styles.decide, styles.decideNo, pressed && styles.pressed]} accessibilityRole="button">
          <Text style={styles.decideNoText}>{no}</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** After a free-text answer, free text never rates a dish: the traveller decides themselves. */
function DecisionRow({ name, onDecide }: { name: string; onDecide: (decision: TravelerDecision) => void }) {
  return (
    <View style={styles.decision}>
      <Text style={styles.decisionText}>Bitte wähle eine Bewertung für „{name}“ wenn Du Dir sicher bist.</Text>
      <View style={styles.decisionButtons}>
        <Pressable onPress={() => onDecide('safe')} style={({ pressed }) => [styles.decide, styles.decideSafe, pressed && styles.pressed]} accessibilityRole="button">
          <Icon name="check" size={14} color={colors.white} />
          <Text style={styles.decideText}>Sicher</Text>
        </Pressable>
        <Pressable onPress={() => onDecide('unsafe')} style={({ pressed }) => [styles.decide, styles.decideUnsafe, pressed && styles.pressed]} accessibilityRole="button">
          <Icon name="close" size={14} color={colors.white} />
          <Text style={styles.decideText}>Nicht sicher</Text>
        </Pressable>
      </View>
    </View>
  );
}

/**
 * Real product (no demo restaurant): the staff types their answer in their own words, in French.
 * No buttons or forms: it reads like a conversation (later spoken instead of typed).
 */
function StaffPanel({ onFreeText }: { onFreeText: (text: string) => Promise<void> }) {
  return (
    <View style={styles.staffPanel}>
      <Text style={styles.staffHint}>Gib dem Personal jetzt dein Handy.</Text>
      <Text style={styles.staffTitle}>Pour le personnel : répondez en quelques mots.</Text>
      <FreeTextInput
        dark
        enabled
        placeholder="Votre réponse, en français"
        busyLabel="Traduction …"
        errorLabel="La traduction a échoué. Réessayez."
        onSend={onFreeText}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 8 },
  progress: { flex: 1, flexDirection: 'row', gap: 4 },
  segment: { flex: 1, height: 5, borderRadius: 3, backgroundColor: colors.line },
  segmentSafe: { backgroundColor: colors.green },
  segmentUnsafe: { backgroundColor: colors.red },
  segmentNow: { backgroundColor: colors.ink },
  order: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.paper,
    paddingVertical: 6,
    paddingHorizontal: 11,
  },
  orderReady: { backgroundColor: colors.brand, borderColor: colors.brand, shadowColor: colors.brand, shadowOpacity: 0.6, shadowRadius: 8, shadowOffset: { width: 0, height: 0 }, elevation: 4 },
  orderText: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.ink },
  orderTextReady: { color: colors.white },
  messages: { paddingHorizontal: 14, paddingVertical: 10, gap: 6 },
  empty: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: colors.muted, textAlign: 'center', marginTop: 20, paddingHorizontal: 20 },
  result: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', borderRadius: radius.card, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper, padding: 12, borderLeftWidth: 4, marginVertical: 4 },
  resultSafe: { borderLeftColor: colors.green },
  resultUnsafe: { borderLeftColor: colors.red },
  resultIcon: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  resultTitle: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.ink },
  resultText: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 17, color: colors.ink, marginTop: 2 },
  info: { alignSelf: 'center', textAlign: 'center', fontFamily: fonts.bodyMedium, fontSize: 12.5, lineHeight: 17, color: colors.muted, marginVertical: 6, paddingHorizontal: 12 },
  confirm: { gap: 8 },
  decideNo: { borderWidth: 1, borderColor: colors.ink, backgroundColor: colors.white },
  decideNoText: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.ink },
  typing: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.muted, marginVertical: 4, marginLeft: 4 },
  summaryCard: { borderRadius: radius.card, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper, padding: 14, gap: 6, marginTop: 6 },
  summaryTitle: { fontFamily: fonts.display, fontSize: 15, color: colors.ink },
  summaryLabel: { fontFamily: fonts.display, fontSize: 10.5, letterSpacing: 1.2, textTransform: 'uppercase', color: colors.muted, marginTop: 6 },
  summaryRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  summaryName: { flex: 1, fontFamily: fonts.bodyBold, fontSize: 13.5, lineHeight: 19, color: colors.ink },
  summaryReason: { fontFamily: fonts.body, fontSize: 12.5, color: colors.muted },
  summary: { alignSelf: 'center', textAlign: 'center', fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 17, color: colors.muted, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper, paddingVertical: 6, paddingHorizontal: 12, marginTop: 6 },
  dock: { backgroundColor: colors.paper, borderTopWidth: 1, borderTopColor: colors.line, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 12, gap: 8 },
  now: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nowLabel: { fontFamily: fonts.display, fontSize: 10, letterSpacing: 1.2, color: colors.muted },
  nowName: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.ink },
  nowGerman: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginTop: 1 },
  nowMore: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.ink, textDecorationLine: 'underline' },
  badge: { fontFamily: fonts.bodyBold, fontSize: 11, color: colors.muted, backgroundColor: colors.line, borderRadius: 10, paddingVertical: 2, paddingHorizontal: 8, overflow: 'hidden' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { borderRadius: 14, borderWidth: 1, borderColor: colors.ink, backgroundColor: colors.white, paddingVertical: 5, paddingHorizontal: 10, maxWidth: '100%' },
  chipActive: { backgroundColor: colors.ink },
  chipText: { fontFamily: fonts.bodyBold, fontSize: 12.5, color: colors.ink },
  chipTextActive: { color: colors.paper },
  chipGerman: { fontFamily: fonts.body, fontSize: 11, color: colors.muted },
  chipGermanActive: { color: colors.line },
  pressed: { opacity: 0.5 },
  decision: { gap: 8, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: colors.paper, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.line },
  decisionText: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.ink },
  decisionButtons: { flexDirection: 'row', gap: 8 },
  decide: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 14, paddingVertical: 8 },
  decideSafe: { backgroundColor: colors.green },
  decideUnsafe: { backgroundColor: colors.red },
  decideText: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.white },
  add: { textAlign: 'center', fontFamily: fonts.bodyBold, fontSize: 13, color: colors.ink },
  staffPanel: { backgroundColor: colors.ink, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 16, paddingVertical: 14, gap: 7 },
  staffHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  chevronUp: { transform: [{ rotate: '-90deg' }] },
  chevronDown: { transform: [{ rotate: '90deg' }] },
  staffHint: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.welcomeText },
  staffTitle: { fontFamily: fonts.display, fontSize: 16, color: colors.cream, marginTop: 2 },
  replyList: { maxHeight: 360 },
  replyGap: { gap: 7 },
  reply: { borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.cardLine },
  replyText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.ink },
});
