import type { Finding, StaffAnswer, StaffVerdict } from '@/features/dish-rating/types';

import type { KitchenTopic, KitchenVerdict, Question, StaffReply, StaffReplySource } from './types';

/**
 * General questions about the whole kitchen, asked once per visit before the dish questions:
 * does the kitchen use peanuts / peanut oil, lupin flour, and does any dish ever come into contact with them?
 * A "never" here answers the matching questions for every dish, so they are not asked again per dish.
 */
export function buildKitchenQuestions(): Question[] {
  return [
    { id: 'kitchen-peanut', topic: 'kitchen', kitchen: 'peanut', label: 'Erdnüsse oder Erdnussöl in der Küche?', phrase: { id: 'ask_kitchen_peanut' } },
    { id: 'kitchen-lupin', topic: 'kitchen', kitchen: 'lupin', label: 'Lupinenmehl in der Küche?', phrase: { id: 'ask_kitchen_lupin' } },
    { id: 'kitchen-cross', topic: 'kitchen', kitchen: 'cross', label: 'Jemals Kontakt mit Erdnuss oder Lupine?', phrase: { id: 'ask_kitchen_cross' } },
  ];
}

/**
 * Questions for one dish: the two the safety rating needs (allergens, contact = cross-contamination),
 * then one per country-specific hidden risk (e.g. fries in peanut oil).
 * Questions already answered for the whole kitchen (see buildKitchenQuestions) count as answered via effectiveVerdict.
 */
export function buildQuestions(dishName: string, findings: Finding[]): Question[] {
  const questions: Question[] = [
    { id: 'allergens', topic: 'allergens', label: 'Enthält das Gericht Erdnüsse oder Lupinen?', phrase: { id: 'ask_allergens', params: { dish: dishName } } },
    // Asked as "ever in contact with …?": staff who don't know the term "cross-contamination" still understand it.
    { id: 'cross', topic: 'cross', label: 'Jemals Kontakt mit Erdnuss oder Lupine?', phrase: { id: 'ask_cross', params: { dish: dishName } } },
  ];

  const hidden = new Map<string, { fr: string; de: string; peanut: boolean; lupin: boolean }>();
  for (const finding of findings) {
    if (finding.level !== 'hidden' || !finding.ingredient || !finding.allergen) continue;
    const entry = hidden.get(finding.ingredient.id) ?? {
      fr: finding.ingredient.fr,
      de: finding.ingredient.de,
      peanut: false,
      lupin: false,
    };
    entry[finding.allergen] = true;
    hidden.set(finding.ingredient.id, entry);
  }

  for (const [ingredientId, entry] of hidden) {
    const phraseId = entry.peanut && entry.lupin ? 'ask_ingredient_both' : entry.peanut ? 'ask_ingredient_peanut' : 'ask_ingredient_lupin';
    const allergens = entry.peanut && entry.lupin ? 'Erdnuss oder Lupine' : entry.peanut ? 'Erdnuss/Erdnussöl' : 'Lupinenmehl';
    questions.push({
      id: `ingredient-${ingredientId}`,
      topic: 'ingredient',
      ingredientId,
      label: `${entry.de}: mit ${allergens}?`,
      phrase: { id: phraseId, params: { ingredientFr: entry.fr, ingredientDe: entry.de } },
    });
  }
  return questions;
}

export type ChecklistState = 'open' | 'ok' | 'risk' | 'unclear';
export type ChecklistItem = { id: string; label: string; state: ChecklistState };

const STATE: Record<StaffAnswer, ChecklistState> = { unasked: 'open', absent: 'ok', present: 'risk', unknown: 'unclear' };

/** What still has to be confirmed for this dish, ticked off by the staff's answers. */
export function buildChecklist(questions: Question[], verdict: StaffVerdict): ChecklistItem[] {
  return questions.flatMap((question): ChecklistItem[] => {
    switch (question.topic) {
      case 'allergens':
        return [
          { id: 'peanut', label: 'Erdnüsse', state: STATE[verdict.peanut] },
          { id: 'lupin', label: 'Lupinen', state: STATE[verdict.lupin] },
        ];
      case 'cross':
        return [{ id: 'cross', label: 'Kreuzkontamination', state: STATE[verdict.crossContamination] }];
      case 'kitchen':
        return [];
      case 'ingredient': {
        const answer = question.ingredientId ? verdict.ingredients[question.ingredientId] : undefined;
        const label = (question.phrase.params?.ingredientDe ?? question.label).replace(/^./, (c) => c.toUpperCase());
        return [{ id: question.id, label, state: STATE[answer ?? 'unasked'] }];
      }
    }
  });
}

const ASK_CHEF: StaffReply = { id: 'ask-chef', phrase: { id: 'reply_ask_chef' }, effect: {}, tone: 'neutral' };

/** "Yes, with a change": the staff picks a preset note (e.g. salad instead of fries) that makes the answer true. */
const withChange = (effect: StaffReply['effect'], phraseId = 'reply_with_change'): StaffReply => ({
  id: 'with-change',
  phrase: { id: phraseId },
  effect,
  tone: 'positive',
  needsNote: true,
});

const REPLIES: Record<Question['topic'], StaffReply[]> = {
  allergens: [
    { id: 'none', phrase: { id: 'reply_none' }, effect: { peanut: 'absent', lupin: 'absent' }, tone: 'positive' },
    withChange({ peanut: 'absent', lupin: 'absent' }),
    { id: 'peanut', phrase: { id: 'reply_peanut' }, effect: { peanut: 'present' }, tone: 'negative' },
    { id: 'lupin', phrase: { id: 'reply_lupin' }, effect: { lupin: 'present' }, tone: 'negative' },
    { id: 'traces', phrase: { id: 'reply_traces' }, effect: { peanut: 'unknown' }, tone: 'negative' },
    ASK_CHEF,
    { id: 'unknown', phrase: { id: 'reply_unknown' }, effect: { peanut: 'unknown', lupin: 'unknown' }, tone: 'negative' },
  ],
  cross: [
    { id: 'cross-none', phrase: { id: 'reply_cross_none' }, effect: { crossContamination: 'absent' }, tone: 'positive' },
    withChange({ crossContamination: 'absent' }, 'reply_cross_with_change'),
    { id: 'cross-possible', phrase: { id: 'reply_cross_possible' }, effect: { crossContamination: 'present' }, tone: 'negative' },
    { id: 'traces', phrase: { id: 'reply_traces' }, effect: { crossContamination: 'present' }, tone: 'negative' },
    ASK_CHEF,
    { id: 'unknown', phrase: { id: 'reply_unknown' }, effect: { crossContamination: 'unknown' }, tone: 'negative' },
  ],
  ingredient: [
    { id: 'ingredient-no', phrase: { id: 'reply_ingredient_no' }, effect: { ingredient: 'absent' }, tone: 'positive' },
    withChange({ ingredient: 'absent' }),
    { id: 'ingredient-yes', phrase: { id: 'reply_ingredient_yes' }, effect: { ingredient: 'present' }, tone: 'negative' },
    ASK_CHEF,
    { id: 'unknown', phrase: { id: 'reply_unknown' }, effect: { ingredient: 'unknown' }, tone: 'negative' },
  ],
  // Phrase depends on the kitchen topic, see repliesFor.
  kitchen: [],
};

function kitchenReplies(topic: KitchenTopic): StaffReply[] {
  return [
    { id: 'kitchen-no', phrase: { id: topic === 'cross' ? 'reply_kitchen_cross_no' : 'reply_kitchen_no' }, effect: { kitchen: 'absent' }, tone: 'positive' },
    { id: 'kitchen-yes', phrase: { id: topic === 'cross' ? 'reply_kitchen_cross_yes' : 'reply_kitchen_yes' }, effect: { kitchen: 'present' }, tone: 'negative' },
    ASK_CHEF,
    { id: 'unknown', phrase: { id: 'reply_unknown' }, effect: { kitchen: 'unknown' }, tone: 'negative' },
  ];
}

/** Answers to a free-text question: plain information, no effect on the rating. */
const FREE_REPLIES: StaffReply[] = [
  { id: 'free-yes', phrase: { id: 'reply_yes' }, effect: {}, tone: 'neutral' },
  { id: 'free-no', phrase: { id: 'reply_no' }, effect: {}, tone: 'neutral' },
  { id: 'free-unknown', phrase: { id: 'reply_unknown' }, effect: {}, tone: 'neutral' },
  ASK_CHEF,
];

/** MVP reply source: fixed French quick replies per question topic. */
export class QuickReplySource implements StaffReplySource {
  repliesFor(question: Question): StaffReply[] {
    if (question.topic === 'kitchen') return kitchenReplies(question.kitchen ?? 'cross');
    return REPLIES[question.topic];
  }
  freeReplies(): StaffReply[] {
    return FREE_REPLIES;
  }
}

/** True if the reply settles the question (asking the chef does not). */
export function isFinalReply(reply: StaffReply): boolean {
  return Object.keys(reply.effect).length > 0;
}

/** True if every question of the dish has a final staff answer. */
export function isAnswered(question: Question, verdict: StaffVerdict): boolean {
  switch (question.topic) {
    case 'allergens':
      // Both answered, or one of them already rules the dish out.
      return (
        (verdict.peanut !== 'unasked' && verdict.lupin !== 'unasked') ||
        [verdict.peanut, verdict.lupin].some((answer) => answer === 'present' || answer === 'unknown')
      );
    case 'cross':
      return verdict.crossContamination !== 'unasked';
    case 'ingredient':
      return question.ingredientId !== undefined && verdict.ingredients[question.ingredientId] !== undefined;
    case 'kitchen':
      return false;
  }
}

/** True if the kitchen question has a final answer (asking the chef does not count). */
export function isKitchenAnswered(question: Question, kitchen: KitchenVerdict): boolean {
  return question.kitchen !== undefined && kitchen[question.kitchen] !== 'unasked';
}

export function applyKitchenReply(kitchen: KitchenVerdict, question: Question, reply: StaffReply): KitchenVerdict {
  if (!question.kitchen || !reply.effect.kitchen) return kitchen;
  return { ...kitchen, [question.kitchen]: reply.effect.kitchen };
}

/**
 * The dish's verdict with the general kitchen answers filled in. Only a "never" counts, and only where the dish
 * itself has no answer yet: e.g. "no peanuts and no lupin flour in the kitchen" answers the allergen question and every
 * hidden-ingredient question of each dish. "Yes" or "don't know" changes nothing: the dish questions are asked as before.
 */
export function effectiveVerdict(verdict: StaffVerdict, kitchen: KitchenVerdict, findings: Finding[]): StaffVerdict {
  const none = { peanut: kitchen.peanut === 'absent', lupin: kitchen.lupin === 'absent' };
  if (!none.peanut && !none.lupin && kitchen.cross !== 'absent') return verdict;
  const next: StaffVerdict = { ...verdict, ingredients: { ...verdict.ingredients } };
  if (none.peanut && next.peanut === 'unasked') next.peanut = 'absent';
  if (none.lupin && next.lupin === 'unasked') next.lupin = 'absent';
  if (kitchen.cross === 'absent' && next.crossContamination === 'unasked') next.crossContamination = 'absent';

  // An ingredient is covered if the kitchen uses none of the allergens it could hide.
  const hidden = new Map<string, Set<'peanut' | 'lupin'>>();
  for (const finding of findings) {
    if (finding.level !== 'hidden' || !finding.ingredient || !finding.allergen) continue;
    const set = hidden.get(finding.ingredient.id) ?? new Set();
    set.add(finding.allergen);
    hidden.set(finding.ingredient.id, set);
  }
  for (const [id, allergens] of hidden) {
    if (next.ingredients[id] !== undefined) continue;
    if ([...allergens].every((allergen) => none[allergen])) next.ingredients[id] = 'absent';
  }
  return next;
}

export function applyReply(verdict: StaffVerdict, question: Question, reply: StaffReply): StaffVerdict {
  const { ingredient, kitchen, ...dishLevel } = reply.effect;
  const next: StaffVerdict = { ...verdict, ...dishLevel, ingredients: { ...verdict.ingredients } };
  if (ingredient && question.ingredientId) next.ingredients[question.ingredientId] = ingredient;
  return next;
}
