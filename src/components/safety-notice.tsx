import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius } from '@/constants/theme';

import { Icon } from './icon';
import { PrimaryButton } from './primary-button';

/**
 * The one step before ordering: a short recap of what was checked together (a last moment of feeling safe),
 * then the order notice from the Click-Dummy. Monitoring is NOT active in the MVP – the dialog says so.
 * `onSkip`: order without the check-ins, e.g. when the traveller is with someone who can help.
 */
export function SafetyNotice({
  visible,
  dishes,
  checked,
  onCancel,
  onConfirm,
  onSkip,
}: {
  visible: boolean;
  /** German names of the dishes that will be ordered. */
  dishes: string[];
  /** How many dishes were checked with the staff in this visit. */
  checked: number;
  onCancel: () => void;
  onConfirm: () => void;
  onSkip: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <ScrollView contentContainerStyle={styles.body}>
            <View style={styles.icon}>
              <Icon name="check" size={27} color={colors.green} />
            </View>
            <Text style={styles.title}>Alles geklärt.</Text>
            <Text style={styles.text}>
              Wir haben zusammen {checked} {checked === 1 ? 'Gericht' : 'Gerichte'} geprüft und mit dem Personal geklärt.{' '}
              {dishes.length === 1 ? 'Dieses Gericht ist' : 'Diese Gerichte sind'} für dich bestätigt:
            </Text>
            <View style={styles.list}>
              {dishes.map((dish) => (
                <View key={dish} style={styles.row}>
                  <Icon name="check" size={16} color={colors.green} />
                  <Text style={styles.dish}>{dish}</Text>
                </View>
              ))}
            </View>

            <View style={styles.guard}>
              <Icon name="shield" size={20} color={colors.ink} />
              <View style={styles.flex}>
                <Text style={styles.bold}>Bruno bleibt an deiner Seite.</Text>
                <Text style={styles.small}>
                  Nach der Bestellung fragt Bruno alle fünf Minuten, ob es dir gut geht. Bleibt deine Antwort aus, setzt er einen
                  Notruf ab, löst einen Alarm aus und zeigt deine EpiPen-Anleitung auf Französisch, Deutsch und Englisch.
                </Text>
                <Text style={styles.prototype}>Hinweis: In dieser Demo ist die Überwachung nicht aktiv.</Text>
              </View>
            </View>
          </ScrollView>
          <View style={styles.actions}>
            <PrimaryButton label="Jetzt bestellen" icon="check" onPress={onConfirm} />
            <PrimaryButton label="Ich bin in Begleitung, ohne Überwachung bestellen" variant="outline" onPress={onSkip} />
            <PrimaryButton label="Abbrechen" icon="close" variant="outline" onPress={onCancel} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(20,47,54,0.55)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.cream, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, maxHeight: '92%' },
  body: { gap: 8 },
  flex: { flex: 1 },
  icon: {
    width: 52,
    height: 52,
    borderRadius: radius.button,
    backgroundColor: colors.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: { fontFamily: fonts.display, fontSize: 22, color: colors.ink },
  text: { fontFamily: fonts.body, fontSize: 14.5, lineHeight: 21, color: colors.ink },
  list: { gap: 6, marginTop: 2 },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  dish: { flex: 1, fontFamily: fonts.bodyBold, fontSize: 15, color: colors.ink },
  guard: { flexDirection: 'row', gap: 10, marginTop: 12, padding: 12, borderRadius: radius.card, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line },
  bold: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.ink },
  small: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 18, color: colors.ink, marginTop: 2 },
  prototype: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.orangeText, marginTop: 6 },
  actions: { gap: 10, marginTop: 16 },
});
