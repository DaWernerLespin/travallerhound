import type { Finding, StaffAnswer, StaffVerdict } from '@/features/dish-rating/types';

import type { DishAnswer, Question, StaffReply, StaffReplySource } from './types';

/**
 * Questions for one dish: the two the safety rating needs (allergens, contact = cross-contamination),
 * then one per country-specific hidden risk (e.g. fries in peanut oil). Not asked one by one in the chat any more
 * (the staff answers one shared question per dish, see DishAnswer); the demo staff still answers them to derive that answer.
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
};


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
  }
}

/**
 * The verdict once the staff's answer for a dish is final. "Yes" (also with a confirmed change) rules out peanut, lupin,
 * contact and every hidden ingredient, so the dish becomes orderable. "No" counts as contact, "unsure" as not ruled out:
 * both make the dish unsafe.
 */
export function applyDishAnswer(findings: Finding[], answer: DishAnswer): StaffVerdict {
  if (answer.kind === 'no') return { peanut: 'unasked', lupin: 'unasked', crossContamination: 'present', ingredients: {} };
  if (answer.kind === 'unsure') return { peanut: 'unknown', lupin: 'unasked', crossContamination: 'unasked', ingredients: {} };
  const ingredients: Record<string, StaffAnswer> = {};
  for (const finding of findings) if (finding.ingredient) ingredients[finding.ingredient.id] = 'absent';
  return { peanut: 'absent', lupin: 'absent', crossContamination: 'absent', ingredients };
}

/** True once the staff's answer leaves nothing to ask or confirm. */
export function isFinalAnswer(answer: DishAnswer | undefined): boolean {
  return answer !== undefined && (answer.kind === 'safe' || answer.kind === 'no' || answer.kind === 'unsure');
}

export function applyReply(verdict: StaffVerdict, question: Question, reply: StaffReply): StaffVerdict {
  const { ingredient, ...dishLevel } = reply.effect;
  const next: StaffVerdict = { ...verdict, ...dishLevel, ingredients: { ...verdict.ingredients } };
  if (ingredient && question.ingredientId) next.ingredients[question.ingredientId] = ingredient;
  return next;
}
