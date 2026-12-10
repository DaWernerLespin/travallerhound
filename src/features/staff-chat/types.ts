import type { StaffAnswer, StaffVerdict } from '@/features/dish-rating/types';

export type Language = 'de' | 'fr';

/** A message described by a template id + parameters, so any translator can render it. */
export type Phrase = { id: string; params?: Record<string, string> };

/**
 * Renders a phrase in a language. MVP: offline phrase table.
 * Later: an AI model can translate free text behind the same interface.
 */
export interface Translator {
  render(phrase: Phrase, language: Language): Promise<string>;
}

/**
 * Translates free text (the chat's text field). MVP: DeepL via our own /api/translate.
 * Free-text messages never change the safety rating.
 */
export interface TextTranslator {
  translate(text: string, from: Language, to: Language): Promise<string>;
}

export type QuestionTopic = 'allergens' | 'cross' | 'ingredient';

/**
 * The staff's answer for one dish to the shared question ("can you prepare these entirely without peanuts and lupin?").
 * - safe: yes
 * - change: yes, with a change the staff names (note, e.g. salad instead of fries); the traveller confirms it
 * - without: yes, but not with one component (e.g. the fries) and no replacement named yet; the app asks for one
 * - no / unsure: final, the dish drops out
 */
export type DishAnswer =
  | { kind: 'safe' }
  | { kind: 'change'; noteId: string }
  | { kind: 'without'; componentId: string }
  | { kind: 'no' }
  | { kind: 'unsure' }
  /** The traveller turned down the change the staff suggested ("Lieber nicht"). */
  | { kind: 'declined' };

export type Question = {
  id: string;
  topic: QuestionTopic;
  ingredientId?: string;
  /** Short German label for the question button. */
  label: string;
  phrase: Phrase;
};

/** Effect of a staff answer on the verdict. `ingredient` applies to the question's ingredient. */
export type ReplyEffect = Partial<Pick<StaffVerdict, 'peanut' | 'lupin' | 'crossContamination'>> & {
  ingredient?: StaffAnswer;
};

export type StaffReply = {
  id: string;
  phrase: Phrase;
  effect: ReplyEffect;
  tone: 'positive' | 'negative' | 'neutral';
  /** The staff picks a preset change (e.g. "salad instead of fries") that makes the answer true. */
  needsNote?: boolean;
};

/**
 * Where staff answers come from. MVP: French quick replies on the same phone.
 * Later: free text or speech, interpreted into the same ReplyEffect.
 */
export interface StaffReplySource {
  repliesFor(question: Question): StaffReply[];
  /** General answers to a free-text question. They never change the rating. */
  freeReplies(): StaffReply[];
}

export type ChatMessage = {
  id: string;
  /** `system` = Bruno's German status line in the chat (not shown to the staff). */
  side: 'traveler' | 'staff' | 'system';
  fr: string;
  de: string;
  /** Dish the message is about (none for the intro or the order). */
  itemId?: string;
  /** intro = allergy explanation; safe/unsafe = result card for the dish; info = short status line (e.g. all dishes clarified). */
  kind?: 'intro' | 'safe' | 'unsafe' | 'info';
  /** The shared question for a round of dishes (staff answers for all of them at once). */
  round?: boolean;
  /** Typed as free text and machine-translated (DeepL). */
  free?: boolean;
};
