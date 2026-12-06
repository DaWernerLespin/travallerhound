import { dishKnowledge } from '@/features/dish-db';
import { buildRatingInput } from '@/features/dish-rating/build-input';
import { rateDish } from '@/features/dish-rating/rate-dish';
import type { MenuItem } from '@/features/menu-input/types';
import { wishState, type WishState } from '@/features/order/order-state';

import { applyDishAnswer } from './conversation';
import type { StaffPersona } from './demo-staff';
import { personaDishAnswer, personaReplacement } from './staff-answer';
import type { DishAnswer } from './types';

/**
 * Plays the conversation for one dish with a demo restaurant's prepared staff: the shared question, the replacement
 * question if the staff only rules out a part, and the traveller accepting the change.
 */
export function simulateDish(item: MenuItem, persona: StaffPersona): WishState {
  const input = buildRatingInput(item, dishKnowledge);
  const findings = rateDish(input).findings;
  let answer: DishAnswer = personaDishAnswer(persona, item, findings);
  if (answer.kind === 'without') {
    const noteId = personaReplacement(persona, item, findings);
    answer = noteId ? { kind: 'change', noteId } : { kind: 'no' };
  }
  const final: DishAnswer = answer.kind === 'change' ? { kind: 'safe' } : answer;
  return wishState(rateDish(input, applyDishAnswer(findings, final)), 0, false);
}
