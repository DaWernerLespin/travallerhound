import { dishKnowledge } from '@/features/dish-db';
import { buildRatingInput } from '@/features/dish-rating/build-input';
import { rateDish } from '@/features/dish-rating/rate-dish';
import { EMPTY_VERDICT } from '@/features/dish-rating/types';
import type { MenuItem } from '@/features/menu-input/types';
import { wishState, type WishState } from '@/features/order/order-state';

import {
  applyKitchenReply,
  applyReply,
  buildKitchenQuestions,
  buildQuestions,
  effectiveVerdict,
  isAnswered,
  QuickReplySource,
} from './conversation';
import type { StaffPersona } from './demo-staff';
import { EMPTY_KITCHEN, type KitchenVerdict } from './types';

const replies = new QuickReplySource();

/** The prepared demo staff's answers to the general kitchen questions. */
export function simulateKitchen(persona: StaffPersona): KitchenVerdict {
  let kitchen = EMPTY_KITCHEN;
  for (const question of buildKitchenQuestions()) {
    const reply = replies.repliesFor(question).find((r) => r.id === persona.kitchen[question.kitchen!]);
    if (reply) kitchen = applyKitchenReply(kitchen, question, reply);
  }
  return kitchen;
}

/**
 * Plays the whole visit with a demo restaurant's prepared staff: the kitchen questions once,
 * then every open dish question in order, until the dish is safe or out.
 */
export function simulateDish(item: MenuItem, persona: StaffPersona, kitchen: KitchenVerdict): WishState {
  const input = buildRatingInput(item, dishKnowledge);
  const base = rateDish(input);
  const questions = buildQuestions(item.name, base.findings);
  let verdict = EMPTY_VERDICT;
  const effective = () => effectiveVerdict(verdict, kitchen, base.findings);
  for (const question of questions) {
    const status = rateDish(input, effective()).status;
    if (status === 'safe' || status === 'unsafe') break;
    if (isAnswered(question, effective())) continue;
    const answer = persona.answer({ question, item, findings: base.findings });
    const reply = replies.repliesFor(question).find((r) => r.id === answer.replyId);
    if (!reply) throw new Error(`No reply "${answer.replyId}" for ${question.topic}`);
    verdict = applyReply(verdict, question, reply);
  }
  const open = questions.filter((q) => !isAnswered(q, effective())).length;
  return wishState(rateDish(input, effective()), open, false);
}
