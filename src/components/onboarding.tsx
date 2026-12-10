import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { STATUS_LOOK } from '@/constants/status';
import { colors, fonts, radius } from '@/constants/theme';

import { Icon, type IconName } from './icon';
import { Logo } from './logo';
import { PrimaryButton } from './primary-button';

const STEPS: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'menu',
    title: 'Ich prüfe die Karte',
    text: 'Jedes Gericht startet rot. Ich suche nach versteckten Risiken wie Erdnussöl oder Lupinenmehl und sage dir bei jedem kurz, warum.',
  },
  {
    icon: 'speaker',
    title: 'Ich frage das Personal für dich',
    text: 'Setz Gerichte mit + auf deine Wunschliste. Ich stelle die Fragen auf Französisch, das Personal antwortet auf deinem Handy.',
  },
  {
    icon: 'check',
    title: 'Du bestellst ganz entspannt',
    text: 'Bestellen kannst du nur, was das Personal bestätigt hat. Das geht direkt im Gespräch, Bruno übersetzt für dich.',
  },
];

/** First use only: three short steps that show how Bruno helps. Reopened from the start screen. */
export function Onboarding({ visible, onDone }: { visible: boolean; onDone: () => void }) {
  const [step, setStep] = useState(0);
  const last = step === STEPS.length - 1;
  const current = STEPS[step];
  const finish = () => {
    setStep(0);
    onDone();
  };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={finish}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.head}>
            <Logo size={34} />
            <Pressable onPress={finish} hitSlop={10} accessibilityRole="button">
              <Text style={styles.skip}>Überspringen</Text>
            </Pressable>
          </View>
          <View style={styles.icon}>
            <Icon name={current.icon} size={30} color={colors.brand} />
          </View>
          <Text style={styles.count}>
            Schritt {step + 1} von {STEPS.length}
          </Text>
          <Text style={styles.title}>{current.title}</Text>
          <Text style={styles.text}>{current.text}</Text>
          {step === 0 && (
            <View style={styles.legend}>
              {(['unsafe', 'undefined', 'likely_safe', 'safe'] as const).map((status) => (
                <View key={status} style={[styles.pill, { backgroundColor: STATUS_LOOK[status].background, borderColor: STATUS_LOOK[status].border ?? STATUS_LOOK[status].background }]}>
                  <Text style={[styles.pillText, { color: STATUS_LOOK[status].foreground }]}>{STATUS_LOOK[status].short}</Text>
                </View>
              ))}
            </View>
          )}
          <View style={styles.dots}>
            {STEPS.map((s, index) => (
              <View key={s.title} style={[styles.dot, index === step && styles.dotOn]} />
            ))}
          </View>
          <PrimaryButton label={last ? 'Los geht’s' : 'Weiter'} icon={last ? 'check' : 'chevron'} onPress={() => (last ? finish() : setStep(step + 1))} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(20,47,54,0.55)', justifyContent: 'center', padding: 20 },
  card: { backgroundColor: colors.cream, borderRadius: 28, padding: 22, gap: 10 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  skip: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.muted },
  icon: {
    width: 60,
    height: 60,
    borderRadius: radius.button,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  count: { fontFamily: fonts.display, fontSize: 11, letterSpacing: 1.4, textTransform: 'uppercase', color: colors.brand, marginTop: 6 },
  title: { fontFamily: fonts.display, fontSize: 24, lineHeight: 29, color: colors.ink, letterSpacing: -0.4 },
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.ink },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  pill: { borderRadius: 20, borderWidth: 1.5, paddingVertical: 4, paddingHorizontal: 9 },
  pillText: { fontFamily: fonts.bodyBold, fontSize: 11.5 },
  dots: { flexDirection: 'row', gap: 6, justifyContent: 'center', marginVertical: 8 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.line },
  dotOn: { backgroundColor: colors.ink, width: 20 },
});
