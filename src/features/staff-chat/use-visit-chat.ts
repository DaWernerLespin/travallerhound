import { useEffect, useMemo, useRef, useState } from 'react';

import { FEATURES } from '@/constants/features';
import type { Finding, TravelerDecision } from '@/features/dish-rating/types';
import { germanTitle } from '@/features/menu-input/german-label';
import type { MenuItem } from '@/features/menu-input/types';
import { baseRating, useMenuSession, useRatings } from '@/features/menu-session/session-context';
import { findNote } from '@/features/order/notes';
import { focusDish, orderOverview, type WishState } from '@/features/order/order-state';

import { shortReason } from '@/features/dish-rating/short-reason';

import { applyDishAnswer, isFinalAnswer } from './conversation';
import { staffPersona } from './demo-staff';
import { textTranslator, translator } from './index';
import {
  answerLine,
  componentOf,
  joinNames,
  personaDishAnswer,
  personaReplacement,
  replacementLine,
  roundAnswer,
} from './staff-answer';
import type { ChatMessage, DishAnswer, Phrase } from './types';

/** Dish name in the order message: French for the staff; German with the French original in brackets for the traveller. */
export function orderName(item: MenuItem | undefined, language: 'de' | 'fr'): string {
  if (!item) return '';
  const german = item.match?.dish.de;
  return language === 'de' && german ? `${german} (${item.name})` : item.name;
}

/** True if the staff answered in their own words after the last question to them. */
export function hasStaffAnswer(messages: ChatMessage[]): boolean {
  const lastRound = messages.map((m) => m.round === true).lastIndexOf(true);
  return lastRound >= 0 && messages.slice(lastRound + 1).some((m) => m.side === 'staff' && m.free);
}

let messageCounter = 0;
/** Differs per module load, so ids stay unique when the counter restarts (e.g. hot reload while a chat is open). */
const RUN = Date.now().toString(36);
/** Pause between two chat messages, so the traveller reads them one by one instead of a wall of text. */
const MESSAGE_GAP_MS = 2000;
const nextId = () => `m${RUN}-${++messageCounter}`;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * One chat for the whole restaurant visit, as a spoken conversation:
 * intro, one question for all dishes of the Wunschliste, the staff answers once in their own words.
 * A change the staff suggests waits for the traveller ("passt das für dich?"). Dishes added later get a short follow-up.
 * `active`: only the chat screen talks; other screens using this hook (analysis, Bestellliste) only read the state.
 */
export function useVisitChat({ active = true }: { active?: boolean } = {}) {
  const session = useMenuSession();
  const ratings = useRatings();
  /** Real staff: the phone is with the staff to type their answer. */
  const [freeOpen, setFreeOpen] = useState(false);
  const [staffTyping, setStaffTyping] = useState(false);
  const persona = FEATURES.demoStaff ? staffPersona(session.menuId) : null;

  const itemsById = useMemo(() => new Map(session.items.map((item) => [item.id, item])), [session.items]);
  const findingsOf = (id: string): Finding[] => {
    const item = itemsById.get(id);
    return item ? baseRating(item).findings : [];
  };

  // A dish stays open until the staff's answer is final (or the traveller decided).
  const openCounts = Object.fromEntries(session.wishlist.map((id) => [id, isFinalAnswer(session.answers[id]) ? 0 : 1]));
  const overview = orderOverview(session.wishlist, ratings, openCounts, session.ordered);
  const focusId = focusDish(overview.pending, session.focusId);
  const focus = focusId ? itemsById.get(focusId) : undefined;
  /** A change the staff suggested, waiting for the traveller's yes. */
  const changeId = overview.pending.find((id) => session.answers[id]?.kind === 'change') ?? null;
  const changeAnswer = changeId ? session.answers[changeId] : undefined;

  // Messages of the conversation go out one after another, MESSAGE_GAP_MS apart (the staff "types" meanwhile).
  const queue = useRef({ tail: Promise.resolve(), lastAt: 0 });
  // A message takes its place in the queue right away, even while its text is still being translated.
  const post = (pending: ChatMessage | Promise<ChatMessage>) => {
    const run = async () => {
      const message = await pending;
      const gap = queue.current.lastAt + MESSAGE_GAP_MS - Date.now();
      if (gap > 0) {
        if (message.side === 'staff') setStaffTyping(true);
        await sleep(gap);
      }
      session.addMessage(message);
      queue.current.lastAt = Date.now();
      if (message.side === 'staff') setStaffTyping(false);
    };
    const done = queue.current.tail.then(run);
    queue.current.tail = done.catch(() => undefined);
    return done;
  };
  const send = (side: ChatMessage['side'], phrase: Phrase, extra: Partial<ChatMessage> = {}) =>
    post(
      Promise.all([translator.render(phrase, 'fr'), translator.render(phrase, 'de')]).then(([fr, de]) => ({
        id: nextId(),
        side,
        fr,
        de,
        ...extra,
      })),
    );
  /** Line for the traveller only (result card or status). */
  const note = (kind: 'safe' | 'unsafe' | 'info', de: string, itemId?: string) =>
    post({ id: nextId(), side: 'system', fr: '', de, itemId, kind });

  const settle = (id: string, answer: DishAnswer) => {
    session.setAnswer(id, answer);
    if (isFinalAnswer(answer)) session.setVerdict(id, applyDishAnswer(findingsOf(id), answer));
  };

  /** Demo: the virtual staff answers a round for all its dishes at once. */
  const personaRound = async (ids: string[]) => {
    if (!persona) return;
    if (persona.checksKitchen) await send('staff', { id: 'kitchen_check' });
    const answers = ids.flatMap((id) => {
      const item = itemsById.get(id);
      return item ? [{ id, item, answer: personaDishAnswer(persona, item, findingsOf(id)) }] : [];
    });
    const text = roundAnswer(answers.map(({ item, answer, id }) => answerLine(item, answer, findingsOf(id))));
    await send('staff', { id: 'staff_text', params: text });
    for (const { id, answer } of answers) settle(id, answer);
  };

  /** Demo: asks for a replacement when the staff only ruled out a part of the dish. */
  const askReplacement = async (id: string, componentId: string) => {
    const item = itemsById.get(id);
    if (!persona || !item) return;
    const part = componentOf(findingsOf(id), componentId);
    await send('traveler', { id: 'ask_replacement', params: { componentDe: part.de, componentFr: part.fr } }, { itemId: id });
    const noteId = personaReplacement(persona, item, findingsOf(id));
    await send('staff', { id: 'staff_text', params: replacementLine(noteId) }, { itemId: id });
    settle(id, noteId ? { kind: 'change', noteId } : { kind: 'no' });
  };

  // What was already said, kept outside of React state: a step may start from a render that doesn't show
  // the previous step's messages yet, and must not repeat them.
  const said = useRef({
    asked: new Set(session.asked),
    replacements: new Set<string>(),
    rounds: session.messages.filter((m) => m.round).length,
    thankedAfter: -1,
  });

  /** The next step of the conversation, if any. One step at a time, in order. False if there was nothing to do. */
  const step = async (): Promise<boolean> => {
    if (!session.introduced) {
      if (session.messages.some((m) => m.kind === 'intro')) return false;
      session.markIntroduced();
      await send('traveler', { id: 'intro' }, { kind: 'intro' });
      return true;
    }
    const unasked = overview.pending.filter((id) => !session.asked.includes(id) && !said.current.asked.has(id));
    if (unasked.length > 0) {
      const names = unasked.flatMap((id) => {
        const item = itemsById.get(id);
        return item ? [item] : [];
      });
      const params = {
        listDe: joinNames(names.map(germanTitle), 'und'),
        listFr: joinNames(names.map((item) => item.name), 'et'),
        one: names.length === 1 ? '1' : '',
      };
      const first = said.current.rounds === 0;
      unasked.forEach((id) => said.current.asked.add(id));
      said.current.rounds += 1;
      session.markAsked(unasked);
      await send('traveler', { id: first ? 'ask_round' : 'ask_more', params }, { round: true });
      if (persona) await personaRound(unasked);
      else setFreeOpen(true);
      return true;
    }
    const without = overview.pending.find((id) => session.answers[id]?.kind === 'without' && !said.current.replacements.has(id));
    const withoutAnswer = without ? session.answers[without] : undefined;
    if (without && withoutAnswer?.kind === 'without') {
      said.current.replacements.add(without);
      await askReplacement(without, withoutAnswer.componentId);
      return true;
    }
    const lastRound = session.messages.map((m) => m.round === true).lastIndexOf(true);
    const thanked = said.current.thankedAfter === said.current.rounds || session.messages.slice(lastRound + 1).some((m) => m.kind === 'info');
    if (overview.pending.length === 0 && said.current.rounds > 0 && !thanked) {
      said.current.thankedAfter = said.current.rounds;
      await send('traveler', { id: 'thanks' });
      await note('info', 'Alle Gerichte geklärt.');
      return true;
    }
    return false;
  };

  // Runs the conversation forward whenever something changed; never two steps at once.
  const running = useRef(false);
  /** Bumped after each step, so the next one starts even if nothing else changed meanwhile. */
  const [stepped, setStepped] = useState(0);
  const idle = !staffTyping && !freeOpen && changeId === null;
  const stepKey = [session.introduced, overview.pending.join(), session.asked.join(), JSON.stringify(session.answers), session.messages.length].join('|');
  useEffect(() => {
    if (!active || !idle || running.current || session.wishlist.length === 0) return;
    if (!session.introduced && overview.pending.length === 0) return;
    const done = (did: boolean) => {
      running.current = false;
      if (did) setStepped((n) => n + 1);
    };
    // Next tick: the step updates state, which must not happen inside the effect itself.
    const timer = setTimeout(() => {
      if (running.current) return;
      running.current = true;
      step().then(done, () => done(false));
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, idle, stepKey, stepped]);

  /** Short German reason for a dish's status; a declined change is said as such, not as "marked unsafe". */
  const reasonOf = (id: string) => {
    if (session.answers[id]?.kind === 'declined') return 'Nur mit Änderung sicher, die hast du abgelehnt';
    const item = itemsById.get(id);
    const rating = ratings[id];
    return item && rating ? shortReason(rating, item) : 'Nicht sicher';
  };

  // A result card once a dish is settled: on the Übersicht or not orderable.
  const announced = useRef(new Map<string, WishState>());
  useEffect(() => {
    if (!active) return;
    for (const id of [...overview.confirmed, ...overview.dropped]) {
      const state: WishState = overview.confirmed.includes(id) ? 'confirmed' : 'dropped';
      const kind = state === 'confirmed' ? 'safe' : 'unsafe';
      const already = session.messages.some((m) => m.itemId === id && m.kind === kind);
      if (already || announced.current.get(id) === state) continue;
      announced.current.set(id, state);
      const item = itemsById.get(id);
      if (!item) continue;
      if (state === 'confirmed') void note('safe', 'Auf der Übersicht', id);
      else void note('unsafe', reasonOf(id), id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overview.confirmed.join(), overview.dropped.join()]);

  /** The traveller's answer to a change the staff suggested. */
  const confirmChange = (accept: boolean) => {
    if (!changeId || changeAnswer?.kind !== 'change') return;
    if (accept) {
      session.toggleNote(changeId, changeAnswer.noteId, true);
      settle(changeId, { kind: 'safe' });
    } else {
      const item = itemsById.get(changeId);
      // Tell the staff first (so the dish isn't brought anyway), then the result card follows.
      if (item) void send('traveler', { id: 'drop_dish', params: { dishDe: germanTitle(item), dishFr: item.name } }, { itemId: changeId });
      session.setAnswer(changeId, { kind: 'declined' });
      session.setDecision(changeId, 'unsafe');
    }
  };

  /**
   * The traveller's own question in German: translated to French, then the phone goes to the staff
   * (also in demo restaurants, since the virtual staff can't understand free text). Throws if translation fails.
   */
  const askFree = async (textDe: string) => {
    const de = textDe.trim();
    if (!de || freeOpen || staffTyping) return;
    const fr = await textTranslator.translate(de, 'de', 'fr');
    session.addMessage({ id: nextId(), side: 'traveler', fr, de, itemId: focusId ?? undefined, free: true });
    setFreeOpen(true);
  };

  /** The staff's own answer in French, translated to German for the traveller. Throws if translation fails. */
  const replyFree = async (textFr: string) => {
    const fr = textFr.trim();
    if (!fr || !freeOpen) return;
    const de = await textTranslator.translate(fr, 'fr', 'de');
    session.addMessage({ id: nextId(), side: 'staff', fr, de, itemId: focusId ?? undefined, free: true });
    setFreeOpen(false);
  };

  /** Real staff answer in their own words: the traveller decides per dish (free text never rates a dish). */
  const canDecide = !freeOpen && focusId !== null && session.asked.includes(focusId) && hasStaffAnswer(session.messages);
  const decide = (decision: TravelerDecision) => {
    if (!canDecide || !focusId) return;
    session.setAnswer(focusId, decision === 'safe' ? { kind: 'safe' } : { kind: 'no' });
    session.setDecision(focusId, decision);
  };

  /** The conversation is over (all dishes clarified, the traveller said thanks): ask whether they're done ordering. */
  const lastRound = session.messages.map((m) => m.round === true).lastIndexOf(true);
  const canFinish =
    overview.pending.length === 0 &&
    overview.confirmed.length > 0 &&
    lastRound >= 0 &&
    session.messages.slice(lastRound + 1).some((m) => m.kind === 'info');

  /** "Fertig bestellt": the staff already knows the dishes from the conversation, so nothing more is sent. */
  const finish = () => session.markOrdered(overview.confirmed);

  return {
    messages: session.messages,
    wishlist: session.wishlist,
    stateOf: (id: string): WishState =>
      (Object.keys(overview) as WishState[]).find((state) => overview[state].includes(id)) ?? 'pending',
    overview,
    focus,
    /** A change the staff suggested, waiting for the traveller: the dish and the change in German. */
    pendingChange:
      changeId && changeAnswer?.kind === 'change'
        ? { item: itemsById.get(changeId), change: findNote(changeAnswer.noteId)?.de ?? '' }
        : null,
    confirmChange,
    /** Short German reason for a dish's status (e.g. why it can't be ordered). */
    reasonOf,
    /** Real staff: the phone is with the staff to type their answer. */
    staffMode: freeOpen,
    /** Demo: the staff is virtual and answers automatically. */
    virtualStaff: persona ? persona.label : null,
    staffTyping,
    notes: session.notes,
    itemOf: (id: string): MenuItem | undefined => itemsById.get(id),
    askFree,
    replyFree,
    canDecide,
    decide,
    canFinish,
    finish,
  };
}
