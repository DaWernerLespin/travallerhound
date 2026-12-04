import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { DishCard } from '@/components/dish-card';
import { Icon } from '@/components/icon';
import { PrimaryButton } from '@/components/primary-button';
import { RatingExplainer } from '@/components/rating-explainer';
import { ScanArea } from '@/components/scan-area';
import { TopBar } from '@/components/top-bar';
import { colors, fonts, radius } from '@/constants/theme';
import { guestsWhoAte } from '@/features/community/guests';
import { shortReason } from '@/features/dish-rating/short-reason';
import type { DishRating, DishStatus } from '@/features/dish-rating/types';
import { frenchOriginal, germanTitle } from '@/features/menu-input/german-label';
import { sectionShort, sectionTitle } from '@/features/menu-input/section-names';
import type { MenuItem } from '@/features/menu-input/types';
import { groupDishes, type DishSort } from '@/features/menu-session/group-dishes';
import { useMenuSession } from '@/features/menu-session/session-context';
import { useScan } from '@/features/menu-session/use-scan';
import { useVisitChat } from '@/features/staff-chat/use-visit-chat';
import { useFirstUse } from '@/lib/first-use';
import { normalizeFrench } from '@/lib/text';

/** Opened via a QR link there is no previous screen – go to the menu input instead. */
function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/menu');
}

const openDish = (id: string) => router.push({ pathname: '/dish/[id]', params: { id } });

/** Search matches the German and the French name, without accents or case. */
const matchesQuery = (query: string) => {
  const needle = normalizeFrench(query.trim());
  if (!needle) return undefined;
  return (item: MenuItem) => normalizeFrench(`${germanTitle(item)} ${item.name}`).includes(needle);
};

/**
 * Analysis + safe menu in one: while scanning, dishes appear in menu order and resolve one by one.
 * Afterwards, like a delivery app: search, a row of section tabs that jump to each section and follow the scroll,
 * a list button with all sections, and a filter sheet (sorting, hide unsuitable dishes).
 */
export default function AnalysisScreen() {
  const { items, sourceLabel, menuId, wishlist, addToWishlist, removeFromWishlist } = useMenuSession();
  const scan = useScan();
  const { overview } = useVisitChat({ active: false });
  const toggleWish = (id: string) => (wishlist.includes(id) ? removeFromWishlist(id) : addToWishlist(id));
  const [hideRisk, setHideRisk] = useState(false);
  const [sort, setSort] = useState<DishSort>('safety');
  const [query, setQuery] = useState('');
  const [explain, setExplain] = useState(false);
  const [sheet, setSheet] = useState<'sections' | 'filter' | null>(null);
  const [tip, dismissTip] = useFirstUse('wishlist-tip');

  const listRef = useRef<ScrollViewInstance>(null);
  const tabsRef = useRef<ScrollViewInstance>(null);
  const sectionY = useRef(new Map<string, number>());
  const tabX = useRef(new Map<string, number>());
  /** While jumping to a section, the scroll position must not switch the active tab back. */
  const jumping = useRef(false);
  const [active, setActive] = useState<string | null>(null);

  const groups = useMemo(
    () => groupDishes(items, scan.ratings, hideRisk, { sort, matches: matchesQuery(query) }),
    [items, scan.ratings, hideRisk, sort, query],
  );
  const activeSection = active && groups.some((g) => g.title === active) ? active : (groups[0]?.title ?? null);

  // Keep the active tab visible in the tab row.
  useEffect(() => {
    if (!activeSection) return;
    const x = tabX.current.get(activeSection);
    if (x !== undefined) tabsRef.current?.scrollTo({ x: Math.max(0, x - 16), animated: true });
  }, [activeSection]);

  if (items.length === 0) {
    return (
      <SafeAreaView style={styles.screen}>
        <TopBar onBack={goBack} />
        <View style={styles.content}>
          <AppText variant="title">Noch keine Speisekarte geladen.</AppText>
        </View>
      </SafeAreaView>
    );
  }

  const riskCount = items.filter((item) => scan.ratings[item.id]?.status === 'unsafe').length;
  const filterCount = (hideRisk ? 1 : 0) + (sort !== 'safety' ? 1 : 0);

  const jumpTo = (title: string) => {
    setSheet(null);
    setActive(title);
    const y = sectionY.current.get(title);
    if (y === undefined) return;
    jumping.current = true;
    listRef.current?.scrollTo({ y: Math.max(0, y - 4), animated: true });
    setTimeout(() => (jumping.current = false), 600);
  };

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (jumping.current) return;
    const y = event.nativeEvent.contentOffset.y + 12;
    let current = groups[0]?.title ?? null;
    for (const group of groups) {
      const top = sectionY.current.get(group.title);
      if (top !== undefined && top <= y) current = group.title;
    }
    if (current !== activeSection) setActive(current);
  };

  return (
    <SafeAreaView style={styles.screen}>
      <TopBar onBack={goBack} />
      <View style={styles.head}>
        <Text style={styles.title}>{scan.done ? (sourceLabel ?? 'Deine Karte') : 'Ich prüfe die Karte …'}</Text>
        <View style={styles.meta}>
          <Text style={styles.source} numberOfLines={1}>
            {scan.done ? `${items.length} ${items.length === 1 ? 'Gericht' : 'Gerichte'} geprüft` : (sourceLabel ?? '')}
          </Text>
          <Pressable onPress={() => setExplain((value) => !value)} hitSlop={8} accessibilityRole="button" accessibilityState={{ expanded: explain }}>
            <Text style={styles.metaLink}>Wie bewerte ich?</Text>
          </Pressable>
        </View>
        {!scan.done && (
          <View style={styles.bar} accessibilityLabel={`Noch ${scan.secondsLeft} Sekunden`}>
            <View style={[styles.barFill, { width: `${Math.min(100, scan.progress * 100)}%` }]} />
          </View>
        )}
      </View>

      {scan.done && (
        <View style={styles.toolbar}>
          <View style={styles.searchRow}>
            <View style={styles.search}>
              <Icon name="search" size={18} color={colors.brand} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Gericht suchen"
                placeholderTextColor={colors.muted}
                style={styles.searchInput}
                accessibilityLabel="Gericht suchen"
              />
              {query.length > 0 && (
                <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityLabel="Suche löschen">
                  <Icon name="close" size={16} color={colors.muted} />
                </Pressable>
              )}
            </View>
            <Pressable
              onPress={() => setSheet('filter')}
              style={[styles.roundButton, filterCount > 0 && styles.roundButtonActive]}
              accessibilityRole="button"
              accessibilityLabel={`Filter und Sortierung${filterCount > 0 ? `, ${filterCount} aktiv` : ''}`}
            >
              <Icon name="filter" size={18} color={filterCount > 0 ? colors.paper : colors.ink} />
            </Pressable>
          </View>
          <View style={styles.tabsRow}>
            <ScrollView ref={tabsRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
              {groups.map((group) => {
                const on = group.title === activeSection;
                return (
                  <Pressable
                    key={group.title}
                    onLayout={(e) => tabX.current.set(group.title, e.nativeEvent.layout.x)}
                    onPress={() => jumpTo(group.title)}
                    style={[styles.tab, on && styles.tabOn]}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: on }}
                  >
                    <Text style={[styles.tabText, on && styles.tabTextOn]}>{sectionShort(group.title)}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <Pressable onPress={() => setSheet('sections')} style={styles.roundButton} accessibilityRole="button" accessibilityLabel="Alle Bereiche der Karte">
              <Icon name="list" size={18} color={colors.ink} />
            </Pressable>
          </View>
        </View>
      )}

      <ScrollView ref={listRef} contentContainerStyle={styles.list} onScroll={onScroll} scrollEventThrottle={32}>
        {explain && <RatingExplainer bare />}

        {!scan.done ? (
          <ScanArea active progress={scan.progress} remaining={scan.duration - scan.elapsed}>
            {items.map((item, index) => {
              const header = item.section && item.section !== items[index - 1]?.section ? item.section : null;
              const state = scan.states[item.id];
              return (
                <View key={item.id}>
                  {header && <Text style={styles.section}>{sectionTitle(header)}</Text>}
                  <Dish item={item} number={index + 1} status={state.status} checking={state.checking} />
                </View>
              );
            })}
          </ScanArea>
        ) : (
          <>
            {tip && (
              <View style={styles.tip}>
                <View style={styles.tipIcon}>
                  <Icon name="plus" size={16} color={colors.white} />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.tipTitle}>Deine Wunschliste</Text>
                  <Text style={styles.tipText}>
                    Tippe bei Gerichten, die du essen möchtest, auf +. Ich kläre sie dann alle in einem Gespräch mit dem Personal,
                    danach bestellst du zusammen.
                  </Text>
                </View>
                <Pressable onPress={dismissTip} hitSlop={10} accessibilityLabel="Tipp schließen">
                  <Icon name="close" size={16} color={colors.muted} />
                </Pressable>
              </View>
            )}
            {groups.length === 0 && <Text style={styles.empty}>Kein Gericht gefunden.</Text>}
            {groups.map((group) => (
              <View key={group.title} onLayout={(e) => sectionY.current.set(group.title, e.nativeEvent.layout.y)} style={styles.group}>
                <Text style={styles.section}>{sectionTitle(group.title)}</Text>
                {group.entries.map((entry) => (
                  <Dish
                    key={entry.item.id}
                    item={entry.item}
                    number={entry.number}
                    status={entry.status}
                    rating={scan.ratings[entry.item.id]}
                    guests={entry.status === 'unsafe' ? null : guestsWhoAte(menuId, entry.item)}
                    wished={wishlist.includes(entry.item.id)}
                    // Risky dishes can't go on the Wunschliste; ordered ones are done.
                    onToggleWish={
                      entry.status === 'unsafe' || overview.ordered.includes(entry.item.id) ? undefined : () => toggleWish(entry.item.id)
                    }
                  />
                ))}
              </View>
            ))}
          </>
        )}

        {!scan.done && <Text style={styles.hint}>Du kannst Gerichte schon während der Prüfung öffnen.</Text>}
      </ScrollView>

      {scan.done && wishlist.length > 0 && (
        <View style={styles.footer}>
          {overview.pending.length > 0 && (
            <PrimaryButton label={`Personal fragen (${overview.pending.length})`} icon="chevron" onPress={() => router.push('/gespraech')} />
          )}
          {(overview.confirmed.length > 0 || overview.pending.length === 0) && (
            <PrimaryButton
              label={`Bestellliste (${overview.confirmed.length})`}
              icon="list"
              variant={overview.pending.length > 0 ? 'outline' : 'ink'}
              onPress={() => router.push('/bestellung')}
            />
          )}
        </View>
      )}

      <Sheet visible={sheet === 'sections'} title="Bereiche der Karte" onClose={() => setSheet(null)}>
        {groups.map((group) => (
          <Pressable key={group.title} onPress={() => jumpTo(group.title)} style={styles.sheetRow} accessibilityRole="button">
            <Text style={[styles.sheetRowText, group.title === activeSection && styles.sheetRowTextOn]}>{sectionTitle(group.title)}</Text>
            <Text style={styles.sheetCount}>{group.entries.length}</Text>
          </Pressable>
        ))}
      </Sheet>

      <Sheet visible={sheet === 'filter'} title="Filter und Sortierung" onClose={() => setSheet(null)}>
        <Text style={styles.sheetLabel}>Sortierung</Text>
        <Option label="Beste Chancen zuerst" on={sort === 'safety'} onPress={() => setSort('safety')} />
        <Option label="Wie auf der Karte" on={sort === 'menu'} onPress={() => setSort('menu')} />
        <Text style={[styles.sheetLabel, styles.sheetLabelGap]}>Anzeigen</Text>
        <Option
          label={`Nicht geeignete ausblenden${riskCount > 0 ? ` (${riskCount})` : ''}`}
          on={hideRisk}
          onPress={() => setHideRisk((value) => !value)}
          checkbox
        />
        <View style={styles.sheetDone}>
          <PrimaryButton label="Fertig" icon="check" onPress={() => setSheet(null)} />
        </View>
      </Sheet>
    </SafeAreaView>
  );
}

function Dish({
  item,
  number,
  status,
  rating,
  checking,
  guests,
  wished,
  onToggleWish,
}: {
  item: MenuItem;
  number: number;
  status?: DishStatus;
  rating?: DishRating;
  checking?: string;
  guests?: number | null;
  wished?: boolean;
  onToggleWish?: () => void;
}) {
  return (
    <DishCard
      number={number}
      title={germanTitle(item)}
      original={frenchOriginal(item)}
      price={item.price}
      status={status}
      checking={checking}
      reason={rating ? shortReason(rating, item) : undefined}
      guests={guests}
      wished={wished}
      onToggleWish={onToggleWish}
      onPress={() => openDish(item.id)}
    />
  );
}

/** Bottom sheet. */
function Sheet({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Schließen">
        <Pressable style={styles.sheet} onPress={() => undefined}>
          <View style={styles.sheetHead}>
            <Text style={styles.sheetTitle}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Schließen">
              <Icon name="close" size={20} color={colors.ink} />
            </Pressable>
          </View>
          <ScrollView style={styles.sheetBody}>{children}</ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function Option({ label, on, onPress, checkbox = false }: { label: string; on: boolean; onPress: () => void; checkbox?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      style={styles.option}
      accessibilityRole={checkbox ? 'checkbox' : 'radio'}
      accessibilityState={checkbox ? { checked: on } : { selected: on }}
    >
      <View style={[checkbox ? styles.box : styles.radio, on && styles.markOn]}>{on && <Icon name="check" size={13} color={colors.white} />}</View>
      <Text style={styles.optionText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  flex: { flex: 1 },
  content: { padding: 24 },
  head: { paddingHorizontal: 22, paddingTop: 4, paddingBottom: 10 },
  title: { fontFamily: fonts.display, fontSize: 24, lineHeight: 29, color: colors.ink, letterSpacing: -0.5 },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 6 },
  source: { flex: 1, fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  metaLink: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.muted },
  bar: { height: 4, borderRadius: 2, backgroundColor: colors.line, marginTop: 12, overflow: 'hidden' },
  barFill: { height: 4, borderRadius: 2, backgroundColor: colors.ink },
  toolbar: { paddingHorizontal: 16, paddingBottom: 8, gap: 10, borderBottomWidth: 1, borderBottomColor: colors.line },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  search: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.paper,
    paddingHorizontal: 14,
  },
  searchInput: { flex: 1, fontFamily: fonts.body, fontSize: 14, color: colors.ink, paddingVertical: 0 },
  roundButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.line,
  },
  roundButtonActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  tabsRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tabs: { gap: 4, paddingRight: 8 },
  tab: { borderRadius: 18, paddingVertical: 8, paddingHorizontal: 14 },
  tabOn: { backgroundColor: colors.ink },
  tabText: { fontFamily: fonts.bodyBold, fontSize: 13.5, color: colors.ink },
  tabTextOn: { color: colors.paper },
  list: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24, gap: 4 },
  group: { gap: 8, paddingBottom: 6 },
  section: { fontFamily: fonts.display, fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', color: colors.muted, marginTop: 10, marginLeft: 6 },
  empty: { fontFamily: fonts.body, fontSize: 14, color: colors.muted, textAlign: 'center', marginTop: 24 },
  tip: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    borderRadius: radius.card,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.brand,
    padding: 12,
    marginTop: 4,
  },
  tipIcon: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.brand, alignItems: 'center', justifyContent: 'center' },
  tipTitle: { fontFamily: fonts.bodyBold, fontSize: 13.5, color: colors.ink },
  tipText: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 18, color: colors.ink, marginTop: 2 },
  footer: { paddingHorizontal: 16, paddingBottom: 14, paddingTop: 8, gap: 8, borderTopWidth: 1, borderTopColor: colors.line },
  hint: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, textAlign: 'center', marginTop: 16 },
  backdrop: { flex: 1, backgroundColor: 'rgba(20,47,54,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.cream, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24, maxHeight: '75%' },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  sheetTitle: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  sheetBody: { flexGrow: 0 },
  sheetRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: colors.line },
  sheetRowText: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.ink },
  sheetRowTextOn: { fontFamily: fonts.bodyBold },
  sheetCount: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.muted },
  sheetLabel: { fontFamily: fonts.display, fontSize: 11, letterSpacing: 1.4, textTransform: 'uppercase', color: colors.muted, marginTop: 4, marginBottom: 2 },
  sheetLabelGap: { marginTop: 16 },
  sheetDone: { marginTop: 18 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  optionText: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.ink },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  markOn: { backgroundColor: colors.ink },
});
