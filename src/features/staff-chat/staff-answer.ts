import { germanTitle } from '@/features/menu-input/german-label';
import type { Finding } from '@/features/dish-rating/types';
import type { MenuItem } from '@/features/menu-input/types';
import { findNote } from '@/features/order/notes';

import { buildQuestions, QuickReplySource } from './conversation';
import type { StaffPersona } from './demo-staff';
import type { DishAnswer } from './types';

const replies = new QuickReplySource();

/**
 * Demo: the virtual staff's answer for one dish to the shared question. Derived from the restaurant's prepared answers
 * to the detail questions, so every demo restaurant ends with the same orderable dishes as before.
 * Any "present" → no; any "don't know" → unsure; a change → change (or "without" first, if the staff only names
 * the replacement when asked); otherwise safe.
 */
export function personaDishAnswer(persona: StaffPersona, item: MenuItem, findings: Finding[]): DishAnswer {
  let unsure = false;
  let change: { noteId: string; ingredientId?: string } | null = null;
  for (const question of buildQuestions(item.name, findings)) {
    const scripted = persona.answer({ question, item, findings });
    const reply = replies.repliesFor(question).find((r) => r.id === scripted.replyId);
    if (!reply) continue;
    const values = [reply.effect.peanut, reply.effect.lupin, reply.effect.crossContamination, reply.effect.ingredient];
    if (values.includes('present')) return { kind: 'no' };
    if (values.includes('unknown')) unsure = true;
    if (scripted.noteId && (!change || (!change.ingredientId && question.ingredientId))) {
      change = { noteId: scripted.noteId, ingredientId: question.ingredientId };
    }
  }
  if (unsure) return { kind: 'unsure' };
  if (!change) return { kind: 'safe' };
  if (change.ingredientId && persona.withholdsReplacement?.includes(change.noteId)) {
    return { kind: 'without', componentId: change.ingredientId };
  }
  return { kind: 'change', noteId: change.noteId };
}

/** Demo: the replacement the staff names when asked ("Gibt es für die Pommes einen Ersatz?"), or null. */
export function personaReplacement(persona: StaffPersona, item: MenuItem, findings: Finding[]): string | null {
  for (const question of buildQuestions(item.name, findings)) {
    const scripted = persona.answer({ question, item, findings });
    if (scripted.noteId) return scripted.noteId;
  }
  return null;
}

/** The ingredient behind a "without" answer, in both languages (e.g. Pommes / frites). */
export function componentOf(findings: Finding[], componentId: string): { de: string; fr: string } {
  const ingredient = findings.find((f) => f.ingredient?.id === componentId)?.ingredient;
  return ingredient ? { de: ingredient.de, fr: ingredient.fr } : { de: 'diese Zutat', fr: 'cet ingrédient' };
}

type Line = { de: string; fr: string };

/** One line of the staff's answer for a dish, as a person would say it. */
export function answerLine(item: MenuItem, answer: DishAnswer, findings: Finding[]): Line {
  const de = germanTitle(item);
  const fr = item.name;
  switch (answer.kind) {
    case 'safe':
      return { de: `${de}: ja.`, fr: `${fr} : oui.` };
    case 'change': {
      const note = findNote(answer.noteId);
      return { de: `${de}: ja, mit einer Änderung: ${note?.de ?? '…'}.`, fr: `${fr} : oui, avec une modification : ${note?.fr ?? '…'}.` };
    }
    case 'without': {
      const part = componentOf(findings, answer.componentId);
      return { de: `${de}: ja, aber nur ohne ${part.de}.`, fr: `${fr} : oui, mais seulement sans ${part.fr}.` };
    }
    case 'no':
      return { de: `${de}: nein, leider nicht.`, fr: `${fr} : non, malheureusement pas.` };
    case 'unsure':
      return { de: `${de}: das weiß ich nicht.`, fr: `${fr} : je ne sais pas.` };
  }
}

/** The staff's whole answer to a round, one line per dish; helpful staff first checks with the kitchen. */
export function roundAnswer(lines: Line[], checksKitchen: boolean): Line {
  const opener = checksKitchen ? { de: 'Ich frage kurz in der Küche nach …\n', fr: 'Je demande en cuisine …\n' } : { de: '', fr: '' };
  return {
    de: opener.de + lines.map((line) => line.de).join('\n'),
    fr: opener.fr + lines.map((line) => line.fr).join('\n'),
  };
}

/** The staff's answer to "is there a replacement?". */
export function replacementLine(noteId: string | null): Line {
  const note = noteId ? findNote(noteId) : undefined;
  return note ? { de: `Ja: ${note.de}.`, fr: `Oui : ${note.fr}.` } : { de: 'Nein, leider nicht.', fr: 'Non, malheureusement pas.' };
}

/** "die Suppe, das Steak und die Tarte" style list of dish names. */
export function joinNames(names: string[], and: string): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} ${and} ${names[names.length - 1]}`;
}
